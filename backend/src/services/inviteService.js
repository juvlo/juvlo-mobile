import { getIo } from '../socket/io.js';
import { prisma } from '../utils/sessionHelpers.js';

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

const hasActiveSession = async (profileId) => {
    const hosted = await prisma.gameSession.findFirst({
        where: {
            hostId: profileId,
            status: { in: ['OPEN', 'INPROGRESS'] },
        },
    });
    if (hosted) return true;

    const joined = await prisma.sessionParticipant.findFirst({
        where: {
            profileId,
            status: 'JOINED',
            gameSession: { status: { in: ['OPEN', 'INPROGRESS'] } },
        },
    });
    return !!joined;
};

const sendSessionInvites = async (sessionId, hostProfileId, inviteeIds) => {
    if (!Array.isArray(inviteeIds) || inviteeIds.length === 0) {
        return { status: 400, data: { message: 'inviteeIds must contain at least one profile ID' } };
    }

    const uniqueInviteeIds = [...new Set(inviteeIds.map(Number))].filter(id => Number.isInteger(id));
    if (uniqueInviteeIds.length === 0) {
        return { status: 400, data: { message: 'No valid invitee IDs provided' } };
    }

    const session = await prisma.gameSession.findUnique({
        where: { id: sessionId },
        include: { host: { select: { id: true, userName: true } } },
    });

    if (!session) return { status: 404, data: { message: 'Session not found' } };
    if (session.hostId !== hostProfileId) {
        return { status: 403, data: { message: 'Only the host can invite players' } };
    }
    if (session.visibility !== 'INVITE_ONLY') {
        return { status: 400, data: { message: 'Invites can only be sent for invite-only sessions' } };
    }
    if (session.status !== 'OPEN') {
        return { status: 400, data: { message: 'Invites can only be sent while the session is open' } };
    }

    const invited = [];
    const skipped = [];

    for (const inviteeId of uniqueInviteeIds) {
        if (inviteeId === hostProfileId) {
            skipped.push({ profileId: inviteeId, reason: 'HOST' });
            continue;
        }

        const friend = await areFriends(hostProfileId, inviteeId);
        if (!friend) {
            skipped.push({ profileId: inviteeId, reason: 'NOT_FRIENDS' });
            continue;
        }

        const existingParticipant = await prisma.sessionParticipant.findUnique({
            where: {
                gameSessionId_profileId: {
                    gameSessionId: sessionId,
                    profileId: inviteeId,
                },
            },
        });

        if (existingParticipant?.status === 'JOINED') {
            skipped.push({ profileId: inviteeId, reason: 'ALREADY_JOINED' });
            continue;
        }

        if (existingParticipant?.status === 'KICKED') {
            skipped.push({ profileId: inviteeId, reason: 'REMOVED_BY_HOST' });
            continue;
        }

        const invite = await prisma.gameInvite.upsert({
            where: {
                gameSessionId_invitedProfileId: {
                    gameSessionId: sessionId,
                    invitedProfileId: inviteeId,
                },
            },
            create: {
                gameSessionId: sessionId,
                invitedById: hostProfileId,
                invitedProfileId: inviteeId,
                status: 'PENDING',
            },
            update: {
                status: 'PENDING',
                respondedAt: null,
            },
        });

        await prisma.sessionParticipant.upsert({
            where: {
                gameSessionId_profileId: {
                    gameSessionId: sessionId,
                    profileId: inviteeId,
                },
            },
            create: {
                gameSessionId: sessionId,
                profileId: inviteeId,
                status: 'INVITED',
                inviteId: invite.id,
            },
            update: {
                status: 'INVITED',
                inviteId: invite.id,
                leftAt: null,
            },
        });

        invited.push(invite);

        getIo()?.to(`user:${inviteeId}`).emit('invite-received', {
            inviteId: invite.id,
            sessionId,
            title: session.title,
            type: session.type,
            host: session.host,
            timestamp: new Date().toISOString(),
        });
    }

    return {
        status: 201,
        data: {
            message: 'Invites sent',
            invitedCount: invited.length,
            skipped,
        },
    };
};

const getPendingInvites = async (profileId) => {
    const invites = await prisma.gameInvite.findMany({
        where: {
            invitedProfileId: profileId,
            status: 'PENDING',
            gameSession: { status: 'OPEN' },
        },
        include: {
            invitedBy: { select: { id: true, userName: true } },
            gameSession: {
                select: {
                    id: true,
                    title: true,
                    type: true,
                    location: true,
                    price: true,
                    spotsAvailable: true,
                    spotsFilled: true,
                    startTime: true,
                    visibility: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    return { status: 200, data: { invites } };
};

const respondToInvite = async (profileId, inviteId, action) => {
    const normalized = action?.toUpperCase();
    if (!['ACCEPT', 'DECLINE'].includes(normalized)) {
        return { status: 400, data: { message: 'action must be ACCEPT or DECLINE' } };
    }

    const invite = await prisma.gameInvite.findUnique({
        where: { id: inviteId },
        include: { gameSession: true },
    });

    if (!invite) return { status: 404, data: { message: 'Invite not found' } };
    if (invite.invitedProfileId !== profileId) {
        return { status: 403, data: { message: 'This invite does not belong to you' } };
    }
    if (invite.status !== 'PENDING') {
        return { status: 409, data: { message: 'This invite has already been resolved' } };
    }

    if (normalized === 'DECLINE') {
        await prisma.$transaction([
            prisma.gameInvite.update({
                where: { id: inviteId },
                data: { status: 'DECLINED', respondedAt: new Date() },
            }),
            prisma.sessionParticipant.updateMany({
                where: { gameSessionId: invite.gameSessionId, profileId, status: 'INVITED' },
                data: { status: 'DENIED', leftAt: new Date() },
            }),
        ]);
        return { status: 200, data: { message: 'Invite declined' } };
    }

    if (invite.gameSession.status !== 'OPEN') {
        return { status: 409, data: { message: 'This session is no longer open' } };
    }
    if (invite.gameSession.spotsFilled >= invite.gameSession.spotsAvailable) {
        return { status: 409, data: { message: 'No spots available in this session' } };
    }
    if (await hasActiveSession(profileId)) {
        return { status: 409, data: { message: 'Leave your current session before accepting an invite' } };
    }

    await prisma.$transaction([
        prisma.gameInvite.update({
            where: { id: inviteId },
            data: { status: 'ACCEPTED', respondedAt: new Date() },
        }),
        prisma.gameInvite.updateMany({
            where: {
                invitedProfileId: profileId,
                status: 'PENDING',
                id: { not: inviteId },
            },
            data: { status: 'DECLINED', respondedAt: new Date() },
        }),
        prisma.sessionParticipant.updateMany({
            where: {
                profileId,
                status: 'INVITED',
                gameSessionId: { not: invite.gameSessionId },
            },
            data: { status: 'DENIED', leftAt: new Date() },
        }),
        prisma.sessionParticipant.upsert({
            where: {
                gameSessionId_profileId: {
                    gameSessionId: invite.gameSessionId,
                    profileId,
                },
            },
            create: {
                gameSessionId: invite.gameSessionId,
                profileId,
                status: 'JOINED',
                paymentStatus: 'PAID',
                inviteId,
            },
            update: {
                status: 'JOINED',
                paymentStatus: 'PAID',
                leftAt: null,
                inviteId,
            },
        }),
        prisma.gameSession.update({
            where: { id: invite.gameSessionId },
            data: { spotsFilled: { increment: 1 } },
        }),
    ]);

    getIo()?.to(`session:${invite.gameSessionId}`).emit('participant-joined', {
        sessionId: invite.gameSessionId,
        profileId,
        timestamp: new Date().toISOString(),
    });

    return { status: 200, data: { message: 'Invite accepted', sessionId: invite.gameSessionId } };
};

const declineAllInvites = async (profileId) => {
    await prisma.gameInvite.updateMany({
        where: { invitedProfileId: profileId, status: 'PENDING' },
        data: { status: 'DECLINED', respondedAt: new Date() },
    });

    await prisma.sessionParticipant.updateMany({
        where: { profileId, status: 'INVITED' },
        data: { status: 'DENIED', leftAt: new Date() },
    });

    return { status: 200, data: { message: 'All invites declined' } };
};

export { sendSessionInvites, getPendingInvites, respondToInvite, declineAllInvites };
