import * as friendService from '../services/friendService.js';

// GET /api/friendship/profile/:profileId
const getFriendProfile = async (req, res) => {
    try {
        const targetProfileId = parseInt(req.params.profileId);
        if (isNaN(targetProfileId)) return res.status(400).json({ message: 'Invalid profile ID' });
        const result = await friendService.getFriendProfile(req.user.profileId, targetProfileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Get friend profile error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// GET /api/friendship
const getFriends = async (req, res) => {
    try {
        const result = await friendService.getFriends(req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Get friends error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// GET /api/friendship/search?q=
const searchProfiles = async (req, res) => {
    try {
        const result = await friendService.searchProfiles(req.user.profileId, req.query.q);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Search profiles error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// POST /api/friendship/request
const sendFriendRequest = async (req, res) => {
    try {
        const { addresseeId } = req.body;
        if (!addresseeId) return res.status(400).json({ message: 'addresseeId is required' });
        const result = await friendService.sendFriendRequest(req.user.profileId, addresseeId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Send friend request error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// GET /api/friendship/request
const getIncomingRequests = async (req, res) => {
    try {
        const result = await friendService.getIncomingRequests(req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Get incoming requests error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// GET /api/friendship/:id
const getFriendship = async (req, res) => {
    try {
        const friendshipId = parseInt(req.params.id);
        if (isNaN(friendshipId)) return res.status(400).json({ message: 'Invalid friendship ID' });
        const result = await friendService.getFriendship(req.user.profileId, friendshipId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Get friendship error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// PATCH /api/friendship/:id/request
const respondToRequest = async (req, res) => {
    try {
        const friendshipId = parseInt(req.params.id);
        if (isNaN(friendshipId)) return res.status(400).json({ message: 'Invalid friendship ID' });
        const { accept } = req.body;
        if (typeof accept !== 'boolean') return res.status(400).json({ message: 'accept (boolean) is required' });
        const result = await friendService.respondToRequest(req.user.profileId, friendshipId, accept);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Respond to request error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// DELETE /api/friendship/:id
const removeFriend = async (req, res) => {
    try {
        const friendshipId = parseInt(req.params.id);
        if (isNaN(friendshipId)) return res.status(400).json({ message: 'Invalid friendship ID' });
        const result = await friendService.removeFriend(req.user.profileId, friendshipId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Remove friend error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// PATCH /api/friendship/:id/block
const blockFriend = async (req, res) => {
    try {
        const friendshipId = parseInt(req.params.id);
        if (isNaN(friendshipId)) return res.status(400).json({ message: 'Invalid friendship ID' });
        const result = await friendService.blockFriend(req.user.profileId, friendshipId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Block friend error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export { getFriends, searchProfiles, sendFriendRequest, getIncomingRequests, getFriendship, respondToRequest, removeFriend, blockFriend, getFriendProfile };
