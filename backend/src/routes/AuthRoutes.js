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

// auth routes (apple, google, username & password)
authRouter.post("/login/google", loginWithGoogle);
authRouter.post("/login/apple", loginWithApple);
authRouter.post("/register/google", registerWithGoogle);
authRouter.post("/register/apple", registerWithApple);
authRouter.post("/signup", registerWithDefaultAuth);
authRouter.post("/login", loginWithDefaultAuth);


export default authRouter;