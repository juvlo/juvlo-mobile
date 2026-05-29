# Board Game Nights — Technical Design

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile Frontend | React Native |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Real-time | Socket.io (WebSockets) |
| Auth | JWT + Passport.js (Google OAuth, Apple OAuth) |
| Payments | Stripe (stubbed Phase 1) |
| Cache / Session Store | Redis |

---

## User Types

- **Personal User** — individual player, can host or join games
- **Business / Venue User** — hosts games at a physical venue, has a venue profile

---

## Frontend Pages

### Login / Signup
- Apple OAuth
- Google OAuth
- JWT (username + password)

### Home
- Displays nearby upcoming games as a list
- Map view with pins for each nearby game (includes price tag on pin)
- Filters: search bar, location, price, availability, game type, time (earliest / latest / custom)

### Game Card (displayed per game listing)
- Game type and title
- Entry fee and where it goes (host or venue)
- Available spots / max players
- Host info
- Location / address
- Start time
- Cancellation policy

### Friends
- Friend list with online / offline status and last seen
- Add friend button
- Search friend by username

### Profile
- Stats: Wins, Games Played, Best Streak, Current Streak, Win Rate
- Recent games played (game name, result Win/Loss, date, venue)
- Sign out

### Ranks (deferred)
- Global leaderboard
- Friends leaderboard
- Venue leaderboard
- Game type leaderboard

---

## Database Entities

### Account
One-to-one with Profile. Handles authentication and identity.

```
Account
  id:            INT PRIMARY KEY
  firstName:     VARCHAR NOT NULL
  lastName:      VARCHAR NOT NULL
  email:         VARCHAR UNIQUE NOT NULL
  password:      VARCHAR (hashed, null if OAuth only)
  googleId: VARCHAR nullable UNIQUE 
  appleId:  VARCHAR nullable UNIQUE
  createdAt:     TIMESTAMP
  updatedAt:     TIMESTAMP
```

### Profile
One-to-one with Account. Holds all game stats. Stats are cached here for fast leaderboard queries and recomputed from PlayerGameRecord when a result is finalized.

```
Profile
  id:              INT PRIMARY KEY
  userName:      VARCHAR UNIQUE NOT NULL
  accountId:       INT FK → Account
  rank:            INT (deferred)
  wins:            INT DEFAULT 0
  gamesPlayed:     INT DEFAULT 0
  winRate:         FLOAT DEFAULT 0.0
  bestStreak:      INT DEFAULT 0
  currentStreak:   INT DEFAULT 0
  createdAt:       TIMESTAMP
  updatedAt:       TIMESTAMP
```

### GameSession
The core game event entity. Represents a single game night session.

```
GameSession
  id:              INT PRIMARY KEY
  title:           VARCHAR NOT NULL
  type:            VARCHAR NOT NULL        -- e.g. "Catan", "Poker", "Chess"
  location:        VARCHAR NOT NULL
  latitude:        FLOAT
  longitude:       FLOAT
  status:          ENUM(OPEN, INPROGRESS, CANCELLED, CLOSED)
  visibility:      ENUM(PUBLIC, FRIENDS_ONLY, INVITE_ONLY)
  hostId:          INT FK → Profile
  price:           FLOAT DEFAULT 0
  priceDest:       ENUM(TO_HOST, TO_VENUE) nullable
  spotsAvailable:  INT NOT NULL
  spotsFilled:     INT DEFAULT 0
  inviteLinkToken: VARCHAR UNIQUE nullable
  startTime:       TIMESTAMP NOT NULL
  endTime:         TIMESTAMP
  createdAt:       TIMESTAMP
  updatedAt:       TIMESTAMP
```

### SessionParticipant
One row per user per session. Tracks the full lifecycle of a player in a session. This is the source of truth for who is currently in a game.

```
SessionParticipant
  id:              INT PRIMARY KEY
  gameSessionId:   INT FK → GameSession
  profileId:       INT FK → Profile
  status:          ENUM(INVITED, JOINED, LEFT, KICKED, DNF)
  joinedAt:        TIMESTAMP
  leftAt:          TIMESTAMP nullable
  paymentStatus:   ENUM(PENDING, PAID, REFUNDED)
  inviteId:        INT FK → GameInvite nullable  -- null if joined publicly
  createdAt:       TIMESTAMP
```

**Key queries powered by this table:**
- Is this user in an active session? → find row where profileId = X and status = JOINED and session status = INPROGRESS
- Who is currently in this session? → all rows for gameSessionId where status = JOINED
- Live headcount → COUNT(*) where status = JOINED

### GameResult
One record per session. Created when the host logs the winner. Stats do not update until confirmedByAll is true.

```
GameResult
  id:              INT PRIMARY KEY
  gameSessionId:   INT FK → GameSession UNIQUE
  winnerId:        INT FK → Profile
  comment:         TEXT nullable
  confirmedByAll:  BOOLEAN DEFAULT false
  loggedAt:        TIMESTAMP
  createdAt:       TIMESTAMP
```

### PlayerGameRecord
One row per player per session. Tracks individual result and confirmation status. This is the source of truth for all stat computation.

```
PlayerGameRecord
  id:              INT PRIMARY KEY
  gameSessionId:   INT FK → GameSession
  profileId:       INT FK → Profile
  result:          ENUM(WIN, LOSS, DRAW, DNF)
  confirmed:       BOOLEAN DEFAULT false
  createdAt:       TIMESTAMP
```

**Key queries powered by this table:**
- Profile recent games list → query by profileId, join GameSession for game type, venue, date
- Win / loss count → COUNT grouped by result
- Win rate → wins / total games
- Venue leaderboard → filter by GameSession.location
- Game type leaderboard → filter by GameSession.type
- Streak → order by createdAt, count consecutive WINs

### GameInvite
Used for INVITE_ONLY sessions. Tracks who invited whom and their response.

```
GameInvite
  id:                 INT PRIMARY KEY
  gameSessionId:      INT FK → GameSession
  invitedById:        INT FK → Profile
  invitedProfileId:   INT FK → Profile
  status:             ENUM(PENDING, ACCEPTED, DECLINED)
  createdAt:          TIMESTAMP
  respondedAt:        TIMESTAMP nullable
```

### Friendship
Tracks friend connections between profiles.

```
Friendship
  id:              INT PRIMARY KEY
  requesterId:     INT FK → Profile
  addresseeId:     INT FK → Profile
  status:          ENUM(PENDING, ACCEPTED, BLOCKED)
  createdAt:       TIMESTAMP
  updatedAt:       TIMESTAMP
```

---

## Visibility Rules

| Visibility | Who can see it | Who can join |
|---|---|---|
| PUBLIC | Everyone, shows on map and search | Anyone |
| FRIENDS_ONLY | Host's friends only | Host's friends only |
| INVITE_ONLY | Nobody (hidden from map and search) | Anyone with a valid invite link, or explicitly invited players |

- FRIENDS_ONLY does not require invites — filtered from feed for non-friends, join button checks friendship before allowing
- INVITE_ONLY sessions generate a random `inviteLinkToken`. The shared link is `boardgamenights://invite/{token}` and the token, not the numeric session ID, grants access.
- Link-based invite joins do not require friendship with the host. The token proves the host intentionally shared access outside the app.
- Explicit in-app friend invites still use `GameInvite` rows so invited friends can receive notifications and accept/decline from inside the app.
- Token-based joins still enforce: valid token, session is `OPEN`, spot is available, user is not the host, user is not already in another active session, and user was not kicked from this session.
- Whose friends count for FRIENDS_ONLY: host's friends only (can expand later without schema changes)

### Invite Link Flow

```
1. Host creates or edits a session with visibility = INVITE_ONLY
   -> Backend creates GameSession.inviteLinkToken using a secure random token
   -> Host shares boardgamenights://invite/{token}

2. Recipient opens the link
   -> App routes to /invite/{token}
   -> If unauthenticated, user is sent through login/signup and returned to the invite
   -> App fetches GET /api/sessions/invite-link/:token for preview details

3. Recipient taps Join Game
   -> App calls POST /api/sessions/invite-link/:token/join
   -> Backend validates token, session state, capacity, and active-session constraints
   -> SessionParticipant row is created or restored as JOINED
   -> spotsFilled increments and participant-joined is broadcast
```

---

## Real-Time Architecture (Socket.io)

### Redis
Used as an in-memory store for active socket connections.

```
active_user:{profileId} → { sessionId, socketId, connectedAt }
```

Written when user connects via WebSocket. Removed on disconnect. Enables instant "is this user online and in a session" check without hitting the database.

### WebSocket Room Structure
Each session gets its own room. Users subscribe on join.

```
room: session:{sessionId}
```

### Events

```
// Server → Clients (broadcast to room)
session:player_joined       { profileId, name, avatar, totalPlayers, spotsLeft }
session:player_left         { profileId, name, totalPlayers, spotsLeft }
session:status_changed      { status: OPEN | INPROGRESS | CLOSED | CANCELLED }
session:started             { sessionId, startedAt, participants: [] }
session:end_time_reached    { sessionId }
session:winner_logged       { winnerId, winnerName }
session:result_update       { confirmed: X, rejected: X, total: X }
session:result_finalized    { winnerId, statsUpdated: true }

// Client → Server
session:join                { sessionId, profileId }
session:leave               { sessionId, profileId }
session:confirm_result      { sessionId, profileId, approved: true | false }
```

### Disconnect Grace Period
When a user's socket drops unexpectedly (not an intentional leave):
1. Socket disconnects → start 45 second grace period timer in Redis
2. If user reconnects within window → rejoin room silently, no event broadcast
3. If timer expires → fire session:player_left, update SessionParticipant.status = LEFT, free the spot

---

## Start Game Flow

```
1. Host taps "Start Game"
   → Validate at least 2 participants have status = JOINED
   → GameSession.status = INPROGRESS
   → GameSession.startTime = now
   → Broadcast session:status_changed { status: INPROGRESS } to room
   → Broadcast session:started { sessionId, startedAt, participants: [...] } to room
   → All players in app see "Game In Progress" state
   → Session is locked — no new players can join once INPROGRESS

2. Session is live
   → Players can still leave during the game
   → If a player leaves → SessionParticipant.status = LEFT, result = DNF
   → Broadcast session:player_left to room

3. End time is reached (based on GameSession.endTime)
   → Server fires session:end_time_reached to room
   → Host receives prompt: "End Game" or "Continue"
   → If Continue → no status change, timer resets, host prompted again later
   → If End Game → triggers End Game Flow
```

---

## End Game Flow

```
1. Host taps "End Game"
   → GameSession.status = CLOSED
   → GameSession.endTime = now (if not already set)
   → Broadcast session:status_changed { status: CLOSED } to room

2. Host selects winner and submits
   → GameResult row created: { winnerId, confirmedByAll: false }
   → PlayerGameRecord rows created for all participants: { result: WIN | LOSS, confirmed: false }
   → Broadcast session:winner_logged { winnerId, winnerName } to room

3. Each player receives confirm / dispute UI in app

4. Player responds
   → PlayerGameRecord.confirmed = true (or dispute flagged)
   → Broadcast session:result_update { confirmed: X, rejected: X, total: X }

5. All players confirmed
   → GameResult.confirmedByAll = true
   → Profile stats recalculated for all participants:
       wins++, gamesPlayed++, winRate recalculated, streak updated
   → Broadcast session:result_finalized { winnerId, statsUpdated: true }

6. Dispute handling — majority rules
   → If majority confirm → result stands, minority dispute flagged for manual review
   → Do not block stat update on a single dispute
```

---

## Profile Stat Calculation

Stats are cached on Profile for fast queries. Always recompute from PlayerGameRecord on result finalized.

```
wins          = COUNT(*) WHERE profileId = X AND result = WIN
gamesPlayed   = COUNT(*) WHERE profileId = X
winRate       = wins / gamesPlayed
currentStreak = COUNT consecutive WINs ordered by createdAt DESC until first non-WIN
bestStreak    = MAX streak ever recorded
```

---

## API Structure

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
GET    /api/sessions/invite-link/:token -- preview an invite-only shared link
POST   /api/sessions/invite-link/:token/join -- join invite-only session by shared link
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
