import { PrismaClient, Prisma } from '@prisma/client';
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


const getNearbySessions = async (profileId, filters) => {
    const {
        city,
        search, type,
        minPrice, maxPrice,
        availableOnly,
        timeSort, customFrom, customTo,
    } = filters;

    const conditions = [
        Prisma.sql`gs.status = 'OPEN'`,
        Prisma.sql`gs.visibility = 'PUBLIC'`,
        Prisma.sql`gs."hostId" != ${profileId}`,
    ];

    if (city?.trim()) {
        conditions.push(Prisma.sql`gs.location ILIKE ${'%' + city.trim() + '%'}`);
    }

    let rankOrder = Prisma.sql``;

    if (search?.trim()) {
        // websearch_to_tsquery parses the sentence into lexemes + operators e.g. 'chess' & 'cafe'
        // regexp_replace strips the surrounding quotes and appends :* to each lexeme for prefix matching
        // to_tsquery receives e.g. chess:* & cafe:*
        const tsquery = Prisma.sql`
            to_tsquery('english',
                regexp_replace(
                    websearch_to_tsquery('english', ${search.trim()})::text,
                    '''(\\w+)''',
                    '\\1:*',
                    'g'
                )
            )
        `;
        conditions.push(Prisma.sql`gs.title_tsv @@ ${tsquery}`);
        rankOrder = Prisma.sql`ts_rank(gs.title_tsv, ${tsquery}) DESC,`;
    }

    if (type) {
        conditions.push(Prisma.sql`gs.type ILIKE ${'%' + type + '%'}`);
    }

    const parsedMin = minPrice && minPrice !== '' ? parseFloat(minPrice) : null;
    const parsedMax = maxPrice && maxPrice !== '' ? parseFloat(maxPrice) : null;
    if (parsedMin !== null) conditions.push(Prisma.sql`gs.price >= ${parsedMin}`);
    if (parsedMax !== null) conditions.push(Prisma.sql`gs.price <= ${parsedMax}`);

    if (customFrom) conditions.push(Prisma.sql`gs."startTime" >= ${new Date(customFrom)}`);
    if (customTo)   conditions.push(Prisma.sql`gs."startTime" <= ${new Date(customTo)}`);

    if (availableOnly === 'true') {
        conditions.push(Prisma.sql`gs."spotsFilled" < gs."spotsAvailable"`);
    }

    const whereClause = Prisma.join(conditions, ' AND ');
    const orderDir = timeSort === 'latest' ? Prisma.sql`DESC` : Prisma.sql`ASC`;

    const sessions = await prisma.$queryRaw`
        SELECT
            gs.id::int,
            gs.title,
            gs.type,
            gs.location,
            gs.latitude,
            gs.longitude,
            gs.status,
            gs.visibility,
            gs."hostId"::int        AS "hostId",
            gs.price,
            gs."spotsAvailable"::int AS "spotsAvailable",
            gs."spotsFilled"::int    AS "spotsFilled",
            gs."startTime",
            gs."endTime",
            gs."createdAt",
            gs."updatedAt",
            json_build_object('id', p.id::int, 'userName', p."userName") AS host,
            COALESCE(
                json_agg(json_build_object('profileId', sp."profileId"::int))
                    FILTER (WHERE sp."profileId" IS NOT NULL),
                '[]'::json
            ) AS participants
        FROM "GameSession" gs
        JOIN "Profile" p ON p.id = gs."hostId"
        LEFT JOIN "SessionParticipant" sp
            ON sp."gameSessionId" = gs.id AND sp.status = 'JOINED'
        WHERE ${whereClause}
        GROUP BY gs.id, p.id, p."userName"
        ORDER BY ${rankOrder} gs."startTime" ${orderDir}
    `;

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

// Reserve a spot for a player in an OPEN session.
// All Phase 1 games are free, so paymentStatus is set to PAID immediately.
// spotsFilled is incremented atomically inside a transaction so concurrent
// reservations can never push the count above spotsAvailable.
const joinSession = async (sessionId, profileId) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
    });

    if (!session) {
        return { status: 404, data: { message: "Session not found" } };
    }

    // Only OPEN sessions accept new reservations
    if (session.status !== 'OPEN') {
        return { status: 409, data: { message: "Session is no longer open for reservations" } };
    }

    // Guard against the session being full (race-condition safe — DB also enforces this via spotsFilled)
    if (session.spotsFilled >= session.spotsAvailable) {
        return { status: 409, data: { message: "No spots available in this session" } };
    }

    // The host is already implicitly in the session
    if (session.hostId === profileId) {
        return { status: 409, data: { message: "You are already in this session as the host" } };
    }

    // A player can only be in one active session at a time — they must leave before joining another
    const active = await getActiveSession(profileId);
    if (active) {
        const msg = active.role === 'host'
            ? "You must cancel your hosted session before joining another"
            : "You must leave your current session before joining another";
        return { status: 409, data: { message: msg } };
    }

    // Check whether a participant record already exists for this player
    const existing = await prisma.sessionParticipant.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: sessionId, profileId } },
    });

    if (existing) {
        if (existing.status === 'JOINED') {
            return { status: 409, data: { message: "You have already reserved a spot in this session" } };
        }

        // Player previously left — reinstate their record instead of creating a duplicate
        const [participant] = await prisma.$transaction([
            prisma.sessionParticipant.update({
                where: { id: existing.id },
                data: { status: 'JOINED', leftAt: null, paymentStatus: 'PAID' },
            }),
            prisma.gameSession.update({
                where: { id: sessionId },
                data: { spotsFilled: { increment: 1 } },
            }),
        ]);
        return { status: 200, data: { message: "Spot reserved", participant } };
    }

    // First-time reservation: create participant + bump spotsFilled atomically
    const [participant] = await prisma.$transaction([
        prisma.sessionParticipant.create({
            data: {
                gameSessionId: sessionId,
                profileId,
                status: 'JOINED',
                paymentStatus: 'PAID', // free for Phase 1; swap for PENDING when Stripe is added
            },
        }),
        prisma.gameSession.update({
            where: { id: sessionId },
            data: { spotsFilled: { increment: 1 } },
        }),
    ]);

    return { status: 201, data: { message: "Spot reserved", participant } };
};

// Player voluntarily leaves an OPEN or INPROGRESS session.
// Sets the participant record to LEFT and decrements spotsFilled atomically.
const leaveSession = async (sessionId, profileId) => {
    const participant = await prisma.sessionParticipant.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: sessionId, profileId } },
        include: { gameSession: true },
    });

    if (!participant || participant.status !== 'JOINED') {
        return { status: 404, data: { message: "You are not an active participant in this session" } };
    }

    // Hosts must cancel the session rather than simply leave
    if (participant.gameSession.hostId === profileId) {
        return { status: 409, data: { message: "Hosts cannot leave — cancel the session instead" } };
    }

    await prisma.$transaction([
        prisma.sessionParticipant.update({
            where: { id: participant.id },
            data: { status: 'LEFT', leftAt: new Date() },
        }),
        prisma.gameSession.update({
            where: { id: sessionId },
            data: { spotsFilled: { decrement: 1 } },
        }),
    ]);

    return { status: 200, data: { message: "You have left the session" } };
};

const cancleSession = (id) => {

}

export {
    getActiveSession,
    createSession,
    getSessionById,
    getNearbySessions,
    updateSessionStatus,
    updateOpenSession,
    joinSession,
    leaveSession,
};
