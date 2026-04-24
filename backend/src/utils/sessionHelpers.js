import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
export const prisma = new PrismaClient({ adapter });

// Shared Prisma include shape used by any query that returns a full session to the client.
// playerRecords is the raw join table — buildSessionResponse strips and reshapes it before sending.
export const sessionInclude = {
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

// Transforms a raw Prisma session row into the shape the frontend expects.
// gameResult is flattened (winner object → winnerName scalar, raw counts computed here).
// myRecord is the calling player's own PlayerGameRecord, null if they have no record yet.
// participantRecords exposes per-player vote state so the host's result-status screen
// can show who has confirmed/disputed without a separate API call.
export const buildSessionResponse = (role, session, profileId) => {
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
