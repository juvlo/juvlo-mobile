# Board Game Nights - Phase 1

> This document defines exactly what gets built in Phase 1. Use this as the primary reference for code generation. Do not build anything listed under Out of Scope.

---

## Phase 1 Goal

Ship a working MVP where a user can sign up, host a game, join a game, play, and have the result logged and confirmed, with active session state handled in real time.

---

## Features in Scope

1. Signup / login with JWT username + password and Supabase Google OAuth
2. Client-side logout by clearing the local secure-store session
3. User can host a game
4. Player can join a game
5. Host starts the game session
6. Players can leave a game session at any time
7. Host logs game results and declares a winner
8. Every non-host player in the session can confirm or dispute the result
9. Real-time session state broadcasts for joins, leaves, kicks, host transfer, session start/close/cancel, winner logged, confirmations, and finalization
10. Entry-fee payment is stubbed as paid; no real charges are made in Phase 1

> Leaderboard is NOT part of Phase 1. Stats are collected and stored, but leaderboard UI is not part of this phase.

> Apple OAuth is optional. It is not required to complete Phase 1.

---

## Out of Scope for Phase 1

Do not build these:
- Chat, in-session or direct
- Friends activity feed
- Venue profiles
- Leaderboard UI pages
- Push notifications
- Full Stripe integration
- Rank display on profile
- Direct user editing of stats

---

## Build Order

Build in this exact order. Each step is independently testable before the next begins.

```
1. Auth
   Account + Profile creation, JWT, Supabase Google OAuth, local logout

2. GameSession
   Host a game, visibility rules, discovery query and filters

3. SessionParticipant + WebSockets
   Join / leave, Socket.io room setup, active session state

4. GameInvite
   Invite flow for INVITE_ONLY sessions, accept / decline

5. Start Game Flow
   Session lock, status -> INPROGRESS, real-time broadcast to room

6. End Game Flow
   GameResult + PlayerGameRecord, confirmation events, dispute handling

7. Stat Updates
   Profile recalculation on result finalized, daily play-streak logic
```

---

## Entities to Create

All eight entities are required for Phase 1.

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

---

## API Endpoints

### Auth

```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/oauth/supabase       -- Supabase OAuth callback exchange
GET    /api/auth/me                   -- refresh authenticated account/profile
```

Logout is handled on the client by clearing the local secure-store session. There is no backend logout endpoint in Phase 1.

### GameSession

```
POST   /api/sessions                  -- host a game
GET    /api/sessions                  -- discover open sessions with filters
GET    /api/sessions/active           -- caller's current active session
GET    /api/sessions/:id              -- get session detail, including participants
PUT    /api/sessions/:id              -- host edits an OPEN session
PATCH  /api/sessions/:id/status       -- update session status (host only)
GET    /api/sessions/invite-link/:token
POST   /api/sessions/invite-link/:token/join
```

### SessionParticipant

```
POST   /api/sessions/:id/join
POST   /api/sessions/:id/leave
PATCH  /api/sessions/:id/participants/:pid/kick
PATCH  /api/sessions/:id/transfer-host
```

Current participants are returned by `GET /api/sessions/:id` and `GET /api/sessions/active`.

### GameResult

```
POST   /api/sessions/:id/result       -- host logs winner
POST   /api/sessions/:id/confirm      -- player confirms or disputes result
```

### GameInvite

```
POST   /api/sessions/:id/invites      -- host sends session invites
GET    /api/invites                   -- get my pending invites
PATCH  /api/invites/:id               -- accept or decline
POST   /api/invites/decline-all       -- decline all pending invites
```

### Profile

```
GET    /api/auth/me                   -- get my account/profile and refresh stats
GET    /api/friendship/profile/:id    -- get a friend's profile and stats
```

### Friends

```
GET    /api/friendship
GET    /api/friendship/search?q=
GET    /api/friendship/request
POST   /api/friendship/request
GET    /api/friendship/:id
PATCH  /api/friendship/:id/request
DELETE /api/friendship/:id
PATCH  /api/friendship/:id/block
```

---

## WebSocket Events

HTTP endpoints perform mutations. Socket.io is used to join session rooms and broadcast state changes to connected clients.

### Rooms

```
session:{sessionId}
user:{profileId}
```

### Server to Client

```
invite-received             { inviteId, sessionId, title, type, host, timestamp }
participant-joined          { sessionId, profileId, timestamp? }
participant-left            { sessionId, leftProfileId, timestamp }
participant-kicked          { sessionId, kickedProfileId }
you-were-kicked             { sessionId }
session-started             { sessionId, startedAt, participants, timestamp }
session-closed              { sessionId, timestamp }
session-cancelled           { sessionId, hostProfileId, timestamp }
session-all-players-left    { sessionId, timestamp }
session-host-changed        { sessionId, newHostId, newHostName, previousHostId, timestamp }
session-winner-logged       { sessionId, winnerId, winnerName, autoConfirmAt, timestamp }
session-result-update       { sessionId, confirmed, disputed, total, timestamp }
session-result-finalized    { sessionId, winnerId, winnerName, statsUpdated, timestamp }
```

### Client to Server

```
join-session-room           sessionId
leave-session-room          sessionId
```

---

## Start Game Flow

```
1. Host taps Start Game
   -> Validate at least 2 participants have status = JOINED
   -> GameSession.status = INPROGRESS
   -> GameSession.startTime = now
   -> Broadcast session-started
   -> Session is locked; no new players can join once INPROGRESS

2. Session is live
   -> Players can still leave during the game
   -> If a player leaves, SessionParticipant.status = LEFT
   -> Leaving before result logging does not create a PlayerGameRecord for that player
   -> Broadcast participant-left
   -> If all non-host players leave, broadcast session-all-players-left to the host
```

---

## End Game Flow

```
1. Host taps End Game
   -> GameSession.status = CLOSED
   -> GameSession.endTime = now if not already set
   -> Broadcast session-closed

2. Host selects winner and submits
   -> GameResult row created with winnerId, confirmedByAll = false, autoConfirmAt
   -> PlayerGameRecord rows created for all JOINED participants
   -> Host record is pre-confirmed
   -> Broadcast session-winner-logged

3. Each non-host player sees confirm / dispute UI

4. Player responds
   -> PlayerGameRecord.confirmed = true, or disputed = true
   -> Broadcast session-result-update

5. Everyone responds, or auto-confirm deadline is reached
   -> Majority confirmed means result stands
   -> GameResult.confirmedByAll = true
   -> Recalculate Profile stats for all participants
   -> Broadcast session-result-finalized

6. Dispute handling
   -> Minority disputes are flagged for manual review
   -> A single dispute does not block stat updates
```

---

## Stat Recalculation

Triggered when a result is finalized, and also refreshed by `GET /api/auth/me`.

```
wins          = finalized PlayerGameRecord count where result = WIN
gamesPlayed   = finalized PlayerGameRecord count for the profile
winRate       = (wins / gamesPlayed) * 100
currentStreak = consecutive calendar days with finalized games, active only if latest played day is today or yesterday
bestStreak    = longest day-after-day play streak ever recorded
```

Write recalculated values back to Profile. PlayerGameRecord remains the source of truth.

---

## Code Generation Rules

- All timestamps stored as UTC
- Password hashing: bcrypt, salt rounds = 12
- JWT expiry: 7 days for access token
- All DB queries must use parameterized statements; no raw string interpolation
- Socket events should include a timestamp when the backend has enough context to stamp one
- SessionParticipant is the source of truth for who is in a session; never derive headcount from GameSession.spotsFilled alone
- PlayerGameRecord is the source of truth for stats; Profile fields are a cache
- Stripe/payment is stubbed as paid in Phase 1; do not implement real charges
- Session must be locked to new joins once status = INPROGRESS; enforce at the API level
- Apple OAuth is optional and not required for Phase 1 completion
