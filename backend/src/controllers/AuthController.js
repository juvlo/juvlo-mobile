import * as authService from '../services/authService.js';

// Legacy OAuth placeholders kept for older route contracts; Phase 1 OAuth uses /oauth/supabase.
const loginWithApple = (req, res) => {
    res.json({ message: "login with Apple" })
}

// Legacy OAuth placeholders kept for older route contracts; Phase 1 OAuth uses /oauth/supabase.
const loginWithGoogle = (req, res) => {
    res.json({ message: "login with Google" })
}

// Legacy OAuth placeholders kept for older route contracts; Phase 1 OAuth uses /oauth/supabase.
const registerWithGoogle = (req, res) => {
    res.json({ message: "register with Google" })
}

// Legacy OAuth placeholders kept for older route contracts; Phase 1 OAuth uses /oauth/supabase.
const registerWithApple = (req, res) => {
    res.json({ message: "register with Apple" })
}

// POST /api/auth/oauth/supabase - verifies a Supabase OAuth session and returns the app JWT/profile payload.
const loginWithSupabaseOAuth = async (req, res) => {
    try {
        const result = await authService.loginWithSupabaseOAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Supabase OAuth login error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

// POST /api/auth/login - email/password login; service owns credential checks and token construction.
const loginWithDefaultAuth = async (req, res) => {
    try {
        const result = await authService.loginWithDefaultAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

// POST /api/auth/signup - creates the account/profile pair through the auth service transaction.
const registerWithDefaultAuth = async (req, res) => {
    try {
        const result = await authService.registerWithDefaultAuth(req.body);
        res.status(result.status).json(result.data);
    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

// GET /api/auth/me - jwtAuthFilter populates req.user; service refreshes cached profile stats before responding.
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
