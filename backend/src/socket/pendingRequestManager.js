import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getIo } from './io.js';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

// participantId → NodeJS.Timeout
const timers = new Map();

const EXPIRY_MS = 5 * 60 * 1000;

export const schedulePendingExpiry = ({ participantId, sessionId, hostProfileId, playerProfileId }) => {
    const timer = setTimeout(async () => {
        timers.delete(participantId);
        try {
            const participant = await prisma.sessionParticipant.findUnique({
                where: { id: participantId },
            });
            // Only act if still PENDING — host may have already responded
            if (!participant || participant.status !== 'PENDING') return;

            await prisma.sessionParticipant.update({
                where: { id: participantId },
                data: { status: 'EXPIRED' },
            });

            const io = getIo();
            if (!io) return;
            io.to(`user:${hostProfileId}`).emit('join-request-expired', { participantId, sessionId });
            io.to(`user:${playerProfileId}`).emit('join-request-expired', { sessionId });
        } catch (err) {
            console.error('pendingRequestManager expiry error:', err);
        }
    }, EXPIRY_MS);

    timers.set(participantId, timer);
};

export const cancelPendingExpiry = (participantId) => {
    const timer = timers.get(participantId);
    if (timer) {
        clearTimeout(timer);
        timers.delete(participantId);
    }
};
