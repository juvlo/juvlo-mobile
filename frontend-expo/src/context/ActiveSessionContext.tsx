import React, {createContext, useContext, useState, useCallback, useEffect, useRef} from 'react';
import {Alert} from 'react-native';
import {router} from 'expo-router';
import {useAuth} from './AuthContext';
import {useSocket} from './SocketContext';

// ── Types ──────────────────────────────────────────────────────────────────────

export type GameResult = {
  id: number;
  winnerId: number;
  winnerName: string;
  confirmedByAll: boolean;
  confirmed: number;
  total: number;
  autoConfirmAt: string | null;
};

export type MyRecord = {
  result: 'WIN' | 'LOSS' | 'DRAW' | 'DNF';
  confirmed: boolean;
  disputed: boolean;
};

export type ParticipantRecord = {
  profileId: number;
  result: 'WIN' | 'LOSS' | 'DRAW' | 'DNF';
  confirmed: boolean;
  disputed: boolean;
};

export type ActiveSessionData = {
  role: 'host' | 'player';
  session: {
    id: number;
    title: string;
    type: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    status: 'OPEN' | 'INPROGRESS' | 'CLOSED';
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
    price: number;
    visibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
    host: {id: number; userName: string};
    participants: {id: number; profile: {id: number; userName: string}}[];
    gameResult: GameResult | null;
    myRecord: MyRecord | null;
    participantRecords: ParticipantRecord[];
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
  // Keep a ref so socket handlers always see the latest session without needing
  // to be re-registered every time activeSession changes.
  const activeSessionRef = useRef<ActiveSessionData>(null);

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

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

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

    const onHostChanged = ({newHostId}: {newHostId: number}) => {
      refresh();
      if (profile?.id === newHostId) {
        Alert.alert('You are now the host', 'You have been made the host of this game.');
      }
    };

    // When the host ends the game, the host navigates directly from their button handler.
    // Players get an alert so they know the host is about to declare a winner.
    const onSessionClosed = () => {
      const current = activeSessionRef.current;
      refresh();
      if (current?.role === 'player') {
        Alert.alert('Game Ended', 'The host has ended the game. The winner is being declared…');
      }
    };

    // Once the host logs a winner, both sides go to their respective screens.
    const onWinnerLogged = () => {
      const current = activeSessionRef.current;
      refresh();
      if (current?.role === 'host') {
        router.push('/result-status');
      } else if (current?.role === 'player') {
        router.push('/confirm-result');
      }
    };

    const onResultUpdate = () => refresh();

    // When the result is finalized, everyone goes to the win/loss screen.
    const onResultFinalized = ({winnerId}: {winnerId: number; winnerName: string; statsUpdated: boolean}) => {
      const result = profile?.id === winnerId ? 'WIN' : 'LOSS';
      router.replace(`/game-over?result=${result}`);
      refresh();
    };

    const onAllPlayersLeft = ({sessionId: sid}: {sessionId: number}) => {
      Alert.alert(
        'Everyone Left',
        'All players have left the game. What would you like to do?',
        [
          {
            text: 'Reopen Game',
            onPress: async () => {
              try {
                await fetch(`${apiUrl}/api/sessions/${sid}/status`, {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'OPEN'}),
                });
              } catch {}
              refresh();
            },
          },
          {
            text: 'Cancel Game',
            style: 'destructive',
            onPress: async () => {
              try {
                await fetch(`${apiUrl}/api/sessions/${sid}/status`, {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'CANCELLED'}),
                });
              } catch {}
              refresh();
            },
          },
        ],
        {cancelable: false},
      );
    };

    socket.on('participant-joined', onParticipantJoined);
    socket.on('participant-left', onParticipantLeft);
    socket.on('participant-kicked', onParticipantKicked);
    socket.on('you-were-kicked', onYouWereKicked);
    socket.on('session-cancelled', onSessionCancelled);
    socket.on('session-started', onSessionStarted);
    socket.on('session-all-players-left', onAllPlayersLeft);
    socket.on('session-host-changed', onHostChanged);
    socket.on('session-closed', onSessionClosed);
    socket.on('session-winner-logged', onWinnerLogged);
    socket.on('session-result-update', onResultUpdate);
    socket.on('session-result-finalized', onResultFinalized);

    return () => {
      socket.emit('leave-session-room', sessionId);
      socket.off('participant-joined', onParticipantJoined);
      socket.off('participant-left', onParticipantLeft);
      socket.off('participant-kicked', onParticipantKicked);
      socket.off('you-were-kicked', onYouWereKicked);
      socket.off('session-cancelled', onSessionCancelled);
      socket.off('session-started', onSessionStarted);
      socket.off('session-all-players-left', onAllPlayersLeft);
      socket.off('session-host-changed', onHostChanged);
      socket.off('session-closed', onSessionClosed);
      socket.off('session-winner-logged', onWinnerLogged);
      socket.off('session-result-update', onResultUpdate);
      socket.off('session-result-finalized', onResultFinalized);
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
