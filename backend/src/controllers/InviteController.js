import * as inviteService from '../services/inviteService.js';

const sendSessionInvites = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) return res.status(400).json({ message: 'Invalid session ID' });

        const { inviteeIds } = req.body;
        const result = await inviteService.sendSessionInvites(sessionId, req.user.profileId, inviteeIds);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Send session invites error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const getPendingInvites = async (req, res) => {
    try {
        const result = await inviteService.getPendingInvites(req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Get pending invites error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const respondToInvite = async (req, res) => {
    try {
        const inviteId = parseInt(req.params.id);
        if (isNaN(inviteId)) return res.status(400).json({ message: 'Invalid invite ID' });

        const { action } = req.body;
        const result = await inviteService.respondToInvite(req.user.profileId, inviteId, action);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Respond to invite error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const declineAllInvites = async (req, res) => {
    try {
        const result = await inviteService.declineAllInvites(req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Decline all invites error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export { sendSessionInvites, getPendingInvites, respondToInvite, declineAllInvites };
