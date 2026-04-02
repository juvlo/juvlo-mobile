import express from "express";
const authRouter = express.Router();

import {
    loginWithApple,
    loginWithGoogle,
    registerWithGoogle,
    registerWithApple,
    loginWithDefaultAuth,
    registerWithDefaultAuth
} from '../controllers/AuthController.js'

authRouter.post("/login/google", loginWithGoogle);
authRouter.post("/login/apple", loginWithApple);
authRouter.post("/register/google", registerWithGoogle);
authRouter.post("/register/apple", registerWithApple);
authRouter.post("/register", registerWithDefaultAuth);
authRouter.post("/login", loginWithDefaultAuth);


export default authRouter;