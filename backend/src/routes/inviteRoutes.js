import express from 'express';
import {
    getPendingInvites,
    respondToInvite,
    declineAllInvites,
} from '../controllers/InviteController.js';

const inviteRouter = express.Router();

inviteRouter.get('/', getPendingInvites);
inviteRouter.post('/decline-all', declineAllInvites);
inviteRouter.patch('/:id', respondToInvite);

export default inviteRouter;
