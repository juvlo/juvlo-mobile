# Board Game Nights

A mobile app that helps board game players find and join real-life game nights happening near them and track their game stats.

---

## Documentation

- Product overview: [`docs/OVERVIEW.md`](docs/OVERVIEW.md)
- Technical design: [`docs/TECHNICAL_DESIGN.md`](docs/TECHNICAL_DESIGN.md)
- Phase 1 scope: [`design-phases/PHASE_1.md`](design-phases/PHASE_1.md)
- Deferred deployment/production items: [`docs/DEPLOYMENT_GAPS.md`](docs/DEPLOYMENT_GAPS.md)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native + Expo |
| Backend | Node.js + Express |
| Database | PostgreSQL + Prisma |
| Real-time | Socket.io |
| Auth | JWT username/password + Supabase Google OAuth |
| Payments | Stubbed as paid in Phase 1 |
| Local cache | Expo SecureStore |

---

## Data Model

Core entities:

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

`SessionParticipant` is the source of truth for who is in a session and their live status.

`PlayerGameRecord` is the source of truth for stat computation. Profile stats are cached aggregates recomputed from finalized game results.

`GameSession` visibility is enforced at the API level: `PUBLIC`, `FRIENDS_ONLY`, or `INVITE_ONLY`. Sessions lock to new joins once status transitions to `INPROGRESS`.

---

## Real-Time Architecture

HTTP endpoints perform mutations. Socket.io is used for room membership and state broadcasts.

Rooms:

```
session:{sessionId}
user:{profileId}
```

Server to client:

```
invite-received
participant-joined
participant-left
participant-kicked
you-were-kicked
session-started
session-closed
session-cancelled
session-all-players-left
session-host-changed
session-winner-logged
session-result-update
session-result-finalized
```

Client to server:

```
join-session-room
leave-session-room
```

---

## Key Flows

**Start Game** - host validates at least 2 joined players, session locks, status becomes `INPROGRESS`, and `session-started` is broadcast.

**End Game** - host closes the game, logs a winner, players confirm or dispute, and majority confirmation finalizes the result.

**Stats** - finalized results recompute wins, games played, win-rate percentage, current daily play streak, and best daily play streak.

**Profile Refresh** - the app stores auth/profile data in SecureStore with a local TTL. Opening the profile screen or pressing refresh fetches `GET /api/auth/me` and updates the cache.

---

## Current API

```text
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/oauth/supabase
GET    /api/auth/me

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
GET    /api/invites
PATCH  /api/invites/:id
POST   /api/invites/decline-all

GET    /api/friendship
GET    /api/friendship/search
GET    /api/friendship/request
POST   /api/friendship/request
GET    /api/friendship/profile/:profileId
GET    /api/friendship/:id
PATCH  /api/friendship/:id/request
DELETE /api/friendship/:id
PATCH  /api/friendship/:id/block
```

---

## Status

Phase 1 MVP is in progress. The core game loop is implemented; remaining Phase 1 work is tracked in `design-phases/PHASE_1.md` and the current codebase review.
