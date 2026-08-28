import { getIo } from '../socket/io.js';
import { prisma } from '../utils/sessionHelpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const utcDayIndex = (date) => {
    const d = new Date(date);
    return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / DAY_MS);
};

const getPlayedDay = (record) => utcDayIndex(record.gameSession?.startTime ?? record.createdAt);

const calculatePlayStreaks = (records, now = new Date()) => {
    const playedDays = [...new Set(records.map(getPlayedDay))].sort((a, b) => b - a);
    if (playedDays.length === 0) return { currentStreak: 0, bestStreak: 0 };

    let bestStreak = 1;
    let run = 1;
    for (let i = 1; i < playedDays.length; i++) {
        if (playedDays[i - 1] - playedDays[i] === 1) {
            run++;
        } else {
            run = 1;
        }
        bestStreak = Math.max(bestStreak, run);
    }

    const today = utcDayIndex(now);
    const latestPlayedDay = playedDays[0];
    let currentStreak = 0;
    if (today - latestPlayedDay <= 1) {
        currentStreak = 1;
        for (let i = 1; i < playedDays.length; i++) {
            if (playedDays[i - 1] - playedDays[i] !== 1) break;
            currentStreak++;
        }
    }

    return {
        currentStreak,
        bestStreak: Math.max(bestStreak, currentStreak),
    };
};

// Always recomputes all stats from scratch rather than incrementing cached values.
// This is intentionally safe-but-slow: it prevents drift if a record is ever corrected
// and keeps the logic simple since we don't have high write volume.
// Streaks are play streaks: one streak day per calendar day with a finalized game.
// A current streak is active only if the latest played day is today or yesterday.
const recalculateStats = async (profileId) => {
    const records = await prisma.playerGameRecord.findMany({
        where: {
            profileId,
            gameSession: { gameResult: { confirmedByAll: true } },
        },
        include: { gameSession: { select: { startTime: true } } },
        orderBy: { gameSession: { startTime: 'desc' } },
    });

    const gamesPlayed = records.length;
    const wins = records.filter(r => r.result === 'WIN').length;
    const winRate = gamesPlayed > 0 ? (wins / gamesPlayed) * 100 : 0;

    const { currentStreak, bestStreak } = calculatePlayStreaks(records);

    await prisma.profile.update({
        where: { id: profileId },
        data: { gamesPlayed, wins, winRate, currentStreak, bestStreak },
    });
};

const finalizeResultAndRecalculateStats = async (sessionId, records) => {
    await prisma.gameResult.update({
        where: { gameSessionId: sessionId },
        data: { confirmedByAll: true },
    });

    await Promise.all(records.map(r => recalculateStats(r.profileId)));
};

// Creates the GameResult and one PlayerGameRecord per JOINED participant in a single
// transaction. The host's own record is pre-confirmed (confirmed: true) so they are
// excluded from the voting window — only non-host players need to confirm or dispute.
// autoConfirmAt is stamped on the GameResult row so clients can show a live countdown
// even if they reconnect mid-vote. The in-memory setTimeout is the enforcement mechanism;
// it does not survive a server restart (see autoConfirmPending for the idempotency guard).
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
                    confirmed: p.profileId === hostProfileId,  // host pre-confirmed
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

    const msUntilDeadline = autoConfirmAt.getTime() - Date.now();
    setTimeout(() => autoConfirmPending(sessionId), msUntilDeadline);

    return { status: 201, data: { message: 'Result logged', gameResult } };
};

// Runs at the autoConfirmAt deadline. Bulk-confirms any players who neither confirmed
// nor disputed, then checks if the majority rule is satisfied to finalize the result.
// The confirmedByAll guard at the top makes this safe to call multiple times —
// if everyone voted before the deadline it's already true and this exits immediately.
const autoConfirmPending = async (sessionId) => {
    const existing = await prisma.gameResult.findUnique({
        where: { gameSessionId: sessionId },
        select: { confirmedByAll: true },
    });
    if (!existing || existing.confirmedByAll) return;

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

    // Majority rule: disputes from a minority don't block finalization.
    // Disputes are flagged in PlayerGameRecord for manual review but stats still update.
    if (confirmedCount > total / 2) {
        const finalResult = await prisma.gameResult.findUnique({
            where: { gameSessionId: sessionId },
            include: { winner: { select: { id: true, userName: true } } },
        });

        await finalizeResultAndRecalculateStats(sessionId, allRecords);

        io?.to(`session:${sessionId}`).emit('session-result-finalized', {
            sessionId,
            winnerId: finalResult.winnerId,
            winnerName: finalResult.winner.userName,
            statsUpdated: true,
            timestamp,
        });
    }
};

// Called when a non-host player explicitly votes. Finalizes immediately if everyone
// has responded and majority approved — no need to wait for the deadline in that case.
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
        const gameResult = await prisma.gameResult.findUnique({
            where: { gameSessionId: sessionId },
            include: { winner: { select: { id: true, userName: true } } },
        });

        await finalizeResultAndRecalculateStats(sessionId, allRecords);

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

export { logResult, confirmResult, recalculateStats };
