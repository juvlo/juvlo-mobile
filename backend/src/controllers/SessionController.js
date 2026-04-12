import * as sessionService from '../services/sessionService.js';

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

const getSessionById = async (req, res) => {
    try {
        const sessionId = parseInt(req.params.id);
        if (isNaN(sessionId)) {
            return res.status(400).json({ message: "Invalid session ID" });
        }
        const result = await sessionService.getSessionById(sessionId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Get session error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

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

const cancelSession = (req, res) => {
    const profileId = req.user.profileId;
    const sessionId = req.params.id;

}

export {
    createSession,
    getNearbySessions,
    getSessionById,
    updateSessionStatus,
    getActiveSession,
    updateOpenSession,
    cancelSession
};
