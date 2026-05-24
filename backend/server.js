import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import authRoutes from './src/routes/authRoutes.js';
import sessionRoutes from './src/routes/sessionRoutes.js';
import friendRoutes from './src/routes/friendRoutes.js';
import inviteRoutes from './src/routes/inviteRoutes.js';
import jwtAuthFiler from './src/middleware/jwtAuthFilter.js';
import { initSocket } from './src/socket/socketManager.js';

const app = express();
const httpServer = http.createServer(app);

app.use(express.json());
app.use(cors());
app.use('/api/auth', authRoutes);

app.use(jwtAuthFiler);
app.use('/api/sessions', sessionRoutes);
app.use('/api/friendship', friendRoutes);
app.use('/api/invites', inviteRoutes);

initSocket(httpServer);

httpServer.listen(5000, '0.0.0.0', () => {
    console.log('Listening on port 5000');
});
