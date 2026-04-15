import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const SALT_ROUNDS = 12;
const PASSWORD = await bcrypt.hash('password123', SALT_ROUNDS);

async function main() {
    // --- Accounts + Profiles ---
    const users = await Promise.all([
        prisma.account.create({
            data: {
                firstName: 'Alice', lastName: 'Chen',
                email: 'alice@test.com', password: PASSWORD,
                profile: { create: { userName: 'alice_chen' } },
            },
            include: { profile: true },
        }),
        prisma.account.create({
            data: {
                firstName: 'Bob', lastName: 'Malik',
                email: 'bob@test.com', password: PASSWORD,
                profile: { create: { userName: 'bob_malik' } },
            },
            include: { profile: true },
        }),
        prisma.account.create({
            data: {
                firstName: 'Carmen', lastName: 'Osei',
                email: 'carmen@test.com', password: PASSWORD,
                profile: { create: { userName: 'carmen_osei' } },
            },
            include: { profile: true },
        }),
        prisma.account.create({
            data: {
                firstName: 'David', lastName: 'Park',
                email: 'david@test.com', password: PASSWORD,
                profile: { create: { userName: 'david_park' } },
            },
            include: { profile: true },
        }),
        prisma.account.create({
            data: {
                firstName: 'Elena', lastName: 'Russo',
                email: 'elena@test.com', password: PASSWORD,
                profile: { create: { userName: 'elena_russo' } },
            },
            include: { profile: true },
        }),
    ]);

    const [alice, bob, carmen, david, elena] = users.map(u => u.profile);

    console.log('Created 5 users');

    // --- Game Sessions ---
    const now = new Date();
    const hours = (n) => new Date(now.getTime() + n * 60 * 60 * 1000);

    const sessions = await Promise.all([
        // Alice hosts an open chess session
        prisma.gameSession.create({
            data: {
                title: 'Chess Night at The Bean',
                type: 'Chess',
                location: '123 Main St, Austin, TX',
                latitude: 30.2672, longitude: -97.7431,
                visibility: 'PUBLIC',
                price: 0,
                spotsAvailable: 6, spotsFilled: 1,
                startTime: hours(2),
                hostId: alice.id,
                participants: { create: { profileId: alice.id, status: 'JOINED', paymentStatus: 'PAID' } },
            },
        }),

        // Bob hosts a paid Catan session, Carmen has joined
        prisma.gameSession.create({
            data: {
                title: 'Settlers of Catan Championship',
                type: 'Strategy',
                location: '456 Elm Ave, Austin, TX',
                latitude: 30.2750, longitude: -97.7400,
                visibility: 'PUBLIC',
                price: 5,
                spotsAvailable: 4, spotsFilled: 2,
                startTime: hours(4),
                hostId: bob.id,
                participants: {
                    create: [
                        { profileId: bob.id,    status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: carmen.id, status: 'JOINED', paymentStatus: 'PAID' },
                    ],
                },
            },
        }),

        // Carmen hosts a Dungeons & Dragons session
        prisma.gameSession.create({
            data: {
                title: 'D&D Campaign — The Lost Mines',
                type: 'RPG',
                location: '789 Oak Blvd, Austin, TX',
                latitude: 30.2600, longitude: -97.7500,
                visibility: 'PUBLIC',
                price: 0,
                spotsAvailable: 5, spotsFilled: 3,
                startTime: hours(6),
                hostId: carmen.id,
                participants: {
                    create: [
                        { profileId: carmen.id, status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: david.id,  status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: elena.id,  status: 'JOINED', paymentStatus: 'PAID' },
                    ],
                },
            },
        }),

        // David hosts a poker night — full board, good for testing availableOnly filter
        prisma.gameSession.create({
            data: {
                title: 'Friday Poker Night',
                type: 'Poker',
                location: '321 River Walk, Austin, TX',
                latitude: 30.2680, longitude: -97.7450,
                visibility: 'PUBLIC',
                price: 10,
                spotsAvailable: 6, spotsFilled: 6,
                startTime: hours(3),
                hostId: david.id,
                participants: {
                    create: [
                        { profileId: david.id,  status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: alice.id,  status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: bob.id,    status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: carmen.id, status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: elena.id,  status: 'JOINED', paymentStatus: 'PAID' },
                    ],
                },
            },
        }),

        // Elena hosts a board game cafe session — good for prefix search testing ("board")
        prisma.gameSession.create({
            data: {
                title: 'Board Game Bonanza',
                type: 'Board Game',
                location: '555 Congress Ave, Austin, TX',
                latitude: 30.2700, longitude: -97.7420,
                visibility: 'PUBLIC',
                price: 3,
                spotsAvailable: 8, spotsFilled: 1,
                startTime: hours(8),
                hostId: elena.id,
                participants: { create: { profileId: elena.id, status: 'JOINED', paymentStatus: 'PAID' } },
            },
        }),
    ]);

    console.log(`Created ${sessions.length} game sessions`);
    console.log('\nTest credentials (all share the same password):');
    console.log('  password: password123');
    users.forEach(u => console.log(`  ${u.email}  →  @${u.profile.userName}`));
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
