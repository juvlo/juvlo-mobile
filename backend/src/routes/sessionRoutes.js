import express from "express";
const sessionRouter = express.Router();

import {
    createSession,
    getNearbySessions,
    getSessionById,
    updateSessionStatus,
    getActiveSession,
} from '../controllers/SessionController.js';

sessionRouter.get("/active", getActiveSession);
sessionRouter.post("/", createSession);
sessionRouter.get("/", getNearbySessions);
sessionRouter.get("/:id", getSessionById);
sessionRouter.patch("/:id/status", updateSessionStatus);

export default sessionRouter;
