# Deployment Gaps

Features and infrastructure that are intentionally deferred during Phase 1 development. The full app logic (sessions, game flow, results, friends, stats) must be complete and stable before any of these are filled.

---

## 1. Payments — Stripe Integration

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

## 2. OAuth — Google & Apple Sign-In

**Current state:** Auth screen has Google and Apple buttons but they navigate nowhere. Backend routes `POST /api/auth/login/google`, `login/apple`, `register/google`, `register/apple` exist but are stubs.

**What needs to be built:**
- Frontend: `expo-auth-session` (or `@react-native-google-signin/google-signin`) for Google, `expo-apple-authentication` for Apple
- Backend: exchange ID token for profile data, create Account + Profile if new user, return JWT
- Handle edge case: user signs up with email, later tries OAuth with same email → merge accounts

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
- Notification tap → deep link into the correct screen

**Note:** In-app alerts (the current `Alert.alert` calls in `ActiveSessionContext`) stay as-is. Push is additive — it fires only when the socket is not live (i.e. user has no active session, so no socket connection).

---

## 4. Redis — Active User / Session Store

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
- They don't survive server restarts — any scheduled auto-cancel is silently lost
- Node.js `setTimeout` drifts under load and can't be distributed across multiple server instances
- The correct implementation requires a **persistent job queue** (e.g. BullMQ + Redis, or a PostgreSQL-backed scheduler like `pg-boss`) so jobs survive restarts and scale horizontally

**Dependency:** Requires the Redis/BullMQ infrastructure from gap #4, or a dedicated cron/job-runner service. Implement after the Redis layer is in place.

---

## 5b. Session End-Time Notification

**Current state:** `endTime` is not enforced. PHASE_1.md specifies "Host is notified when the session end time is reached — options: End Game or Continue" but this is not implemented.

**What needs to be built:**
- Same persistent job queue as #5 — emit `session-time-reached` to `user:{hostProfileId}` when `endTime` is reached
- Frontend: `ActiveSessionContext` listens and shows a host-only Alert with "End Game" / "Continue" options

**Dependency:** Same as gap #5 — implement together.

---

## 6. GameInvite Flow (INVITE_ONLY sessions)

**Current state:** `visibility: INVITE_ONLY` is stored and surfaced in the UI, but there is no invite send/receive/accept/decline flow. `INVITE_ONLY` sessions are effectively unjoinable.

**What needs to be built:**
- Backend: `POST /api/sessions/:id/invite` — host sends invite to a friend profile
- Backend: `PATCH /api/invites/:id` — invited player accepts or declines
- Socket event when invite is received (or push notification)
- Frontend: invite UI in the host game screen (friend picker)
- Frontend: incoming invite card in Friends or Home screen

**Schema already supports it:** `GameInvite` entity with `status: ENUM(PENDING, ACCEPTED, DECLINED)` is fully defined.

---

## 7. Leaderboard / Ranks Screen

**Current state:** Stats (`wins`, `gamesPlayed`, `winRate`, `bestStreak`, `currentStreak`) are computed and stored on `Profile` when a result is finalized. The Ranks tab exists in the nav but shows placeholder UI.

**What needs to be built:**
- Backend: `GET /api/leaderboard/global` — top N profiles by wins or win rate
- Backend: `GET /api/leaderboard/friends` — same but filtered to the caller's friend list
- Backend: `GET /api/leaderboard/game-type/:type` — per-game-type leaders
- Frontend: Ranks screen with podium, scrollable list, filter tabs

**Note:** The `rank` field on `Profile` is deferred — ranks are computed at query time from the leaderboard endpoint, not pre-stored.

---

## 8. Recent Games on Profile

**Current state:** Profile screen shows stats but no game history list.

**What needs to be built:**
- Backend: `GET /api/profiles/:id/games` — paginated list of `PlayerGameRecord` joined with `GameSession` (title, type, result, date)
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

**Dependency:** Requires Stripe Connect with venue payout accounts — largest scope item on this list.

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

## 13. Sign-Out — Wrong Redirect After Logout

**Current state:** When a user signs out, `logout()` clears the token from `AuthContext` and `SecureStore`, but the user is redirected to the discover/games page instead of the auth screen.

**Root cause:** The navigation guard that checks `isAuthenticated` and redirects unauthenticated users to the auth screen is not firing correctly after logout — likely in `app/index.tsx` or `app/(tabs)/_layout.tsx`.

**What needs to be fixed:**
- Ensure the root navigation guard (in `app/index.tsx` or a top-level `useEffect` in `_layout.tsx`) redirects to the auth screen whenever `isAuthenticated` becomes `false`
- Logout should call `router.replace('/auth')` (or equivalent) immediately after clearing auth state, or the guard must reliably catch the state change

---

## 14. Host Result Screen — Blank Screen and Backward Navigation After Timer Expiry

**Observed symptom:** After the `autoConfirmAt` countdown hits zero on `result-status.tsx`, the screen goes blank and the host is navigated backwards (to a previous screen) instead of forward to `game-over`.

**Root cause — race between `refresh()` and `session-result-finalized`:**

When the 5-minute timer fires, the backend (`autoConfirmPending` in `liveSessionService.js`) emits two events in rapid succession:

1. `session-result-update` — frontend handler sets `finalizationPendingRef.current = true` and calls `refresh()` (async HTTP)
2. `session-result-finalized` — frontend handler sets `finalizationPendingRef.current = false` and calls `router.replace('/game-over?result=...')`

Because these two events arrive nearly simultaneously, `session-result-finalized` fires and sets the ref back to `false` **before** the `refresh()` HTTP call from step 1 completes. When `refresh()` eventually resolves and the API returns null (session is finalized), the guard in `refresh()` sees `finalizationPendingRef.current = false` and calls `setActiveSession(null)`. This triggers the socket `useEffect` (dep `activeSession?.session.id` changes to `undefined`), which disconnects the socket and removes all event handlers — including `session-result-finalized`'s handler. Simultaneously, `result-status.tsx`'s render guard (`if (!activeSession) return null`) fires and blanks the screen mid-navigation-transition.

**Secondary root cause — non-durable `setTimeout`:**

The auto-confirm is scheduled with `setTimeout` in memory (`liveSessionService.js`). It does not survive a server restart. If the server restarts during the 5-minute voting window, the timer is silently lost, `session-result-finalized` never fires, and the host is permanently stuck on `result-status` with no way forward.

**What needs to be fixed:**
- In `onResultFinalized` (`ActiveSessionContext.tsx`): call `refresh()` AFTER `router.replace` (or defer it via a short `setTimeout`) so `activeSession` is not nulled until after the navigation transition completes
- Guard `refresh()` calls in `onResultUpdate` so they do not race `finalizationPendingRef`: set the ref back to `false` only after navigation has started, not in `onResultFinalized` which fires before `refresh()` has resolved
- Long-term: replace the in-memory `setTimeout` with a persistent job queue (BullMQ + Redis or `pg-boss`) so the auto-confirm survives server restarts — same infrastructure as gap #5
