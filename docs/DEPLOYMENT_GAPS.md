# Deployment Gaps

Features and infrastructure that are intentionally deferred during Phase 1 development. The full app logic (sessions, game flow, results, friends, stats) must be complete and stable before any of these are filled.

---

## 1. Payments -- Stripe Integration

**Current state:** Entry fees are stored in the database and displayed in the UI, but no real charge is ever made. The `paymentStatus` field on `SessionParticipant` defaults to `PENDING` and is never updated.

**What needs to be built:**
- Stripe customer creation on signup
- Payment Intent creation when a player joins a paid session
- Charge capture when the session starts (or host confirms)
- Refund flow when a session is cancelled
- Host payout via Stripe Connect (fee goes to host profile, not venue)
- `priceDest` field on `GameSession` (`TO_HOST` vs `TO_VENUE`) must drive payout routing

**Schema already supports it:** `paymentStatus: ENUM(PENDING, PAID, REFUNDED)` on `SessionParticipant`, `price` and `priceDest` on `GameSession`.

**Dependency:** Stripe Connect onboarding UI for hosts, which requires a profile settings screen not yet built.

---

## 3. Push Notifications

**Current state:** All real-time alerts are delivered via WebSocket only. Users who have the app closed or backgrounded miss all events.

**What needs to be built:**
- Expo Push Notification token registration on login, stored per device on the backend
- Backend: send push via Expo Push API for key events:
  - Game invite received
  - Friend request received
  - Game about to start (reminder)
  - Winner logged (when app is backgrounded)
  - Result confirmed / disputed
- Notification tap -> deep link into the correct screen

**Note:** In-app alerts (the current `Alert.alert` calls in `ActiveSessionContext`) stay as-is. Push is additive -- it fires only when the socket is not live (i.e. user has no active session, so no socket connection).

---

## 4. Redis -- Active User / Session Store

**Current state:** Session state is read directly from PostgreSQL on every `GET /api/sessions/active` call. There is no caching layer.

**What needs to be built:**
- Redis for caching active session state per user (fast reads, short TTL)
- Invalidate cache on any mutation (join, leave, kick, status change, result logged)
- Redis also needed for rate limiting and deduplication of socket events at scale

**Dependency:** Must be provisioned in the deployment environment (Railway Redis, Upstash, etc.) before enabling.

---

## 5. Scheduled Start-Time Enforcement

**Current state:** `startTime` is stored and displayed but never enforced. A session stays `OPEN` indefinitely regardless of whether the start time has passed.

**What needs to be built:**
- When `startTime` is reached for an `OPEN` session, the host must be prompted: **Start Game**, **Extend Date**, or **Cancel**
- If the host takes no action within a grace period (e.g. 30 min), the session is **automatically cancelled** and all joined players are notified
- The extend-date flow requires a `PUT /api/sessions/:id` call updating `startTime` to a future value

**Why in-memory timers (`setTimeout`) are not the right solution here:**
- They don't survive server restarts -- any scheduled auto-cancel is silently lost
- Node.js `setTimeout` drifts under load and can't be distributed across multiple server instances
- The correct implementation requires a **persistent job queue** (e.g. BullMQ + Redis, or a PostgreSQL-backed scheduler like `pg-boss`) so jobs survive restarts and scale horizontally

**Dependency:** Requires the Redis/BullMQ infrastructure from gap #4, or a dedicated cron/job-runner service. Implement after the Redis layer is in place.

---

## 5b. Session End-Time Notification

**Current state:** `endTime` is not enforced. PHASE_1.md specifies "Host is notified when the session end time is reached -- options: End Game or Continue" but this is not implemented.

**What needs to be built:**
- Same persistent job queue as #5 -- emit `session-time-reached` to `user:{hostProfileId}` when `endTime` is reached
- Frontend: `ActiveSessionContext` listens and shows a host-only Alert with "End Game" / "Continue" options

**Dependency:** Same as gap #5 -- implement together.

---

## 7. Leaderboard / Ranks Screen

**Current state:** Stats (`wins`, `gamesPlayed`, `winRate`, `bestStreak`, `currentStreak`) are computed and stored on `Profile` when a result is finalized. The Ranks tab exists in the nav but shows placeholder UI.

**What needs to be built:**
- Backend: `GET /api/leaderboard/global` -- top N profiles by wins or win rate
- Backend: `GET /api/leaderboard/friends` -- same but filtered to the caller's friend list
- Backend: `GET /api/leaderboard/game-type/:type` -- per-game-type leaders
- Frontend: Ranks screen with podium, scrollable list, filter tabs

**Note:** The `rank` field on `Profile` is deferred -- ranks are computed at query time from the leaderboard endpoint, not pre-stored.

---

## 8. Recent Games on Profile

**Current state:** Profile screen shows stats but no game history list.

**What needs to be built:**
- Backend: `GET /api/profiles/:id/games` -- paginated list of `PlayerGameRecord` joined with `GameSession` (title, type, result, date)
- Frontend: scrollable list in the Profile screen

---

## 9. Friends Online / Offline Status

**Current state:** Friends list shows friends but no presence indicator.

**What needs to be built:**
- Backend: track last-seen timestamp when a user connects or disconnects their socket
- Or: use a Redis set of currently-connected profile IDs
- Frontend: show green dot / "X min ago" on friend list rows

---

## 10. Venue / Business Profiles

**Current state:** Not started. All sessions are hosted by personal users.

**What needs to be built:**
- `Venue` entity with address, description, photos, business hours
- Venue web app (separate from the mobile app) for venue operators
- `priceDest: TO_VENUE` payment routing
- Venue leaderboard

**Dependency:** Requires Stripe Connect with venue payout accounts -- largest scope item on this list.

---

## 11. Cancellation Policy UI

**Current state:** Sessions can be cancelled (backend enforces it) but there is no displayed cancellation policy on the game card and no refund logic.

**What needs to be built:**
- `cancellationPolicy` field on `GameSession` (e.g. full refund if > 24 hrs before start, no refund otherwise)
- Display policy on game detail card before player pays
- Trigger refund path in Stripe when session is cancelled within the policy window

---

## 12. App Store / Production Infrastructure

**Current state:** Dev-only. Backend runs on localhost, tunneled via ngrok for device testing.

**What needs to be built before submission:**
- Production backend deploy (Railway, Render, or similar)
- Production PostgreSQL (Supabase, Railway, or managed RDS)
- Redis provisioned (Upstash or Railway Redis)
- `EXPO_PUBLIC_API_URL` pointed at production URL (not ngrok)
- Expo EAS Build configured for TestFlight (iOS) and Play Store (Android) submission
- App Store Connect and Google Play Console accounts set up
- Privacy policy and terms of service (required by both stores)
- Apple Developer Program enrollment ($99/yr) and Google Play enrollment ($25 one-time)

---

## 13. User Profile Cache Strategy

**Current state:** The mobile app persists the authenticated account/profile in secure local storage with a 5-minute local TTL timestamp. The Profile screen refreshes from `GET /api/auth/me` when opened, and the manual refresh button force-refreshes and rewrites the local cache. This is enough for Phase 1, but there is no production-grade cache invalidation strategy for profile data across devices.

**What needs to be built:**
- Confirm or tune the production TTL for cached profile data across app sessions
- Invalidate profile cache when stats change after result finalization
- Invalidate profile cache when profile settings are added and edited
- Consider a Redis-backed profile cache once Redis is provisioned, with explicit invalidation on profile/stat mutations

**Dependency:** Redis from gap #4 if backend-side profile caching is introduced.

---

## 14. Account and Profile Settings

**Current state:** Users can view their account and profile details, but they cannot edit them in the app.

**What needs to be built:**
- Change password
- Update name
- Update email address
- Update username
- Add validation for unique usernames and emails
- Re-authenticate users before sensitive changes such as password or email updates

**Important boundary:** User-editable settings must not allow direct changes to stats such as wins, games played, win rate, current streak, or best streak. Those values must continue to be derived from finalized game results only.

---

## 15. UUID Primary Keys

**Current state:** Core entities use integer primary keys. This is fine for Phase 1 development, but production-facing IDs should avoid exposing predictable sequential identifiers.

**What needs to be built:**
- Migrate core entity IDs from integers to UUIDs
- Update foreign-key columns and Prisma relations
- Update API route params and frontend types from `number` to `string`
- Audit invite links, session links, friend profiles, socket payloads, and cached auth/profile data for ID type assumptions
- Add a safe migration plan for existing development or staging data

**Dependency:** Do after the Phase 1 data model is stable, because this touches most backend and frontend contracts.
