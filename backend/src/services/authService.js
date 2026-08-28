import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { recalculateStats } from './liveSessionService.js';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const JWT_SECRET = process.env.JWT_SECRET;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_AUTH_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

const buildAccountProfilePayload = (account) => ({
    account: {
        id: account.id,
        firstName: account.firstName,
        lastName: account.lastName,
        email: account.email,
    },
    profile: account.profile ? {
        id: account.profile.id,
        userName: account.profile.userName,
        wins: account.profile.wins,
        gamesPlayed: account.profile.gamesPlayed,
        winRate: account.profile.winRate,
        bestStreak: account.profile.bestStreak,
        currentStreak: account.profile.currentStreak,
        createdAt: account.profile.createdAt,
    } : null
});

const buildAuthPayload = (account) => {
    const token = jwt.sign(
        { accountId: account.id, profileId: account.profile?.id, email: account.email },
        JWT_SECRET,
        { expiresIn: '7d' }
    );

    return {
        message: "Login successful",
        token,
        ...buildAccountProfilePayload(account),
    };
};

const normalizeNamePart = (value, fallback) => {
    const cleaned = typeof value === 'string' ? value.trim() : '';
    return cleaned || fallback;
};

const splitDisplayName = (metadata = {}, email = '') => {
    const fullName = metadata.full_name || metadata.name || metadata.display_name || '';
    const [first, ...rest] = String(fullName).trim().split(/\s+/).filter(Boolean);
    const emailName = email.split('@')[0] || 'Player';

    return {
        firstName: normalizeNamePart(metadata.given_name || first, emailName),
        lastName: normalizeNamePart(metadata.family_name || rest.join(' '), 'Player'),
    };
};

const sanitizeUserName = (value) => {
    const cleaned = String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 20);

    return cleaned || 'player';
};

const createUniqueUserName = async (baseValue) => {
    const base = sanitizeUserName(baseValue);
    let candidate = base;
    let suffix = 1;

    while (await prisma.profile.findUnique({ where: { userName: candidate } })) {
        const suffixText = String(suffix);
        candidate = `${base.slice(0, Math.max(1, 20 - suffixText.length))}${suffixText}`;
        suffix += 1;
    }

    return candidate;
};

const getProviderId = (supabaseUser, provider) => {
    const matchingIdentity = supabaseUser.identities?.find(identity => identity.provider === provider);
    return matchingIdentity?.id || supabaseUser.id;
};

const verifySupabaseAccessToken = async (accessToken) => {
    if (!SUPABASE_URL || !SUPABASE_AUTH_KEY) {
        throw new Error('Missing Supabase auth configuration');
    }

    const response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
        headers: {
            apikey: SUPABASE_AUTH_KEY,
            Authorization: `Bearer ${accessToken}`,
        },
    });

    if (!response.ok) {
        return null;
    }

    return response.json();
};

const loginWithDefaultAuth = async ({ email, password }) => {
    if (!email || !password) {
        return { status: 400, data: { message: "Email and password are required" } };
    }

    const account = await prisma.account.findUnique({
        where: { email },
        include: { profile: true }
    });

    if (!account || !account.password ) {
        return { status: 401, data: { message: "Invalid email or password" } };
    }

    const passwordMatch = await bcrypt.compare(password, account.password);

    if (!passwordMatch) {
        return { status: 401, data: { message: "Invalid email or password" } };
    }

    return {
        status: 200,
        data: buildAuthPayload(account)
    };
};

const loginWithSupabaseOAuth = async ({ accessToken, provider }) => {
    if (!accessToken || !provider) {
        return { status: 400, data: { message: "Supabase access token and provider are required" } };
    }

    if (!['google', 'apple'].includes(provider)) {
        return { status: 400, data: { message: "Unsupported OAuth provider" } };
    }

    const supabaseUser = await verifySupabaseAccessToken(accessToken);

    if (!supabaseUser?.email) {
        return { status: 401, data: { message: "Invalid Supabase session" } };
    }

    const providerId = getProviderId(supabaseUser, provider);
    const providerIdField = provider === 'google' ? 'googleId' : 'appleId';
    const metadata = supabaseUser.user_metadata || {};

    const account = await prisma.$transaction(async (tx) => {
        const existingByProvider = await tx.account.findUnique({
            where: { [providerIdField]: providerId },
            include: { profile: true },
        });

        if (existingByProvider) {
            return existingByProvider;
        }

        const existingByEmail = await tx.account.findUnique({
            where: { email: supabaseUser.email },
            include: { profile: true },
        });

        if (existingByEmail) {
            return tx.account.update({
                where: { id: existingByEmail.id },
                data: { [providerIdField]: providerId },
                include: { profile: true },
            });
        }

        const { firstName, lastName } = splitDisplayName(metadata, supabaseUser.email);
        const userName = await createUniqueUserName(
            metadata.preferred_username || metadata.user_name || metadata.name || supabaseUser.email.split('@')[0]
        );

        return tx.account.create({
            data: {
                firstName,
                lastName,
                email: supabaseUser.email,
                [providerIdField]: providerId,
                profile: {
                    create: { userName },
                },
            },
            include: { profile: true },
        });
    });

    return {
        status: 200,
        data: buildAuthPayload(account),
    };
};

const registerWithDefaultAuth = async ({ firstName, lastName, userName, email, password, confirmPassword }) => {
    if (!firstName || !lastName || !userName || !email || !password || !confirmPassword) {
        return { status: 400, data: { message: "All fields are required" } };
    }

    if (password !== confirmPassword) {
        return { status: 400, data: { message: "Passwords do not match" } };
    }

    if (password.length < 8) {
        return { status: 400, data: { message: "Password must be at least 8 characters" } };
    }

    const existingAccount = await prisma.account.findUnique({
        where: { email }
    });

    if (existingAccount) {
        return { status: 409, data: { message: "An account with this email already exists" } };
    }

    const existingProfile = await prisma.profile.findUnique({
        where: { userName }
    });

    if (existingProfile) {
        return { status: 409, data: { message: "This username is already taken" } };
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
        const newAccount = await tx.account.create({
            data: {
                firstName,
                lastName,
                email,
                password: hashedPassword,
            }
        });

        await tx.profile.create({
            data: {
                userName,
                accountId: newAccount.id,
            }
        });
    });

    return { status: 201, data: { message: "Account created successfully" } };
};

const getCurrentUser = async (accountId) => {
    if (!accountId) {
        return { status: 401, data: { message: "Missing account ID" } };
    }

    const existingAccount = await prisma.account.findUnique({
        where: { id: accountId },
        include: { profile: true },
    });

    if (!existingAccount) {
        return { status: 404, data: { message: "Account not found" } };
    }

    if (existingAccount.profile?.id) {
        await recalculateStats(existingAccount.profile.id);
    }

    const account = await prisma.account.findUnique({
        where: { id: accountId },
        include: { profile: true },
    });

    return {
        status: 200,
        data: buildAccountProfilePayload(account),
    };
};

export {
    loginWithDefaultAuth,
    registerWithDefaultAuth,
    loginWithSupabaseOAuth,
    getCurrentUser,
};
