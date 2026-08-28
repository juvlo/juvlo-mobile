# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Board Game Nights — a mobile app for discovering and hosting local board game sessions. Monorepo with a React Native (Expo) frontend and a Node.js/Express backend.

## Commands

### Backend (`/backend`)
```bash
npm start          # Start Express server on port 5000
npx prisma migrate dev   # Run pending migrations
npx prisma studio        # Open Prisma DB GUI
npx prisma generate      # Regenerate Prisma client after schema changes
```

### Frontend (`/frontend-expo`)
```bash
npm start          # Start Expo dev server
npm run android    # Run on Android emulator/device
npm run ios        # Run on iOS simulator/device
npm run web        # Run web version
npm run dev        # Tunnel mode (for remote devices)
```

No test runner or linter is configured yet.

## Architecture

### Stack
- **Frontend:** React Native with Expo SDK 54, Expo Router (file-based routing), TypeScript, React 19
- **Backend:** Node.js (ES modules), Express 5, Prisma 7 (ORM), PostgreSQL, JWT + bcrypt, Socket.io
- **Deferred:** Redis active user tracking, real payment processing

### Backend Structure (`/backend`)
- `server.js` — Entry point; registers Express middleware, mounts routes
- `src/routes/` — Route definitions; session routes protected by `jwtAuthFilter`
- `src/controllers/` — HTTP request/response handling only
- `src/services/` — All business logic; return `{ status, data }` objects
- `src/middleware/jwtAuthFilter.js` — Validates `Authorization: Bearer <token>` header; populates `req.user`
- `prisma/schema.prisma` — Single source of truth for database schema

**Current API routes:**
```
POST /api/auth/signup|login|login/google|login/apple|register/google|register/apple
POST   /api/sessions              (auth required)
GET    /api/sessions              (public, supports query filters)
GET    /api/sessions/active       (auth required)
GET    /api/sessions/:id
PATCH  /api/sessions/:id/status   (auth required)
```

### Frontend Structure (`/frontend-expo`)
- `app/` — Expo Router pages; `_layout.tsx` wraps everything in `AuthProvider`
- `app/(tabs)/` — Tab navigator screens (home, host, friends, profile, ranks)
- `app/index.tsx` — Entry; redirects to tabs if authenticated, else auth screen
- `src/screens/` — Full-screen components with business logic
- `src/components/` — Reusable UI components, organized by screen
- `src/context/AuthContext.tsx` — Global auth state (token, account, profile); persisted via Expo SecureStore
- `src/theme/` — Design tokens: colors (warm beige + forest green palette), fonts, spacing

### Database Schema (Prisma)
Key entities and relationships:
- `Account` ↔ `Profile` (1:1) — Account holds auth credentials; Profile holds game stats and display info
- `Profile` → `GameSession` (1:N as host)
- `GameSession` → `SessionParticipant` (1:N) — source of truth for who's in a session
- `GameSession` → `GameResult` (1:1) → `PlayerGameRecord` (1:N)
- `Friendship` (N:N between Profiles)

Session status state machine: `OPEN → INPROGRESS → CLOSED` or any state `→ CANCELLED`. Only the host can update status.

### Authentication Flow
1. Mobile stores JWT (7-day expiry) and session data in Expo SecureStore
2. `AuthContext` restores session on app startup
3. Backend `jwtAuthFilter` validates Bearer token; JWT payload contains `{ accountId, profileId, email }`
4. Signup creates `Account` + `Profile` in a single Prisma transaction with bcrypt (12 salt rounds)

### Key Patterns
- Services return `{ status: number, data: object }` — controllers just pass these through as HTTP responses
- Session participant state uses `ParticipantStatus` enum: `INVITED | JOINED | LEFT | KICKED | DNF`
- `HomeScreen` currently uses mock data (`MOCK_GAMES`) — real API integration is pending

## Environment Variables

**Backend** (`/backend/.env`):
- `PORT` — Server port (default 5000)
- `JWT_SECRET` — Secret for signing tokens
- `DATABASE_URL` — PostgreSQL connection string

**Frontend** (`/frontend-expo/.env`):
- `EXPO_PUBLIC_API_URL` — Backend base URL (ngrok tunnel for local dev)

## Current Development Phase

Phase 1 MVP. Implemented: JWT auth, Supabase Google OAuth, local logout, game session CRUD, participant tracking, join/leave, invites, friends, WebSocket broadcasts, result logging/confirmation, profile stat recalculation, and core frontend screens. Leaderboard UI, real payments, push notifications, venue profiles, and production infrastructure are out of Phase 1 or tracked separately as deployment gaps.

See `/design-phases/PHASE_1.md` for the full build order and `/docs/TECHNICAL_DESIGN.md` for entity definitions and planned API spec.
