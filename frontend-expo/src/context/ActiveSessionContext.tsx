import React, {createContext, useContext, useState, useCallback, useEffect} from 'react';
import {useAuth} from './AuthContext';

// ── Types ──────────────────────────────────────────────────────────────────────

export type ActiveSessionData = {
  role: 'host' | 'player';
  session: {
    id: number;
    title: string;
    type: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    status: 'OPEN' | 'INPROGRESS';
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
    price: number;
    visibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
    host: {id: number; userName: string};
    participants: {id: number; profile: {id: number; userName: string}}[];
  };
} | null;

type ActiveSessionContextType = {
  activeSession: ActiveSessionData;
  loading: boolean;
  // Call this after any action that changes the user's session state (join, leave, cancel, create)
  refresh: () => void;
};

// ── Context ────────────────────────────────────────────────────────────────────

const ActiveSessionContext = createContext<ActiveSessionContextType | undefined>(undefined);

export function ActiveSessionProvider({children}: {children: React.ReactNode}) {
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [activeSession, setActiveSession] = useState<ActiveSessionData>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!token) {
      setActiveSession(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/active`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        setActiveSession(null);
        return;
      }
      const json = await res.json();
      setActiveSession(json?.activeSession ?? null);
    } catch {
      setActiveSession(null);
    } finally {
      setLoading(false);
    }
  }, [token, apiUrl]);

  // Fetch on mount and whenever the token changes (e.g. after login)
  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <ActiveSessionContext.Provider value={{activeSession, loading, refresh}}>
      {children}
    </ActiveSessionContext.Provider>
  );
}

export function useActiveSession() {
  const ctx = useContext(ActiveSessionContext);
  if (!ctx) {
    throw new Error('useActiveSession must be used within an ActiveSessionProvider');
  }
  return ctx;
}
