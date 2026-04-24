import express from 'express';
import { getFriends, searchProfiles, sendFriendRequest, getIncomingRequests, getFriendship, respondToRequest, removeFriend, blockFriend } from '../controllers/FriendController.js';

const friendRouter = express.Router();

// Static routes must be registered before /:id to avoid shadowing
friendRouter.get('/', getFriends);
friendRouter.get('/search', searchProfiles);
friendRouter.get('/request', getIncomingRequests);
friendRouter.post('/request', sendFriendRequest);

// Parameterised routes
friendRouter.get('/:id', getFriendship);
friendRouter.patch('/:id/request', respondToRequest);
friendRouter.delete('/:id', removeFriend);
friendRouter.patch('/:id/block', blockFriend);

export default friendRouter;
