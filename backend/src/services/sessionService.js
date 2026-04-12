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
    const { title, type, location, latitude, longitude, visibility, price, spotsAvailable, startTime } = sessionData;

    if (!title || !type || !location || !spotsAvailable || !startTime) {
        return { status: 400, data: { message: "Title, type, location, spotsAvailable, and startTime are required" } };
    }

    if (spotsAvailable < 2) {
        return { status: 400, data: { message: "A game session needs at least 2 spots" } };
    }

    if (price !== undefined && price !== null && parseFloat(price) > 10) {
        return { status: 400, data: { message: "Entry fee cannot exceed $10" } };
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

// Approximate km-based bounding box — 1 deg lat ≈ 111 km, lng shrinks with cos(lat)
const boundingBox = (lat, lng, radiusKm) => {
    const latDelta = radiusKm / 111;
    const lngDelta = radiusKm / (111 * Math.cos(lat * (Math.PI / 180)));
    return {
        minLat: lat - latDelta, maxLat: lat + latDelta,
        minLng: lng - lngDelta, maxLng: lng + lngDelta,
    };
};

const getNearbySessions = async (profileId, filters) => {
    const {
        lat, lng, radius,
        search, type,
        minPrice, maxPrice,
        availableOnly,
        timeSort, customFrom, customTo,
    } = filters;

    const where = {
        status: 'OPEN',
        visibility: 'PUBLIC',
        hostId: { not: profileId },
    };

    // Location — only applied when coordinates are provided
    if (lat && lng) {
        const parsedLat = parseFloat(lat);
        const parsedLng = parseFloat(lng);
        const radiusKm = radius ? parseFloat(radius) : 25;
        const box = boundingBox(parsedLat, parsedLng, radiusKm);
        where.latitude  = { gte: box.minLat, lte: box.maxLat, not: null };
        where.longitude = { gte: box.minLng, lte: box.maxLng, not: null };
    }

    // Search — title, game type, or host username
    if (search) {
        where.OR = [
            { title:    { contains: search, mode: 'insensitive' } },
            { type:     { contains: search, mode: 'insensitive' } },
            { host:     { userName: { contains: search, mode: 'insensitive' } } },
        ];
    }

    // Game type
    if (type) where.type = { contains: type, mode: 'insensitive' };

    // Price — only apply each bound when the value is a non-empty string
    const parsedMin = minPrice && minPrice !== '' ? parseFloat(minPrice) : null;
    const parsedMax = maxPrice && maxPrice !== '' ? parseFloat(maxPrice) : null;
    if (parsedMin !== null || parsedMax !== null) {
        where.price = {};
        if (parsedMin !== null) where.price.gte = parsedMin;
        if (parsedMax !== null) where.price.lte = parsedMax;
    }

    // Time range
    if (customFrom || customTo) {
        where.startTime = {};
        if (customFrom) where.startTime.gte = new Date(customFrom);
        if (customTo)   where.startTime.lte = new Date(customTo);
    }

    const orderBy = timeSort === 'latest'
        ? { startTime: 'desc' }
        : { startTime: 'asc' };

    const sessions = await prisma.gameSession.findMany({
        where,
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                select: { profileId: true },
            },
        },
        orderBy,
    });

    // availableOnly — Prisma can't compare two columns directly, filter in JS
    const result = availableOnly === 'true'
        ? sessions.filter(s => s.spotsFilled < s.spotsAvailable)
        : sessions;

    return { status: 200, data: { sessions: result } };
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

    const { title, type, location, spotsAvailable, startTime, price, visibility } = body;

    if (spotsAvailable !== undefined && spotsAvailable < session.spotsFilled) {
        return { status: 400, data: { message: `Cannot reduce spots below current player count (${session.spotsFilled})` } };
    }

    if (price !== undefined && price !== null && parseFloat(price) > 10) {
        return { status: 400, data: { message: "Entry fee cannot exceed $10" } };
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
