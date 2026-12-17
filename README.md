# Board Game Nights

A mobile app that helps board game players find and join real-life game nights happening near them and track their wins on a live leaderboard.

---

## Demo Video

click this link for a demo [`(https://drive.google.com/file/d/19jCK3uLvmVVGknqe_3QJryQf6wf0Jqtv/view)`](https://drive.google.com/file/d/19jCK3uLvmVVGknqe_3QJryQf6wf0Jqtv/view)

## The Problem

Board game players have no easy way to find games near them. Venues host game nights but struggle to fill seats. There's no way to track wins, build a reputation, or find local competition.

## The Solution

Open the app, see upcoming games nearby, reserve a spot, and show up. After the game, the host logs the winner and your stats update automatically. The more you play and win, the higher your rank.

Hosts post a game in under a minute, set a max player count, and optionally charge an entry fee. It fills their table, reduces no-shows, and builds a regular community.

---

## Documentation

- For a detailed non-technical product overview see [`docs/OVERVIEW.md`](docs/OVERVIEW.md)
- For a detailed technical design including full entity definitions, visibility rules, and game flows see [`docs/TECHNICAL_DESIGN.md`](docs/TECHNICAL_DESIGN.md)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Real-time | Socket.io (WebSockets) |
| Auth | JWT + Passport.js, Google OAuth, Apple OAuth |
| Payments | Stripe |
| Cache / Session Store | Redis |

---

## Data Model

The core entities and their relationships:

```
Account          ──(1:1)──  Profile
Profile          ──(1:N)──  GameSession (as host)
GameSession      ──(1:N)──  SessionParticipant
SessionParticipant ─(N:1)── Profile
GameSession      ──(1:1)──  GameResult
GameResult       ──(1:N)──  PlayerGameRecord
GameSession      ──(1:N)──  GameInvite
Profile          ──(N:N)──  Profile (via Friendship)
```

**SessionParticipant** is the source of truth for who is in a session and their live status (`INVITED`, `JOINED`, `LEFT`, `KICKED`, `DNF`).

**PlayerGameRecord** is the source of truth for all stat computation. One row per player per session with result (`WIN`, `LOSS`, `DRAW`, `DNF`) and confirmation status. Profile stats are a cached aggregate recomputed on every confirmed result.

**GameSession** visibility is enforced at the API level — `PUBLIC`, `FRIENDS_ONLY`, or `INVITE_ONLY`. Sessions lock to new joins once status transitions to `INPROGRESS`.

Invite-only sessions are hidden from discovery but can be joined by anyone with the session's share link. The link uses a random `inviteLinkToken`, not the numeric session ID, so friendship is not required for external link invites and guessing links is not practical.

---

## Real-Time Architecture

Each game session gets its own Socket.io room (`session:{sessionId}`). All session state — joins, leaves, game start, result logging, and confirmations — flows through WebSocket events. HTTP is used only for initial data fetching and mutations.

```
// Server → Clients
session:player_joined       { profileId, name, avatar, totalPlayers, spotsLeft, timestamp }
session:player_left         { profileId, name, totalPlayers, spotsLeft, timestamp }
session:status_changed      { status, timestamp }
session:started             { sessionId, startedAt, participants, timestamp }
session:end_time_reached    { sessionId, timestamp }
session:winner_logged       { winnerId, winnerName, timestamp }
session:result_update       { confirmed, rejected, total, timestamp }
session:result_finalized    { winnerId, statsUpdated, timestamp }

// Client → Server
session:join                { sessionId, profileId }
session:leave               { sessionId, profileId }
session:confirm_result      { sessionId, profileId, approved }
```

Redis stores active socket connections (`active_user:{profileId}`) for instant presence checks without hitting the database. Unintentional disconnects trigger a 45-second grace period before a `player_left` event is broadcast and the spot is freed.

---

## Key Flows

**Start Game** — host validates minimum 2 joined players, session locks, status → `INPROGRESS`, participants broadcast to room.

**End Game** — host declares winner, `GameResult` created, `PlayerGameRecord` rows written for all participants. Every player confirms or disputes. On majority confirm, `Profile` stats recompute: wins, games played, win rate, current streak, best streak. Disputes are flagged for manual review and do not block the result.

---

## API Structure

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/google
POST   /api/auth/apple

POST   /api/sessions                    host a game
GET    /api/sessions                    nearby games (lat, lng, filters)
GET    /api/sessions/:id
PATCH  /api/sessions/:id/status

POST   /api/sessions/:id/join
GET    /api/sessions/invite-link/:token
POST   /api/sessions/invite-link/:token/join
POST   /api/sessions/:id/leave
GET    /api/sessions/:id/participants

POST   /api/sessions/:id/result         host logs winner
POST   /api/sessions/:id/confirm        player confirms or disputes

POST   /api/invites
PATCH  /api/invites/:id
GET    /api/invites

GET    /api/profile/:id
GET    /api/profile/:id/games

POST   /api/friends/request
PATCH  /api/friends/:id
GET    /api/friends
GET    /api/friends/search
```

---

## Documentation

- For a detailed non-technical product overview see [`docs/OVERVIEW.md`](docs/OVERVIEW.md)
- For a detailed technical design including full entity definitions, visibility rules, and game flows see [`docs/TECHNICAL_DESIGN.md`](docs/TECHNICAL_DESIGN.md)

---

## Status

Currently in active development — Phase 1 (MVP) in progress.
