import { Server } from 'socket.io';
import { socketAuth } from './socketAuth.js';
import { setIo } from './io.js';

export const initSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: { origin: '*', methods: ['GET', 'POST'] },
    });

    setIo(io);
    io.use(socketAuth);

    io.on('connection', (socket) => {
        const { profileId } = socket.data.user;

        // Every authenticated user gets their own personal notification room
        socket.join(`user:${profileId}`);

        // Client joins a session room when they open a session view
        socket.on('join-session-room', (sessionId) => {
            socket.join(`session:${sessionId}`);
        });

        socket.on('leave-session-room', (sessionId) => {
            socket.leave(`session:${sessionId}`);
        });

        socket.on('disconnect', () => {});
    });

    return io;
};
