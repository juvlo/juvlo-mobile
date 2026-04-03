import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const JWT_SECRET = process.env.JWT_SECRET;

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

const loginWithDefaultAuth = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const account = await prisma.account.findUnique({
            where: { email },
            include: { profile: true }
        });

        if (!account) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (!account.password) {
            return res.status(401).json({ message: "This account uses OAuth. Please sign in with Google or Apple." });
        }

        const passwordMatch = await bcrypt.compare(password, account.password);

        if (!passwordMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign(
            { accountId: account.id, email: account.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(200).json({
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
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

const registerWithDefaultAuth = async (req, res) => {
    try {
        const { firstName, lastName, userName, email, password, confirmPassword } = req.body;
        console.log("register")

        if (!firstName || !lastName || !userName || !email || !password || !confirmPassword) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ message: "Passwords do not match" });
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const existingAccount = await prisma.account.findUnique({
            where: { email }
        });

        if (existingAccount) {
            return res.status(409).json({ message: "An account with this email already exists" });
        }

        const existingProfile = await prisma.profile.findUnique({
            where: { userName }
        });

        if (existingProfile) {
            return res.status(409).json({ message: "This username is already taken" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const account = await prisma.$transaction(async (tx) => {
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

            return newAccount;
        });

        console.log("account and profile created")

        res.status(201).json({
            message: "Account created successfully",
            account: {
                id: account.id,
                firstName: account.firstName,
                lastName: account.lastName,
                email: account.email,
                createdAt: account.createdAt,
            }
        });
    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export {
    loginWithApple,
    loginWithGoogle,
    registerWithGoogle,
    registerWithApple,
    loginWithDefaultAuth,
    registerWithDefaultAuth
}