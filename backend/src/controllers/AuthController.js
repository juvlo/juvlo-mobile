import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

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

const loginWithDefaultAuth = (req, res) => {
    res.json({ message: "login with username" })
}

const registerWithDefaultAuth = async (req, res) => {
    try {
        const { firstName, lastName, email, password, confirmPassword } = req.body;

        if (!firstName || !lastName || !email || !password || !confirmPassword) {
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

        const hashedPassword = await bcrypt.hash(password, 10);

        const account = await prisma.account.create({
            data: {
                firstName,
                lastName,
                email,
                password: hashedPassword,
            }
        });

        console.log("account created")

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
        // console.log("account created")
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