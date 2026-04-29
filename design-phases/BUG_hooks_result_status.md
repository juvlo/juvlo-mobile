# Bug: "Rendered more hooks than during the previous render" — result-status.tsx

## Error

```
ERROR  [Error: Rendered more hooks than during the previous render.]
  useConfirmTimer (src\hooks\useConfirmTimer.ts)
  ResultStatusScreen (app\result-status.tsx)
```

Triggered when the host submits the game result and is navigated to `/result-status`.

## Root Cause

`useConfirmTimer` is called **after** a conditional early return in `ResultStatusScreen`:

```tsx
// Early return — spinner while gameResult hasn't loaded yet
if (!activeSession.session.gameResult) {
  return <ActivityIndicator />;   // ← hook count stops here on first render
}

// Hook called after the early return — only reached once gameResult exists
const secondsLeft = useConfirmTimer(gameResult.autoConfirmAt);  // ← hook count is higher now
```

On the first render `gameResult` is null (race condition while context refreshes), so the component returns early and `useConfirmTimer` is never called. On the next render `gameResult` is populated, the early return is skipped, and `useConfirmTimer` runs — React sees a different number of hooks between renders and throws.

This is a **Rules of Hooks** violation: hooks must be called unconditionally, in the same order, on every render.

## Fix (not yet applied)

Move `useConfirmTimer` above all conditional returns, passing `null` when `gameResult` is not yet available:

```tsx
// Call unconditionally — hook always runs, returns 0 when input is null
const secondsLeft = useConfirmTimer(activeSession?.session.gameResult?.autoConfirmAt ?? null);

if (!activeSession.session.gameResult) {
  return <ActivityIndicator />;
}
```

`useConfirmTimer` already handles a `null` argument (returns 0 and skips the interval), so no changes are needed inside the hook itself.
