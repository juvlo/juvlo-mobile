import * as authService from '../services/authService.js';

const loginWithApple = (req, res) => {
    res.json({ message: "login with Apple" })
}

const loginWithGoogle = (req, res) => {
    res.json({ message: "login with Google" })
}

const registerWithGoogle = (req, res) => {
    res.json({ message: "register with Google" })
}

const registerWithApple = (req, res) => {
    res.json({ message: "register with Apple" })
}

const loginWithSupabaseOAuth = async (req, res) => {
    try {
        const result = await authService.loginWithSupabaseOAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Supabase OAuth login error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

const loginWithDefaultAuth = async (req, res) => {
    try {
        const result = await authService.loginWithDefaultAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

const registerWithDefaultAuth = async (req, res) => {
    try {
        const result = await authService.registerWithDefaultAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

const getCurrentUser = async (req, res) => {
    try {
        const result = await authService.getCurrentUser(req.user.accountId);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Current user fetch error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export {
    loginWithApple,
    loginWithGoogle,
    registerWithGoogle,
    registerWithApple,
    loginWithSupabaseOAuth,
    loginWithDefaultAuth,
    registerWithDefaultAuth,
    getCurrentUser,
}
