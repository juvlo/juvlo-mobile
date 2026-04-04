import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const JWT_SECRET = process.env.JWT_SECRET;

const loginWithDefaultAuth = async ({ email, password }) => {
    if (!email || !password) {
        return { status: 400, data: { message: "Email and password are required" } };
    }

    const account = await prisma.account.findUnique({
        where: { email },
        include: { profile: true }
    });

    if (!account) {
        return { status: 401, data: { message: "Invalid email or password" } };
    }

    if (!account.password) {
        return { status: 401, data: { message: "This account uses OAuth. Please sign in with Google or Apple." } };
    }

    const passwordMatch = await bcrypt.compare(password, account.password);

    if (!passwordMatch) {
        return { status: 401, data: { message: "Invalid email or password" } };
    }

    const token = jwt.sign(
        { accountId: account.id, profileId: account.profile?.id, email: account.email },
        JWT_SECRET,
        { expiresIn: '7d' }
    );

    return {
        status: 200,
        data: {
            message: "Login successful",
            token,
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
            } : null
        }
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

export {
    loginWithDefaultAuth,
    registerWithDefaultAuth,
};