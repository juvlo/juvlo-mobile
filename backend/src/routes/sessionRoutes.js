import express from "express";
const sessionRouter = express.Router();

import {
    createSession,
    getNearbySessions,
    getSessionById,
    updateSessionStatus,
    getActiveSession,
    updateOpenSession
} from '../controllers/SessionController.js';

sessionRouter.get("/active", getActiveSession);
sessionRouter.post("/", createSession);
sessionRouter.get("/", getNearbySessions);
sessionRouter.get("/:id", getSessionById);
sessionRouter.patch("/:id/status", updateSessionStatus);
sessionRouter.put("/:id", updateOpenSession);

export default sessionRouter;
