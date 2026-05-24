import express from "express";
const sessionRouter = express.Router();

import {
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
} from '../controllers/SessionController.js';
import { sendSessionInvites } from '../controllers/InviteController.js';

// All routes below are mounted at /api/sessions and protected by jwtAuthFilter (see server.js)

sessionRouter.get("/active", getActiveSession);       // caller's current active session
sessionRouter.get("/invite-link/:token", getInviteLinkSession);       // preview a token-based invite-only session
sessionRouter.post("/invite-link/:token/join", joinSessionByInviteLink); // join invite-only session by shared link
sessionRouter.post("/", createSession);               // host creates a session
sessionRouter.get("/", getNearbySessions);            // discover open sessions (with filters)
sessionRouter.get("/:id", getSessionById);            // single session detail
sessionRouter.patch("/:id/status", updateSessionStatus); // host advances state machine
sessionRouter.put("/:id", updateOpenSession);         // host edits an OPEN session
sessionRouter.post("/:id/join", joinSession);                          // player joins a session
sessionRouter.post("/:id/invites", sendSessionInvites);                 // host invites friends
sessionRouter.post("/:id/leave", leaveSession);                        // player leaves a session
sessionRouter.patch("/:id/participants/:pid/kick", kickParticipant);   // host kicks a participant
sessionRouter.patch("/:id/transfer-host", transferHost);               // host transfers host role
sessionRouter.post("/:id/result", logResult);                          // host logs winner
sessionRouter.post("/:id/confirm", confirmResult);                     // player confirms or disputes result

export default sessionRouter;
