import React, {createContext, useContext, useState, useCallback, useEffect} from 'react';
import {Alert} from 'react-native';
import {useAuth} from './AuthContext';
import {useSocket} from './SocketContext';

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
  const {token, profile} = useAuth();
  const {socket} = useSocket();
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

  // Global session room subscription — persists across all screens so events
  // are never missed when the user navigates away from the game screens.
  useEffect(() => {
    if (!socket || !activeSession) return;

    const sessionId = activeSession.session.id;
    socket.emit('join-session-room', sessionId);

    const onParticipantJoined = () => refresh();
    const onParticipantLeft = () => refresh();
    const onParticipantKicked = () => refresh();
    const onYouWereKicked = () => {
      refresh();
      Alert.alert('Removed', 'You have been removed from this game by the host.');
    };
    const onSessionCancelled = ({hostProfileId}: {hostProfileId: number}) => {
      refresh();
      if (profile?.id !== hostProfileId) {
        Alert.alert('Game Cancelled', 'The host has cancelled this game.');
      }
    };
    const onSessionStarted = () => refresh();

    socket.on('participant-joined', onParticipantJoined);
    socket.on('participant-left', onParticipantLeft);
    socket.on('participant-kicked', onParticipantKicked);
    socket.on('you-were-kicked', onYouWereKicked);
    socket.on('session-cancelled', onSessionCancelled);
    socket.on('session-started', onSessionStarted);

    return () => {
      socket.emit('leave-session-room', sessionId);
      socket.off('participant-joined', onParticipantJoined);
      socket.off('participant-left', onParticipantLeft);
      socket.off('participant-kicked', onParticipantKicked);
      socket.off('you-were-kicked', onYouWereKicked);
      socket.off('session-cancelled', onSessionCancelled);
      socket.off('session-started', onSessionStarted);
    };
  }, [socket, activeSession?.session.id]);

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
