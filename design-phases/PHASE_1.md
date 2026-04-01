# Board Game Nights — Phase 1

> This document defines exactly what gets built in Phase 1. Use this as the primary reference for code generation. Do not build anything listed under Out of Scope.

---

## Phase 1 Goal

Ship a working MVP where a user can sign up, host a game, join a game, play, and have the result logged and confirmed — with all session state handled in real time.

---

## Features in Scope

1. Signup / Login (Google OAuth, Apple OAuth, JWT username + password)
2. User can host a game
3. Player can join a game
4. Host starts the game session
5. Players can leave a game session at any time
6. Host is notified when the session end time is reached — options: End Game or Continue
7. Host logs game results and declares a winner
8. Every player in the session must confirm or dispute the result
9. Real-time session state — player joins, player leaves, session status changes, game started, winner logged, confirmations
10. Stripe payment processing for entry fees (stubbed — returns mock success, no real charges)

> **Leaderboard is NOT part of Phase 1.** Stats are collected and stored but no leaderboard UI is built yet.

---

## Out of Scope for Phase 1

Do not build these:
- Chat (in-session or direct)
- Friends activity feed
- Venue profiles
- Leaderboard UI pages
- Push notifications (use WebSocket events only)
- Full Stripe integration (stub payment only)
- Rank display on profile

---

## Build Order

Build in this exact order. Each step is independently testable before the next begins.

```
1. Auth
   Account + Profile creation, JWT, Google OAuth, Apple OAuth

2. GameSession
   Host a game, visibility rules, nearby query by lat/lng

3. SessionParticipant + WebSockets
   Join / leave, Socket.io room setup, Redis active user store

4. GameInvite
   Invite flow for INVITE_ONLY sessions, accept / decline

5. Start Game Flow
   Session lock, status → INPROGRESS, real-time broadcast to room

6. End Game Flow
   GameResult + PlayerGameRecord, confirmation WebSocket events, dispute handling

7. Stat Updates
   Profile recalculation on result finalized, streak logic
```

---

## Entities to Create (Phase 1)

All seven entities are required for Phase 1.

```
Account
Profile
GameSession
SessionParticipant
GameResult
PlayerGameRecord
GameInvite
Friendship
```

See TECHNICAL_DESIGN.md for full field definitions and relationships.

---

## API Endpoints to Build (Phase 1)

### Auth
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/google
POST   /api/auth/apple
POST   /api/auth/logout
```

### GameSession
```
POST   /api/sessions                  -- host a game
GET    /api/sessions                  -- get nearby games (lat, lng, filters)
GET    /api/sessions/:id              -- get session detail
PATCH  /api/sessions/:id/status       -- update session status (host only)
```

### SessionParticipant
```
POST   /api/sessions/:id/join         -- join a session
POST   /api/sessions/:id/leave        -- leave a session
GET    /api/sessions/:id/participants -- get current participants
```

### GameResult
```
POST   /api/sessions/:id/result       -- host logs winner
POST   /api/sessions/:id/confirm      -- player confirms or disputes result
```

### GameInvite
```
POST   /api/invites                   -- send invite
PATCH  /api/invites/:id               -- accept or decline
GET    /api/invites                   -- get my pending invites
```

### Profile
```
GET    /api/profile/:id               -- get profile and stats
GET    /api/profile/:id/games         -- get recent game history
```

### Friends
```
POST   /api/friends/request           -- send friend request
PATCH  /api/friends/:id               -- accept or decline
GET    /api/friends                   -- get friend list with online status
GET    /api/friends/search?q=         -- search by username
```

---

## WebSocket Events (Phase 1)

### Room
```
room: session:{sessionId}
```

### Events
```
// Server → Clients
session:player_joined       { profileId, name, avatar, totalPlayers, spotsLeft, timestamp }
session:player_left         { profileId, name, totalPlayers, spotsLeft, timestamp }
session:status_changed      { status: OPEN | INPROGRESS | CLOSED | CANCELLED, timestamp }
session:started             { sessionId, startedAt, participants: [], timestamp }
session:end_time_reached    { sessionId, timestamp }
session:winner_logged       { winnerId, winnerName, timestamp }
session:result_update       { confirmed: X, rejected: X, total: X, timestamp }
session:result_finalized    { winnerId, statsUpdated: true, timestamp }

// Client → Server
session:join                { sessionId, profileId }
session:leave               { sessionId, profileId }
session:confirm_result      { sessionId, profileId, approved: true | false }
```

---

## Start Game Flow

```
1. Host taps "Start Game"
   → Validate at least 2 participants have status = JOINED
   → GameSession.status = INPROGRESS
   → GameSession.startTime = now
   → Broadcast session:status_changed { status: INPROGRESS }
   → Broadcast session:started { sessionId, startedAt, participants: [...] }
   → Session is locked — no new players can join once INPROGRESS

2. Session is live
   → Players can still leave during the game
   → If a player leaves → SessionParticipant.status = LEFT, PlayerGameRecord.result = DNF
   → Broadcast session:player_left

3. End time reached (server-side check on GameSession.endTime)
   → Broadcast session:end_time_reached to room
   → Host receives prompt: "End Game" or "Continue"
   → If Continue → no status change, check again later
   → If End Game → triggers End Game Flow
```

---

## End Game Flow

```
1. Host taps "End Game"
   → GameSession.status = CLOSED
   → GameSession.endTime = now (if not already set)
   → Broadcast session:status_changed { status: CLOSED }

2. Host selects winner and submits
   → GameResult row created: { winnerId, confirmedByAll: false }
   → PlayerGameRecord rows created for all JOINED participants: { result: WIN | LOSS, confirmed: false }
   → Broadcast session:winner_logged { winnerId, winnerName }

3. Each player sees confirm / dispute UI

4. Player responds
   → PlayerGameRecord.confirmed = true (or dispute flagged)
   → Broadcast session:result_update { confirmed: X, rejected: X, total: X }

5. All players confirmed (or majority confirmed)
   → GameResult.confirmedByAll = true
   → Recalculate Profile stats for all participants
   → Broadcast session:result_finalized { winnerId, statsUpdated: true }

6. Dispute handling — majority rules
   → Majority confirm → result stands
   → Minority disputes flagged for manual review
   → Do not block stat update on a single dispute
```

---

## Stat Recalculation (triggered on result finalized)

```
wins          = COUNT(*) WHERE profileId = X AND result = WIN
gamesPlayed   = COUNT(*) WHERE profileId = X
winRate       = wins / gamesPlayed
currentStreak = COUNT consecutive WINs ordered by createdAt DESC until first non-WIN
bestStreak    = MAX streak ever recorded
```

Write recalculated values back to Profile. PlayerGameRecord is always the source of truth.

---

## Code Generation Rules

- All timestamps stored as UTC
- Password hashing: bcrypt, salt rounds = 12
- JWT expiry: 7 days for access token
- All DB queries must use parameterized statements — no raw string interpolation
- All WebSocket events must include a timestamp field
- SessionParticipant is the source of truth for who is in a session — never derive headcount from GameSession.spotsFilled alone
- PlayerGameRecord is the source of truth for stats — Profile fields are a cache
- Database migrations use sequential numbered files: 001_create_accounts.sql, 002_create_profiles.sql, etc.
- Stripe is a stub function that returns a mock success response — do not implement real charges
- Session must be locked to new joins once status = INPROGRESS — enforce at the API level
