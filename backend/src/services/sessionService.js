import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const getActiveSession = async (profileId) => {
    // Check if user is hosting an OPEN or INPROGRESS session
    const hostedSession = await prisma.gameSession.findFirst({
        where: {
            hostId: profileId,
            status: { in: ['OPEN', 'INPROGRESS'] }
        },
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    if (hostedSession) {
        return { role: 'host', session: hostedSession };
    }

    // Check if user is a JOINED participant in an OPEN or INPROGRESS session
    const participation = await prisma.sessionParticipant.findFirst({
        where: {
            profileId,
            status: 'JOINED',
            gameSession: { status: { in: ['OPEN', 'INPROGRESS'] } }
        },
        include: {
            gameSession: {
                include: {
                    host: { select: { id: true, userName: true } },
                    participants: {
                        where: { status: 'JOINED' },
                        include: { profile: { select: { id: true, userName: true } } }
                    }
                }
            }
        }
    });

    if (participation) {
        return { role: 'player', session: participation.gameSession };
    }

    return null;
};

const createSession = async (profileId, sessionData) => {
    const { title, type, location, latitude, longitude, visibility, price, priceDest, spotsAvailable, startTime } = sessionData;

    if (!title || !type || !location || !spotsAvailable || !startTime) {
        return { status: 400, data: { message: "Title, type, location, spotsAvailable, and startTime are required" } };
    }

    if (spotsAvailable < 2) {
        return { status: 400, data: { message: "A game session needs at least 2 spots" } };
    }

    // Block hosting if user already has an active session (hosting or playing)
    const activeSession = await getActiveSession(profileId);
    if (activeSession) {
        const msg = activeSession.role === 'host'
            ? "You are already hosting an active session"
            : "You are already in an active session";
        return { status: 409, data: { message: msg } };
    }

    const session = await prisma.gameSession.create({
        data: {
            title,
            type,
            location,
            latitude: latitude ?? null,
            longitude: longitude ?? null,
            visibility: visibility ?? 'PUBLIC',
            price: price ?? 0,
            priceDest: priceDest ?? null,
            spotsAvailable,
            spotsFilled: 1,
            startTime: new Date(startTime),
            hostId: profileId,
        },
        include: {
            host: { select: { id: true, userName: true } }
        }
    });

    // Auto-add host as a participant
    await prisma.sessionParticipant.create({
        data: {
            gameSessionId: session.id,
            profileId,
            status: 'JOINED',
            paymentStatus: 'PAID',
        }
    });

    return { status: 201, data: { message: "Session created", session } };
};

const getSessionById = async (sessionId) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } }
            }
        }
    });

    if (!session) {
        return { status: 404, data: { message: "Session not found" } };
    }

    return { status: 200, data: { session } };
};

const getNearbySessions = async (filters) => {
    const { lat, lng, radius, type, minPrice, maxPrice, status } = filters;

    const where = {
        status: status ?? 'OPEN',
        visibility: 'PUBLIC',
    };

    if (type) where.type = type;
    if (minPrice !== undefined || maxPrice !== undefined) {
        where.price = {};
        if (minPrice !== undefined) where.price.gte = parseFloat(minPrice);
        if (maxPrice !== undefined) where.price.lte = parseFloat(maxPrice);
    }

    const sessions = await prisma.gameSession.findMany({
        where,
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                select: { profileId: true }
            }
        },
        orderBy: { startTime: 'asc' }
    });

    return { status: 200, data: { sessions } };
};

const updateSessionStatus = async (sessionId, profileId, newStatus) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId }
    });

    if (!session) {
        return { status: 404, data: { message: "Session not found" } };
    }

    if (session.hostId !== profileId) {
        return { status: 403, data: { message: "Only the host can update session status" } };
    }

    const validTransitions = {
        OPEN: ['INPROGRESS', 'CANCELLED'],
        INPROGRESS: ['CLOSED', 'CANCELLED'],
    };

    const allowed = validTransitions[session.status];
    if (!allowed || !allowed.includes(newStatus)) {
        return { status: 400, data: { message: `Cannot transition from ${session.status} to ${newStatus}` } };
    }

    const updateData = { status: newStatus };
    if (newStatus === 'CLOSED' && !session.endTime) {
        updateData.endTime = new Date();
    }

    const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: updateData,
        include: {
            host: { select: { id: true, userName: true } },

            
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } }
            }
        }
    });

    return { status: 200, data: { message: "Session status updated", session: updated } };
};

const updateOpenSession = async (sessionId, profileId, body) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId }
    });

    if (!session) {
        return { status: 404, data: { message: "Session not found" } };
    }

    if (session.hostId !== profileId) {
        return { status: 403, data: { message: "Only the host can edit this session" } };
    }

    if (session.status !== 'OPEN') {
        return { status: 400, data: { message: "Only OPEN sessions can be edited" } };
    }

    const { title, type, location, spotsAvailable, startTime, price, priceDest, visibility } = body;

    if (spotsAvailable !== undefined && spotsAvailable < session.spotsFilled) {
        return { status: 400, data: { message: `Cannot reduce spots below current player count (${session.spotsFilled})` } };
    }

    const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: {
            ...(title !== undefined && { title }),
            ...(type !== undefined && { type }),
            ...(location !== undefined && { location }),
            ...(spotsAvailable !== undefined && { spotsAvailable }),
            ...(startTime !== undefined && { startTime: new Date(startTime) }),
            ...(price !== undefined && { price }),
            ...(priceDest !== undefined && { priceDest }),
            ...(visibility !== undefined && { visibility }),
        },
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } }
            }
        }
    });

    return { status: 200, data: { message: "Session updated", session: updated } };
};

const cancleSession = (id) => {

}

export {
    getActiveSession,
    createSession,
    getSessionById,
    getNearbySessions,
    updateSessionStatus,
    updateOpenSession
};
