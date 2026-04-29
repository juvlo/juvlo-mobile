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

    const now = new Date();
    const hours = (n) => new Date(now.getTime() + n * 60 * 60 * 1000);

    // Rule: each user may only be in ONE active session (host OR player, never both).
    //
    // With 5 users there are exactly 3 non-overlapping active sessions possible:
    //   Session 1 — Alice hosts, no other players yet (spotsFilled = 1)
    //   Session 2 — Bob hosts, Carmen has joined    (spotsFilled = 2)
    //   Session 3 — David hosts, Elena has joined, session is FULL (spotsFilled = spotsAvailable = 2)

    const sessions = await Promise.all([

        // Alice hosts an open chess session — visible in discovery, has open spots.
        // Tests: prefix search ("chess"), zero-price filter, available spots filter.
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
                participants: {
                    create: { profileId: alice.id, status: 'JOINED', paymentStatus: 'PAID' },
                },
            },
        }),

        // Bob hosts a paid Catan session; Carmen has joined.
        // Tests: price filter ($5), 2-player session, one open spot remaining.
        prisma.gameSession.create({
            data: {
                title: 'Settlers of Catan Championship',
                type: 'Catan',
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

        // David hosts a full poker night; Elena has joined. spotsAvailable = spotsFilled = 2.
        // Tests: availableOnly filter (this session is full and should be hidden), max price ($10).
        prisma.gameSession.create({
            data: {
                title: 'Friday Poker Night',
                type: 'Poker',
                location: '321 River Walk, Austin, TX',
                latitude: 30.2680, longitude: -97.7450,
                visibility: 'PUBLIC',
                price: 10,
                spotsAvailable: 2, spotsFilled: 2,
                startTime: hours(3),
                hostId: david.id,
                participants: {
                    create: [
                        { profileId: david.id, status: 'JOINED', paymentStatus: 'PAID' },
                        { profileId: elena.id, status: 'JOINED', paymentStatus: 'PAID' },
                    ],
                },
            },
        }),

    ]);

    console.log(`Created ${sessions.length} game sessions`);
    console.log('\nActive session layout:');
    console.log('  Session 1 — Alice hosts Chess Night (OPEN, 1/6 spots, free)');
    console.log('  Session 2 — Bob hosts Catan Championship (OPEN, 2/4 spots, $5) — Carmen joined');
    console.log('  Session 3 — David hosts Poker Night (OPEN, 2/2 FULL, $10)   — Elena joined');
    console.log('\nTest credentials (all share the same password):');
    console.log('  password: password123');
    users.forEach(u => console.log(`  ${u.email}  →  @${u.profile.userName}`));
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
