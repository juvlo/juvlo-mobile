import { PrismaClient, Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getIo } from '../socket/io.js';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const sessionInclude = {
    host: { select: { id: true, userName: true } },
    participants: {
        where: { status: 'JOINED' },
        include: { profile: { select: { id: true, userName: true } } },
    },
    gameResult: {
        include: { winner: { select: { id: true, userName: true } } },
    },
    playerRecords: true,
};

const buildSessionResponse = (role, session, profileId) => {
    const { playerRecords, gameResult, ...rest } = session;
    const myRecord = playerRecords?.find(r => r.profileId === profileId) ?? null;
    const confirmedCount = playerRecords?.filter(r => r.confirmed && !r.disputed).length ?? 0;
    const totalCount = playerRecords?.length ?? 0;

    const participantRecords = playerRecords?.map(r => ({
        profileId: r.profileId,
        result: r.result,
        confirmed: r.confirmed,
        disputed: r.disputed,
    })) ?? [];

    return {
        role,
        session: {
            ...rest,
            gameResult: gameResult ? {
                id: gameResult.id,
                winnerId: gameResult.winnerId,
                winnerName: gameResult.winner.userName,
                confirmedByAll: gameResult.confirmedByAll,
                confirmed: confirmedCount,
                total: totalCount,
                autoConfirmAt: gameResult.autoConfirmAt?.toISOString() ?? null,
            } : null,
            myRecord: myRecord ? {
                result: myRecord.result,
                confirmed: myRecord.confirmed,
                disputed: myRecord.disputed,
            } : null,
            participantRecords,
        },
    };
};

const getActiveSession = async (profileId) => {
    const activeStatuses = ['OPEN', 'INPROGRESS'];
    const pendingResultWhere = {
        OR: [
            { gameResult: null },
            { gameResult: { confirmedByAll: false } },
        ],
    };

    // Host: OPEN/INPROGRESS first, then CLOSED with unfinalized result
    const hostedSession = await prisma.gameSession.findFirst({
        where: { hostId: profileId, status: { in: activeStatuses } },
        include: sessionInclude,
        orderBy: { createdAt: 'desc' },
    });
    if (hostedSession) return buildSessionResponse('host', hostedSession, profileId);

    const closedHostedSession = await prisma.gameSession.findFirst({
        where: { hostId: profileId, status: 'CLOSED', ...pendingResultWhere },
        include: sessionInclude,
        orderBy: { createdAt: 'desc' },
    });
    if (closedHostedSession) return buildSessionResponse('host', closedHostedSession, profileId);

    // Player: OPEN/INPROGRESS first, then CLOSED with unconfirmed record
    const participation = await prisma.sessionParticipant.findFirst({
        where: { profileId, status: 'JOINED', gameSession: { status: { in: activeStatuses } } },
        include: { gameSession: { include: sessionInclude } },
    });
    if (participation) return buildSessionResponse('player', participation.gameSession, profileId);

    const closedParticipation = await prisma.sessionParticipant.findFirst({
        where: {
            profileId,
            status: 'JOINED',
            gameSession: { status: 'CLOSED', ...pendingResultWhere },
        },
        include: { gameSession: { include: sessionInclude } },
    });
    if (closedParticipation) return buildSessionResponse('player', closedParticipation.gameSession, profileId);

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
        INPROGRESS: ['CLOSED', 'CANCELLED', 'OPEN'],
    };

    const allowed = validTransitions[session.status];
    if (!allowed || !allowed.includes(newStatus)) {
        return { status: 400, data: { message: `Cannot transition from ${session.status} to ${newStatus}` } };
    }

    const updateData = { status: newStatus };

    if (newStatus === 'INPROGRESS') {
        const joinedCount = await prisma.sessionParticipant.count({
            where: { gameSessionId: sessionId, status: 'JOINED' },
        });
        if (joinedCount < 2) {
            return { status: 400, data: { message: "At least 2 players must be joined to start the game" } };
        }
        updateData.startTime = new Date();
    }

    if (newStatus === 'OPEN') {
        const joinedCount = await prisma.sessionParticipant.count({
            where: { gameSessionId: sessionId, status: 'JOINED' },
        });
        if (joinedCount > 1) {
            return { status: 400, data: { message: "Cannot reopen a session that still has active players" } };
        }
    }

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

    const io = getIo();
    const timestamp = new Date().toISOString();

    if (newStatus === 'INPROGRESS') {
        io?.to(`session:${sessionId}`).emit('session-started', {
            sessionId,
            startedAt: updated.startTime,
            participants: updated.participants,
            timestamp,
        });
    }

    if (newStatus === 'CLOSED') {
        io?.to(`session:${sessionId}`).emit('session-closed', {
            sessionId,
            timestamp,
        });
    }

    if (newStatus === 'CANCELLED') {
        io?.to(`session:${sessionId}`).emit('session-cancelled', {
            sessionId,
            hostProfileId: session.hostId,
            timestamp,
        });
    }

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

// Join an OPEN session immediately. spotsFilled is incremented atomically inside
// a transaction so concurrent joins can never push the count above spotsAvailable.
const joinSession = async (sessionId, profileId) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
    });

    if (!session) {
        return { status: 404, data: { message: "Session not found" } };
    }

    if (session.status !== 'OPEN') {
        return { status: 409, data: { message: "Session is no longer open for reservations" } };
    }

    if (session.spotsFilled >= session.spotsAvailable) {
        return { status: 409, data: { message: "No spots available in this session" } };
    }

    if (session.hostId === profileId) {
        return { status: 409, data: { message: "You are already in this session as the host" } };
    }

    const active = await getActiveSession(profileId);
    if (active) {
        const msg = active.role === 'host'
            ? "You must cancel your hosted session before joining another"
            : "You must leave your current session before joining another";
        return { status: 409, data: { message: msg } };
    }

    const existing = await prisma.sessionParticipant.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: sessionId, profileId } },
    });

    if (existing) {
        if (existing.status === 'JOINED') {
            return { status: 409, data: { message: "You have already reserved a spot in this session" } };
        }
        if (existing.status === 'KICKED') {
            return { status: 403, data: { message: "You have been removed from this session by the host" } };
        }
        // Previously LEFT — reinstate atomically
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
        getIo()?.to(`session:${sessionId}`).emit('participant-joined', { sessionId, profileId });
        return { status: 200, data: { message: "Spot reserved", participant } };
    }

    const [participant] = await prisma.$transaction([
        prisma.sessionParticipant.create({
            data: { gameSessionId: sessionId, profileId, status: 'JOINED', paymentStatus: 'PAID' },
        }),
        prisma.gameSession.update({
            where: { id: sessionId },
            data: { spotsFilled: { increment: 1 } },
        }),
    ]);

    getIo()?.to(`session:${sessionId}`).emit('participant-joined', { sessionId, profileId });
    return { status: 201, data: { message: "Spot reserved", participant } };
};

// Host kicks a JOINED participant. Updates their record to KICKED, decrements
// spotsFilled, and notifies the player and all session members via WebSocket.
const kickParticipant = async (sessionId, participantId, hostProfileId) => {
    const participant = await prisma.sessionParticipant.findUnique({
        where: { id: participantId },
        include: { gameSession: true },
    });

    if (!participant || participant.gameSessionId !== sessionId) {
        return { status: 404, data: { message: "Participant not found" } };
    }
    if (participant.gameSession.hostId !== hostProfileId) {
        return { status: 403, data: { message: "Only the host can kick participants" } };
    }
    if (participant.profileId === hostProfileId) {
        return { status: 400, data: { message: "You cannot kick yourself" } };
    }
    if (participant.status !== 'JOINED') {
        return { status: 409, data: { message: "Participant is not active in this session" } };
    }

    await prisma.$transaction([
        prisma.sessionParticipant.update({
            where: { id: participantId },
            data: { status: 'KICKED', leftAt: new Date() },
        }),
        prisma.gameSession.update({
            where: { id: sessionId },
            data: { spotsFilled: { decrement: 1 } },
        }),
    ]);

    const io = getIo();
    io?.to(`user:${participant.profileId}`).emit('you-were-kicked', { sessionId });
    io?.to(`session:${sessionId}`).emit('participant-kicked', {
        sessionId,
        kickedProfileId: participant.profileId,
    });

    return { status: 200, data: { message: "Participant kicked" } };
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

    const io = getIo();
    io?.to(`session:${sessionId}`).emit('participant-left', {
        sessionId,
        leftProfileId: profileId,
        timestamp: new Date().toISOString(),
    });

    if (participant.gameSession.status === 'INPROGRESS') {
        const remainingCount = await prisma.sessionParticipant.count({
            where: { gameSessionId: sessionId, status: 'JOINED' },
        });
        if (remainingCount === 1) {
            io?.to(`user:${participant.gameSession.hostId}`).emit('session-all-players-left', {
                sessionId,
                timestamp: new Date().toISOString(),
            });
        }
    }

    return { status: 200, data: { message: "You have left the session" } };
};

const transferHost = async (sessionId, hostProfileId, newHostProfileId) => {
    if (newHostProfileId === hostProfileId) {
        return { status: 400, data: { message: "You are already the host" } };
    }

    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
    });

    if (!session) return { status: 404, data: { message: "Session not found" } };
    if (session.hostId !== hostProfileId) {
        return { status: 403, data: { message: "Only the host can transfer host permissions" } };
    }
    if (session.status !== 'OPEN' && session.status !== 'INPROGRESS') {
        return { status: 400, data: { message: "Cannot transfer host in this session state" } };
    }

    const targetParticipant = await prisma.sessionParticipant.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: sessionId, profileId: newHostProfileId } },
        include: { profile: { select: { id: true, userName: true } } },
    });

    if (!targetParticipant || targetParticipant.status !== 'JOINED') {
        return { status: 400, data: { message: "Target player is not an active participant" } };
    }

    const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: { hostId: newHostProfileId },
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } },
            },
        },
    });

    getIo()?.to(`session:${sessionId}`).emit('session-host-changed', {
        sessionId,
        newHostId: newHostProfileId,
        newHostName: targetParticipant.profile.userName,
        previousHostId: hostProfileId,
        timestamp: new Date().toISOString(),
    });

    return { status: 200, data: { message: "Host transferred", session: updated } };
};

const recalculateStats = async (profileId) => {
    const records = await prisma.playerGameRecord.findMany({
        where: { profileId },
        orderBy: { createdAt: 'desc' },
    });

    const gamesPlayed = records.length;
    const wins = records.filter(r => r.result === 'WIN').length;
    const winRate = gamesPlayed > 0 ? wins / gamesPlayed : 0;

    let currentStreak = 0;
    for (const r of records) {
        if (r.result === 'WIN') currentStreak++;
        else break;
    }

    const allStreaks = [];
    let streak = 0;
    for (const r of [...records].reverse()) {
        if (r.result === 'WIN') { streak++; allStreaks.push(streak); }
        else streak = 0;
    }
    const bestStreak = allStreaks.length > 0 ? Math.max(...allStreaks) : 0;

    await prisma.profile.update({
        where: { id: profileId },
        data: { gamesPlayed, wins, winRate, currentStreak, bestStreak },
    });
};

const logResult = async (sessionId, hostProfileId, winnerId) => {
    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
        include: {
            participants: { where: { status: 'JOINED' } },
            gameResult: true,
        },
    });

    if (!session) return { status: 404, data: { message: 'Session not found' } };
    if (session.hostId !== hostProfileId) return { status: 403, data: { message: 'Only the host can log results' } };
    if (session.status !== 'CLOSED') return { status: 400, data: { message: 'Session must be closed before logging results' } };
    if (session.gameResult) return { status: 409, data: { message: 'Result already logged for this session' } };

    const isParticipant = session.participants.some(p => p.profileId === winnerId);
    if (!isParticipant) return { status: 400, data: { message: 'Winner must be a participant in this session' } };

    const autoConfirmAt = new Date(Date.now() + 5 * 60 * 1000);

    const [gameResult] = await prisma.$transaction([
        prisma.gameResult.create({
            data: { gameSessionId: sessionId, winnerId, confirmedByAll: false, autoConfirmAt },
            include: { winner: { select: { id: true, userName: true } } },
        }),
        ...session.participants.map(p =>
            prisma.playerGameRecord.create({
                data: {
                    gameSessionId: sessionId,
                    profileId: p.profileId,
                    result: p.profileId === winnerId ? 'WIN' : 'LOSS',
                    confirmed: p.profileId === hostProfileId,
                    disputed: false,
                },
            })
        ),
    ]);

    getIo()?.to(`session:${sessionId}`).emit('session-winner-logged', {
        sessionId,
        winnerId,
        winnerName: gameResult.winner.userName,
        autoConfirmAt: autoConfirmAt.toISOString(),
        timestamp: new Date().toISOString(),
    });

    // Auto-confirm any players who haven't voted at the deadline
    const msUntilDeadline = autoConfirmAt.getTime() - Date.now();
    setTimeout(() => autoConfirmPending(sessionId), msUntilDeadline);

    return { status: 201, data: { message: 'Result logged', gameResult } };
};

const autoConfirmPending = async (sessionId) => {
    const existing = await prisma.gameResult.findUnique({
        where: { gameSessionId: sessionId },
        select: { confirmedByAll: true },
    });
    if (!existing || existing.confirmedByAll) return;

    const unresponded = await prisma.playerGameRecord.findMany({
        where: { gameSessionId: sessionId, confirmed: false, disputed: false },
    });
    if (unresponded.length === 0) return;

    await prisma.playerGameRecord.updateMany({
        where: { gameSessionId: sessionId, confirmed: false, disputed: false },
        data: { confirmed: true },
    });

    const allRecords = await prisma.playerGameRecord.findMany({ where: { gameSessionId: sessionId } });
    const total = allRecords.length;
    const confirmedCount = allRecords.filter(r => r.confirmed && !r.disputed).length;
    const disputedCount = allRecords.filter(r => r.disputed).length;
    const io = getIo();
    const timestamp = new Date().toISOString();

    io?.to(`session:${sessionId}`).emit('session-result-update', {
        sessionId,
        confirmed: confirmedCount,
        disputed: disputedCount,
        total,
        timestamp,
    });

    if (confirmedCount > total / 2) {
        await prisma.gameResult.update({
            where: { gameSessionId: sessionId },
            data: { confirmedByAll: true },
        });

        const finalResult = await prisma.gameResult.findUnique({
            where: { gameSessionId: sessionId },
            include: { winner: { select: { id: true, userName: true } } },
        });

        await Promise.all(allRecords.map(r => recalculateStats(r.profileId)));

        io?.to(`session:${sessionId}`).emit('session-result-finalized', {
            sessionId,
            winnerId: finalResult.winnerId,
            winnerName: finalResult.winner.userName,
            statsUpdated: true,
            timestamp,
        });
    }
};

const confirmResult = async (sessionId, profileId, approved) => {
    const session = await prisma.gameSession.findUnique({ where: { id: sessionId }, select: { hostId: true } });
    if (!session) return { status: 404, data: { message: 'Session not found' } };
    if (session.hostId === profileId) return { status: 403, data: { message: 'The host cannot confirm their own result' } };

    const record = await prisma.playerGameRecord.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: sessionId, profileId } },
    });

    if (!record) return { status: 404, data: { message: 'No game record found for this player' } };
    if (record.confirmed || record.disputed) return { status: 409, data: { message: 'You have already responded to this result' } };

    await prisma.playerGameRecord.update({
        where: { id: record.id },
        data: approved ? { confirmed: true } : { disputed: true },
    });

    const allRecords = await prisma.playerGameRecord.findMany({ where: { gameSessionId: sessionId } });
    const total = allRecords.length;
    const confirmedCount = allRecords.filter(r => r.confirmed && !r.disputed).length;
    const disputedCount = allRecords.filter(r => r.disputed).length;
    const respondedCount = allRecords.filter(r => r.confirmed || r.disputed).length;

    const io = getIo();
    const timestamp = new Date().toISOString();

    io?.to(`session:${sessionId}`).emit('session-result-update', {
        sessionId,
        confirmed: confirmedCount,
        disputed: disputedCount,
        total,
        timestamp,
    });

    // Finalize when everyone has responded and majority approved
    if (respondedCount === total && confirmedCount > total / 2) {
        await prisma.gameResult.update({
            where: { gameSessionId: sessionId },
            data: { confirmedByAll: true },
        });

        const gameResult = await prisma.gameResult.findUnique({
            where: { gameSessionId: sessionId },
            include: { winner: { select: { id: true, userName: true } } },
        });

        await Promise.all(allRecords.map(r => recalculateStats(r.profileId)));

        io?.to(`session:${sessionId}`).emit('session-result-finalized', {
            sessionId,
            winnerId: gameResult.winnerId,
            winnerName: gameResult.winner.userName,
            statsUpdated: true,
            timestamp,
        });
    }

    return { status: 200, data: { message: approved ? 'Result confirmed' : 'Result disputed' } };
};

export {
    getActiveSession,
    createSession,
    getSessionById,
    getNearbySessions,
    updateSessionStatus,
    updateOpenSession,
    joinSession,
    leaveSession,
    kickParticipant,
    transferHost,
    logResult,
    confirmResult,
};
