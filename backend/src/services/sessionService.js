import { Prisma } from '@prisma/client';
import crypto from 'crypto';
import { getIo } from '../socket/io.js';
import { prisma, sessionInclude, buildSessionResponse } from '../utils/sessionHelpers.js';

const createInviteLinkToken = () => crypto.randomBytes(24).toString('base64url');

const ensureInviteLinkToken = async (session) => {
    if (session.inviteLinkToken) return session;

    const inviteLinkToken = createInviteLinkToken();
    await prisma.gameSession.update({
        where: { id: session.id },
        data: { inviteLinkToken },
    });

    return { ...session, inviteLinkToken };
};

const areFriends = async (profileId, friendId) => {
    const friendship = await prisma.friendship.findFirst({
        where: {
            status: 'ACCEPTED',
            OR: [
                { requesterId: profileId, addresseeId: friendId },
                { requesterId: friendId, addresseeId: profileId },
            ],
        },
    });
    return !!friendship;
};

// Returns the single "active" session that should drive the app's in-session UI.
// Priority order matters: an OPEN/INPROGRESS session always wins over a CLOSED one
// waiting for result confirmation, so a host who closes and immediately re-opens
// doesn't get stuck on the result screen. The host check runs before the player check
// so that a host who is also a JOINED participant of their own session always gets
// role='host' (they are auto-joined on create).
const getActiveSession = async (profileId) => {
    const activeStatuses = ['OPEN', 'INPROGRESS'];
    const pendingResultWhere = {
        OR: [
            { gameResult: null },
            { gameResult: { confirmedByAll: false } },
        ],
    };

    // Host: OPEN/INPROGRESS first, then CLOSED with unfinalized result
    let hostedSession = await prisma.gameSession.findFirst({
        where: { hostId: profileId, status: { in: activeStatuses } },
        include: sessionInclude,
        orderBy: { createdAt: 'desc' },
    });
    if (hostedSession) {
        hostedSession = await ensureInviteLinkToken(hostedSession);
        return buildSessionResponse('host', hostedSession, profileId);
    }

    let closedHostedSession = await prisma.gameSession.findFirst({
        where: { hostId: profileId, status: 'CLOSED', ...pendingResultWhere },
        include: sessionInclude,
        orderBy: { createdAt: 'desc' },
    });
    if (closedHostedSession) {
        closedHostedSession = await ensureInviteLinkToken(closedHostedSession);
        return buildSessionResponse('host', closedHostedSession, profileId);
    }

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

    // $10 cap is a product rule — fee goes to the host, not a payment processor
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
            inviteLinkToken: createInviteLinkToken(),
            price: price ?? 0,
            spotsAvailable,
            spotsFilled: 1,   // host occupies one spot immediately
            startTime: new Date(startTime),
            hostId: profileId,
        },
        include: {
            host: { select: { id: true, userName: true } }
        }
    });

    // Host is auto-joined so they appear in the participants list and count toward spotsFilled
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

const getSessionById = async (sessionId, profileId = null) => {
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

    if (session.hostId === profileId && !session.inviteLinkToken) {
        const updated = await ensureInviteLinkToken(session);
        session.inviteLinkToken = updated.inviteLinkToken;
    }

    if (session.hostId !== profileId) {
        session.inviteLinkToken = null;
    }

    return { status: 200, data: { session } };
};

// Raw SQL is used here because Prisma's typed query builder can't express
// ts_rank ordering for full-text search without $queryRaw.
// All user-supplied values are passed as parameterised Prisma.sql bindings —
// never string-concatenated — so injection is not possible.
const getNearbySessions = async (profileId, filters) => {
    const {
        city,
        search, type,
        minPrice, maxPrice,
        availableOnly,
        timeSort, customFrom, customTo,
        visibility,
    } = filters;

    // Friendship subquery — matches both directions of the bidirectional Friendship row
    const friendshipExists = Prisma.sql`
        EXISTS (
            SELECT 1 FROM "Friendship" f
            WHERE f.status = 'ACCEPTED'
              AND (
                (f."requesterId" = ${profileId} AND f."addresseeId" = gs."hostId")
                OR
                (f."addresseeId" = ${profileId} AND f."requesterId" = gs."hostId")
              )
        )
    `;

    let visibilityCondition;
    if (visibility === 'public') {
        visibilityCondition = Prisma.sql`gs.visibility = 'PUBLIC'`;
    } else if (visibility === 'friends_only') {
        visibilityCondition = Prisma.sql`(gs.visibility = 'FRIENDS_ONLY' AND ${friendshipExists})`;
    } else {
        // Default: public games + friends-only games where the host is a friend
        visibilityCondition = Prisma.sql`(gs.visibility = 'PUBLIC' OR (gs.visibility = 'FRIENDS_ONLY' AND ${friendshipExists}))`;
    }

    const conditions = [
        Prisma.sql`gs.status = 'OPEN'`,
        visibilityCondition,
        Prisma.sql`gs."hostId" != ${profileId}`,
    ];

    if (city?.trim()) {
        conditions.push(Prisma.sql`gs.location ILIKE ${'%' + city.trim() + '%'}`);
    }

    let rankOrder = Prisma.sql``;

    if (search?.trim()) {
        const searchVector = Prisma.sql`
            to_tsvector(
                'english',
                coalesce(gs.title, '') || ' ' || coalesce(gs.type, '') || ' ' || coalesce(gs.location, '')
            )
        `;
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
        conditions.push(Prisma.sql`${searchVector} @@ ${tsquery}`);
        rankOrder = Prisma.sql`ts_rank(${searchVector}, ${tsquery}) DESC,`;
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

// Enforces the session status state machine: OPEN → INPROGRESS → CLOSED, or any → CANCELLED.
// INPROGRESS → OPEN is allowed only as a reopen after all players have left (enforced below).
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

    // Reopen guard: only allow if the host is the sole remaining participant,
    // which is the state reached after the "all players left" prompt on the frontend.
    if (newStatus === 'OPEN') {
        const joinedCount = await prisma.sessionParticipant.count({
            where: { gameSessionId: sessionId, status: 'JOINED' },
        });
        if (joinedCount > 1) {
            return { status: 400, data: { message: "Cannot reopen a session that still has active players" } };
        }
    }

    // Stamp endTime on close only if it wasn't already set (host may have set it via end-game flow)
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

    // Can't shrink spots below the number of players already in the session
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
            ...(!session.inviteLinkToken && { inviteLinkToken: createInviteLinkToken() }),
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

const getInviteLinkSession = async (inviteToken) => {
    if (!inviteToken || typeof inviteToken !== 'string') {
        return { status: 400, data: { message: "Invite token is required" } };
    }

    const session = await prisma.gameSession.findUnique({
        where: { inviteLinkToken: inviteToken },
        include: {
            host: { select: { id: true, userName: true } },
            participants: {
                where: { status: 'JOINED' },
                include: { profile: { select: { id: true, userName: true } } },
            },
        },
    });

    if (!session) {
        return { status: 404, data: { message: "Invite link not found" } };
    }

    return { status: 200, data: { session } };
};

const reserveOpenSpot = async (tx, sessionId) => {
    const reserved = await tx.$executeRaw`
        UPDATE "GameSession"
        SET "spotsFilled" = "spotsFilled" + 1
        WHERE id = ${sessionId}
          AND status = 'OPEN'
          AND "spotsFilled" < "spotsAvailable"
    `;

    if (reserved !== 1) {
        throw new Error('SESSION_SPOT_UNAVAILABLE');
    }
};

const getSpotUnavailableResponse = async (sessionId) => {
    const latest = await prisma.gameSession.findUnique({
        where: { id: sessionId },
        select: { status: true, spotsFilled: true, spotsAvailable: true },
    });

    if (!latest) {
        return { status: 404, data: { message: "Session not found" } };
    }

    if (latest.status !== 'OPEN') {
        return { status: 409, data: { message: "This session is no longer open" } };
    }

    return { status: 409, data: { message: "Game is full :(" } };
};

const joinSessionByInviteLink = async (inviteToken, profileId) => {
    if (!inviteToken || typeof inviteToken !== 'string') {
        return { status: 400, data: { message: "Invite token is required" } };
    }

    const session = await prisma.gameSession.findUnique({
        where: { inviteLinkToken: inviteToken },
    });

    if (!session) {
        return { status: 404, data: { message: "Invite link not found" } };
    }

    if (session.status !== 'OPEN') {
        return { status: 409, data: { message: "This session is no longer open" } };
    }

    if (session.spotsFilled >= session.spotsAvailable) {
        return { status: 409, data: { message: "Game is full :(" } };
    }

    if (session.hostId === profileId) {
        return { status: 409, data: { message: "You are already in this session as the host" } };
    }

    if (session.visibility === 'FRIENDS_ONLY') {
        const friend = await areFriends(profileId, session.hostId);
        if (!friend) {
            return {
                status: 403,
                data: {
                    code: 'FRIENDSHIP_REQUIRED',
                    hostId: session.hostId,
                    message: "You need to be friends with the host to join this friends-only game",
                },
            };
        }
    }

    const active = await getActiveSession(profileId);
    if (active) {
        const msg = active.role === 'host'
            ? "You must cancel your hosted session before joining another"
            : "You must leave your current session before joining another";
        return { status: 409, data: { message: msg } };
    }

    const existing = await prisma.sessionParticipant.findUnique({
        where: { gameSessionId_profileId: { gameSessionId: session.id, profileId } },
    });

    if (existing) {
        if (existing.status === 'JOINED') {
            return { status: 409, data: { message: "You have already reserved a spot in this session" } };
        }
        if (existing.status === 'KICKED') {
            return { status: 403, data: { message: "You have been removed from this session by the host" } };
        }

        try {
            const participant = await prisma.$transaction(async (tx) => {
                await reserveOpenSpot(tx, session.id);
                return tx.sessionParticipant.update({
                    where: { id: existing.id },
                    data: { status: 'JOINED', leftAt: null, paymentStatus: 'PAID', inviteId: null },
                });
            });
            getIo()?.to(`session:${session.id}`).emit('participant-joined', { sessionId: session.id, profileId });
            return { status: 200, data: { message: "Spot reserved", sessionId: session.id, participant } };
        } catch (error) {
            if (error.message === 'SESSION_SPOT_UNAVAILABLE') {
                return getSpotUnavailableResponse(session.id);
            }
            throw error;
        }
    }

    try {
        const participant = await prisma.$transaction(async (tx) => {
            await reserveOpenSpot(tx, session.id);
            return tx.sessionParticipant.create({
                data: { gameSessionId: session.id, profileId, status: 'JOINED', paymentStatus: 'PAID' },
            });
        });

        getIo()?.to(`session:${session.id}`).emit('participant-joined', { sessionId: session.id, profileId });
        return { status: 201, data: { message: "Spot reserved", sessionId: session.id, participant } };
    } catch (error) {
        if (error.message === 'SESSION_SPOT_UNAVAILABLE') {
            return getSpotUnavailableResponse(session.id);
        }
        throw error;
    }
};

// Join an OPEN session. spotsFilled is incremented atomically inside a transaction
// so concurrent joins can never push the count above spotsAvailable.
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
        return { status: 409, data: { message: "Game is full :(" } };
    }

    if (session.hostId === profileId) {
        return { status: 409, data: { message: "You are already in this session as the host" } };
    }

    if (session.visibility === 'INVITE_ONLY') {
        return { status: 403, data: { message: "Invite-only sessions must be joined from an invite" } };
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
        // Previously LEFT - reinstate the existing row rather than creating a duplicate,
        // so game history (PlayerGameRecord) stays correctly associated with one participant row.
        try {
            const participant = await prisma.$transaction(async (tx) => {
                await reserveOpenSpot(tx, sessionId);
                return tx.sessionParticipant.update({
                    where: { id: existing.id },
                    data: { status: 'JOINED', leftAt: null, paymentStatus: 'PAID' },
                });
            });
            getIo()?.to(`session:${sessionId}`).emit('participant-joined', { sessionId, profileId });
            return { status: 200, data: { message: "Spot reserved", participant } };
        } catch (error) {
            if (error.message === 'SESSION_SPOT_UNAVAILABLE') {
                return getSpotUnavailableResponse(sessionId);
            }
            throw error;
        }
    }

    try {
        const participant = await prisma.$transaction(async (tx) => {
            await reserveOpenSpot(tx, sessionId);
            return tx.sessionParticipant.create({
                data: { gameSessionId: sessionId, profileId, status: 'JOINED', paymentStatus: 'PAID' },
            });
        });

        getIo()?.to(`session:${sessionId}`).emit('participant-joined', { sessionId, profileId });
        return { status: 201, data: { message: "Spot reserved", participant } };
    } catch (error) {
        if (error.message === 'SESSION_SPOT_UNAVAILABLE') {
            return getSpotUnavailableResponse(sessionId);
        }
        throw error;
    }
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

    // During an in-progress game, alert the host when they're the only one left
    // so they can decide to reopen or cancel rather than being silently stranded.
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
    // you-were-kicked goes to the player's personal room so they're notified even if
    // they've navigated away from the game screen. participant-kicked goes to the session
    // room so all other players see the headcount update.
    io?.to(`user:${participant.profileId}`).emit('you-were-kicked', { sessionId });
    io?.to(`session:${sessionId}`).emit('participant-kicked', {
        sessionId,
        kickedProfileId: participant.profileId,
    });

    return { status: 200, data: { message: "Participant kicked" } };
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

    // Target must be an active participant — can't hand host to someone who already left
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

export {
    getActiveSession,
    createSession,
    getSessionById,
    getNearbySessions,
    updateSessionStatus,
    updateOpenSession,
    getInviteLinkSession,
    joinSession,
    joinSessionByInviteLink,
    leaveSession,
    kickParticipant,
    transferHost,
};
