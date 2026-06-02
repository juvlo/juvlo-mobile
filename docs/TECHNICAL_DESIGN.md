# Board Game Nights - Technical Design

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile Frontend | React Native + Expo |
| Backend | Node.js + Express |
| Database | PostgreSQL + Prisma |
| Real-time | Socket.io |
| Auth | JWT username/password + Supabase Google OAuth |
| Payments | Stubbed as paid in Phase 1 |
| Local Cache | Expo SecureStore |

---

## Core Entities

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

`SessionParticipant` is the source of truth for who is currently in a session.

`PlayerGameRecord` is the source of truth for finalized player results. `Profile` stores cached aggregate stats.

---

## Auth

Phase 1 supports:

- Email/password signup and login
- Supabase Google OAuth via `POST /api/auth/oauth/supabase`
- Apple OAuth is optional and not required for Phase 1
- JWT access token, expiring after 7 days
- Local logout by clearing Expo SecureStore
- Profile refresh through `GET /api/auth/me`

There is no backend logout endpoint in Phase 1.

---

## Game Visibility

| Visibility | Who can see it | Who can join |
|---|---|---|
| PUBLIC | Everyone in discovery | Anyone |
| FRIENDS_ONLY | Host's accepted friends | Host's accepted friends |
| INVITE_ONLY | Hidden from discovery | Users with an invite link or explicit invite |

Invite-only sessions use `inviteLinkToken`, not the numeric session ID. Token-based joins still enforce open session state, capacity, active-session constraints, and kicked-player restrictions.

---

## Real-Time Architecture

HTTP endpoints perform mutations. Socket.io is used for room membership and state broadcasts.

### Rooms

```
session:{sessionId}
user:{profileId}
```

### Client to Server

```
join-session-room           sessionId
leave-session-room          sessionId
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

---

## Start Game Flow

```
1. Host starts game
   -> Backend validates at least 2 JOINED participants
   -> GameSession.status = INPROGRESS
   -> GameSession.startTime = now
   -> Broadcast session-started
   -> New joins are blocked

2. Player leaves during game
   -> SessionParticipant.status = LEFT
   -> spotsFilled decrements
   -> Leaving before result logging does not create a PlayerGameRecord for that player
   -> Broadcast participant-left
   -> If host is the only player left, broadcast session-all-players-left to the host
```

---

## End Game Flow

```
1. Host closes game
   -> GameSession.status = CLOSED
   -> GameSession.endTime = now if not already set
   -> Broadcast session-closed

2. Host logs winner
   -> GameResult created with autoConfirmAt
   -> PlayerGameRecord rows created for all JOINED participants
   -> Host record is pre-confirmed
   -> Broadcast session-winner-logged

3. Non-host players confirm or dispute
   -> PlayerGameRecord.confirmed = true or disputed = true
   -> Broadcast session-result-update

4. Result finalizes
   -> Majority confirmation finalizes immediately when everyone responds
   -> Pending votes auto-confirm at autoConfirmAt
   -> GameResult.confirmedByAll = true
   -> Profile stats recompute for participants
   -> Broadcast session-result-finalized
```

---

## Profile Stat Calculation

Stats are cached on `Profile` and recomputed from finalized `PlayerGameRecord` rows.

```
wins          = finalized records where result = WIN
gamesPlayed   = finalized records for the profile
winRate       = (wins / gamesPlayed) * 100
currentStreak = consecutive calendar days with finalized games, active only if latest played day is today or yesterday
bestStreak    = longest day-after-day play streak ever recorded
```

`GET /api/auth/me` recalculates stats before returning the current profile so an expired current streak is cleared when the profile refreshes.

---

## API Structure

### Auth

```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/oauth/supabase
GET    /api/auth/me
```

### Sessions

```
POST   /api/sessions
GET    /api/sessions
GET    /api/sessions/active
GET    /api/sessions/:id
PUT    /api/sessions/:id
PATCH  /api/sessions/:id/status
GET    /api/sessions/invite-link/:token
POST   /api/sessions/invite-link/:token/join
POST   /api/sessions/:id/join
POST   /api/sessions/:id/leave
PATCH  /api/sessions/:id/participants/:pid/kick
PATCH  /api/sessions/:id/transfer-host
POST   /api/sessions/:id/result
POST   /api/sessions/:id/confirm
POST   /api/sessions/:id/invites
```

### Invites

```
GET    /api/invites
PATCH  /api/invites/:id
POST   /api/invites/decline-all
```

### Friendship

```
GET    /api/friendship
GET    /api/friendship/search?q=
GET    /api/friendship/request
POST   /api/friendship/request
GET    /api/friendship/profile/:profileId
GET    /api/friendship/:id
PATCH  /api/friendship/:id/request
DELETE /api/friendship/:id
PATCH  /api/friendship/:id/block
```

---

## Phase 1 Boundaries

- Leaderboard UI is not Phase 1.
- Real payments are not Phase 1; payment status is stubbed as paid.
- User-editable account/profile settings are tracked separately from the core Phase 1 game loop.
- Profile stats cannot be directly edited by users.
