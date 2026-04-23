import {useEffect, useState} from 'react';

function secondsUntil(isoTimestamp: string): number {
  return Math.max(0, Math.floor((new Date(isoTimestamp).getTime() - Date.now()) / 1000));
}

export function formatCountdown(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

/**
 * Returns a live secondsLeft countdown derived from an absolute UTC deadline.
 * Re-derives from the timestamp every tick so it stays in sync even if the
 * interval fires slightly late or the user backgrounded the app.
 */
export function useConfirmTimer(autoConfirmAt: string | null | undefined): number {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    autoConfirmAt ? secondsUntil(autoConfirmAt) : 0,
  );

  useEffect(() => {
    if (!autoConfirmAt) return;
    setSecondsLeft(secondsUntil(autoConfirmAt));
    const id = setInterval(() => setSecondsLeft(secondsUntil(autoConfirmAt)), 1000);
    return () => clearInterval(id);
  }, [autoConfirmAt]);

  return secondsLeft;
}
