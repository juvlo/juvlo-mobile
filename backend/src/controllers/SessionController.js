import * as sessionService from '../services/sessionService.js';
import * as liveSessionService from '../services/liveSessionService.js';



// POST /api/sessions — host creates a new game session
const createSession = async (req, res) => {
    try {
        const profileId = req.user.profileId;
        if (!profileId) {
            return res.status(400).json({ message: "Profile ID is required" });
        }
        const result = await sessionService.createSession(profileId, req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Create session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// GET /api/sessions — discover open public sessions (supports query filters)
const getNearbySessions = async (req, res) => {
    try {
        const profileId = req.user.profileId;
        const result = await sessionService.getNearbySessions(profileId, req.query);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Get sessions error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// GET /api/sessions/:id — fetch a single session by ID (public)
const getSessionById = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const result = await sessionService.getSessionById(sessionId, req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Get session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// PATCH /api/sessions/:id/status — host advances the session state machine (OPEN → INPROGRESS → CLOSED | CANCELLED)
const updateSessionStatus = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const profileId = req.user.profileId;
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ message: "Status is required" });
        }
        const result = await sessionService.updateSessionStatus(sessionId, profileId, status);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Update session status error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// GET /api/sessions/active — returns the caller's current active session (hosting or playing)
const getActiveSession = async (req, res) => {
    try {
        const profileId = req.user.profileId;
        if (!profileId) {
            return res.status(400).json({ message: "Profile ID is required" });
        }
        const activeSession = await sessionService.getActiveSession(profileId);
        res.status(200).json({ activeSession });
    } catch (error) {
        console.error("Get active session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// PUT /api/sessions/:id — host edits an OPEN session's details
const updateOpenSession = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const profileId = req.user.profileId;
        const result = await sessionService.updateOpenSession(sessionId, profileId, req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Update open session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

// POST /api/sessions/:id/join — player reserves a spot in an OPEN session
const joinSession = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const profileId = req.user.profileId;
        const result = await sessionService.joinSession(sessionId, profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Join session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const getInviteLinkSession = async (req, res) => {
    try {
        const result = await sessionService.getInviteLinkSession(req.params.token);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Get invite link session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const joinSessionByInviteLink = async (req, res) => {
    try {
        const result = await sessionService.joinSessionByInviteLink(req.params.token, req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Join session by invite link error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// POST /api/sessions/:id/leave — player leaves a session they joined
const leaveSession = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const profileId = req.user.profileId;
        const result = await sessionService.leaveSession(sessionId, profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Leave session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// PATCH /api/sessions/:id/participants/:pid/kick — host kicks a participant
const kickParticipant = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        const participantId = parseInt(req.params.pid);
        if (isNaN(sessionId) || isNaN(participantId)) {
            return res.status(400).json({ message: "Invalid ID" });
        }
        const result = await sessionService.kickParticipant(sessionId, participantId, req.user.profileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Kick participant error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// POST /api/sessions/:id/result — host logs the winner after game ends
const logResult = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) return res.status(400).json({ message: 'Invalid session ID' });
        const { winnerId } = req.body;
        if (!winnerId) return res.status(400).json({ message: 'winnerId is required' });
        const result = await liveSessionService.logResult(sessionId, req.user.profileId, winnerId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Log result error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// POST /api/sessions/:id/confirm — player confirms or disputes the logged result
const confirmResult = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) return res.status(400).json({ message: 'Invalid session ID' });
        const { approved } = req.body;
        if (typeof approved !== 'boolean') return res.status(400).json({ message: 'approved (boolean) is required' });
        const result = await liveSessionService.confirmResult(sessionId, req.user.profileId, approved);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error('Confirm result error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// PATCH /api/sessions/:id/transfer-host — host hands off host role to another participant
const transferHost = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const { newHostProfileId } = req.body;
        if (!newHostProfileId) {
            return res.status(400).json({ message: "newHostProfileId is required" });
        }
        const result = await sessionService.transferHost(sessionId, req.user.profileId, newHostProfileId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Transfer host error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export {
    createSession,
    getNearbySessions,
    getSessionById,
    updateSessionStatus,
    getActiveSession,
    updateOpenSession,
    getInviteLinkSession,
    joinSession,
    joinSessionByInviteLink,
    leaveSession,
    kickParticipant,
    transferHost,
    logResult,
    confirmResult,
};
