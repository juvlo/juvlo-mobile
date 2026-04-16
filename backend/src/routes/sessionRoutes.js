import express from "express";
const sessionRouter = express.Router();

import {
    createSession,
    getNearbySessions,
    getSessionById,
    updateSessionStatus,
    getActiveSession,
    updateOpenSession,
    joinSession,
    leaveSession,
} from '../controllers/SessionController.js';

// All routes below are mounted at /api/sessions and protected by jwtAuthFilter (see server.js)

sessionRouter.get("/active", getActiveSession);       // caller's current active session
sessionRouter.post("/", createSession);               // host creates a session
sessionRouter.get("/", getNearbySessions);            // discover open sessions (with filters)
sessionRouter.get("/:id", getSessionById);            // single session detail
sessionRouter.patch("/:id/status", updateSessionStatus); // host advances state machine
sessionRouter.put("/:id", updateOpenSession);         // host edits an OPEN session
sessionRouter.post("/:id/join", joinSession);         // player reserves a spot
sessionRouter.post("/:id/leave", leaveSession);       // player leaves a session

export default sessionRouter;
