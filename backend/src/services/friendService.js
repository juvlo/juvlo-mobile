import { prisma } from '../utils/sessionHelpers.js';

// Case-insensitive prefix search on userName using PostgreSQL full-text with the
// 'simple' dictionary (no stemming) and :* prefix operator.
// Special characters are stripped before building the tsquery to prevent parse errors.
// Results include the caller's friendship status with each profile so the frontend
// can render the correct action button without a second request.
const searchProfiles = async (profileId, query) => {
    const q = query?.trim();
    if (!q || q.length < 2) {
        return { status: 400, data: { message: 'Search query must be at least 2 characters' } };
    }

    const sanitized = q.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    if (!sanitized) {
        return { status: 400, data: { message: 'Query contains no searchable characters' } };
    }

    const results = await prisma.$queryRaw`
        SELECT
            p.id::int,
            p."userName",
            p."gamesPlayed"::int,
            p.wins::int,
            p."winRate",
            f.status             AS "friendshipStatus",
            f."requesterId"::int AS "friendshipRequesterId"
        FROM "Profile" p
        LEFT JOIN "Friendship" f
            ON  (f."requesterId" = ${profileId} AND f."addresseeId" = p.id)
            OR  (f."addresseeId" = ${profileId} AND f."requesterId" = p.id)
        WHERE to_tsvector('simple', p."userName") @@ to_tsquery('simple', ${sanitized + ':*'})
          AND p.id != ${profileId}
        ORDER BY p."userName" ASC
        LIMIT 20
    `;

    // Normalise friendship status to the caller's perspective
    const profiles = results.map(r => {
        let friendshipStatus = null;
        if (r.friendshipStatus === 'ACCEPTED') {
            friendshipStatus = 'ACCEPTED';
        } else if (r.friendshipStatus === 'PENDING') {
            friendshipStatus = r.friendshipRequesterId === profileId
                ? 'PENDING_SENT'
                : 'PENDING_RECEIVED';
        }
        return {
            id: r.id,
            userName: r.userName,
            gamesPlayed: r.gamesPlayed,
            wins: r.wins,
            winRate: r.winRate,
            friendshipStatus,
        };
    });

    return { status: 200, data: { profiles } };
};

const sendFriendRequest = async (requesterId, addresseeId) => {
    if (requesterId === addresseeId) {
        return { status: 400, data: { message: 'You cannot send a friend request to yourself' } };
    }

    const addressee = await prisma.profile.findUnique({ where: { id: addresseeId } });
    if (!addressee) {
        return { status: 404, data: { message: 'Player not found' } };
    }

    // Check both directions — a request from either side counts as existing
    const existing = await prisma.friendship.findFirst({
        where: {
            OR: [
                { requesterId, addresseeId },
                { requesterId: addresseeId, addresseeId: requesterId },
            ],
        },
    });

    if (existing) {
        if (existing.status === 'ACCEPTED') {
            return { status: 409, data: { message: 'You are already friends with this player' } };
        }
        if (existing.status === 'PENDING') {
            return { status: 409, data: { message: 'A friend request already exists' } };
        }
    }

    if (existing?.status === 'BLOCKED') {
        return { status: 403, data: { message: 'You cannot send a friend request to this player' } };
    }

    const friendship = await prisma.friendship.create({
        data: { requesterId, addresseeId, status: 'PENDING' },
    });

    return { status: 201, data: { message: 'Friend request sent', friendship } };
};

const getIncomingRequests = async (profileId) => {
    const requests = await prisma.friendship.findMany({
        where: { addresseeId: profileId, status: 'PENDING' },
        include: {
            requester: {
                select: { id: true, userName: true, gamesPlayed: true, wins: true, winRate: true },
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    return {
        status: 200,
        data: {
            requests: requests.map(f => ({
                friendshipId: f.id,
                requester: f.requester,
                createdAt: f.createdAt,
            })),
        },
    };
};

// Accepting updates status to ACCEPTED.
// Declining deletes the row entirely so the sender can re-request — same behaviour as Instagram.
const respondToRequest = async (profileId, friendshipId, accept) => {
    const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } });

    if (!friendship) {
        return { status: 404, data: { message: 'Friend request not found' } };
    }
    if (friendship.addresseeId !== profileId) {
        return { status: 403, data: { message: 'You cannot respond to this request' } };
    }
    if (friendship.status !== 'PENDING') {
        return { status: 409, data: { message: 'This request has already been resolved' } };
    }

    if (accept) {
        await prisma.friendship.update({
            where: { id: friendshipId },
            data: { status: 'ACCEPTED' },
        });
        return { status: 200, data: { message: 'Friend request accepted' } };
    }

    await prisma.friendship.delete({ where: { id: friendshipId } });
    return { status: 200, data: { message: 'Friend request declined' } };
};

// Returns all accepted friends. The caller can be either side of the Friendship row,
// so the "other" profile is whichever side is not the caller.
const getFriends = async (profileId) => {
    const friendships = await prisma.friendship.findMany({
        where: {
            status: 'ACCEPTED',
            OR: [{ requesterId: profileId }, { addresseeId: profileId }],
        },
        include: {
            requester: { select: { id: true, userName: true, gamesPlayed: true, wins: true, winRate: true } },
            addressee: { select: { id: true, userName: true, gamesPlayed: true, wins: true, winRate: true } },
        },
        orderBy: { updatedAt: 'desc' },
    });

    const friends = friendships.map(f => ({
        friendshipId: f.id,
        friend: f.requesterId === profileId ? f.addressee : f.requester,
    }));

    return { status: 200, data: { friends } };
};

// Only the two parties in the friendship can fetch it
const getFriendship = async (profileId, friendshipId) => {
    const friendship = await prisma.friendship.findUnique({
        where: { id: friendshipId },
        include: {
            requester: { select: { id: true, userName: true, gamesPlayed: true, wins: true, winRate: true } },
            addressee: { select: { id: true, userName: true, gamesPlayed: true, wins: true, winRate: true } },
        },
    });

    if (!friendship) {
        return { status: 404, data: { message: 'Friendship not found' } };
    }
    if (friendship.requesterId !== profileId && friendship.addresseeId !== profileId) {
        return { status: 403, data: { message: 'Access denied' } };
    }

    return { status: 200, data: { friendship } };
};

const removeFriend = async (profileId, friendshipId) => {
    const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } });

    if (!friendship) {
        return { status: 404, data: { message: 'Friendship not found' } };
    }
    if (friendship.requesterId !== profileId && friendship.addresseeId !== profileId) {
        return { status: 403, data: { message: 'Access denied' } };
    }
    if (friendship.status !== 'ACCEPTED') {
        return { status: 409, data: { message: 'You are not friends with this player' } };
    }

    await prisma.friendship.delete({ where: { id: friendshipId } });
    return { status: 200, data: { message: 'Friend removed' } };
};

const blockFriend = async (profileId, friendshipId) => {
    const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } });

    if (!friendship) {
        return { status: 404, data: { message: 'Friendship not found' } };
    }
    if (friendship.requesterId !== profileId && friendship.addresseeId !== profileId) {
        return { status: 403, data: { message: 'Access denied' } };
    }
    if (friendship.status === 'BLOCKED') {
        return { status: 409, data: { message: 'Already blocked' } };
    }

    await prisma.friendship.update({
        where: { id: friendshipId },
        data: { status: 'BLOCKED' },
    });
    return { status: 200, data: { message: 'Player blocked' } };
};

const getFriendProfile = async (callerId, targetProfileId) => {
    const friendship = await prisma.friendship.findFirst({
        where: {
            status: 'ACCEPTED',
            OR: [
                { requesterId: callerId, addresseeId: targetProfileId },
                { requesterId: targetProfileId, addresseeId: callerId },
            ],
        },
    });

    if (!friendship) {
        return { status: 403, data: { message: 'You are not friends with this player' } };
    }

    const profile = await prisma.profile.findUnique({
        where: { id: targetProfileId },
        select: {
            id: true,
            userName: true,
            gamesPlayed: true,
            wins: true,
            winRate: true,
            currentStreak: true,
            bestStreak: true,
        },
    });

    if (!profile) {
        return { status: 404, data: { message: 'Profile not found' } };
    }

    return { status: 200, data: { profile } };
};

export { getFriends, searchProfiles, sendFriendRequest, getIncomingRequests, respondToRequest, getFriendship, removeFriend, blockFriend, getFriendProfile };
