import React, {createContext, useContext, useState, useCallback, useEffect, useRef} from 'react';
import {Alert} from 'react-native';
import {router} from 'expo-router';
import {io, Socket} from 'socket.io-client';
import {useAuth} from './AuthContext';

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
    inviteLinkToken?: string | null;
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
  refresh: () => Promise<void>;
};

// ── Context ────────────────────────────────────────────────────────────────────

const ActiveSessionContext = createContext<ActiveSessionContextType | undefined>(undefined);

export function ActiveSessionProvider({children}: {children: React.ReactNode}) {
  const {token, profile} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [activeSession, setActiveSession] = useState<ActiveSessionData>(null);
  const [loading, setLoading] = useState(true);

  // Ref so socket event handlers always see the latest session without re-registering.
  const activeSessionRef = useRef<ActiveSessionData>(null);
  // Socket is only alive while there is an active session.
  const socketRef = useRef<Socket | null>(null);
  const navigatedToGameOverRef = useRef(false);
  // Set true by session-result-update so refresh() can distinguish a finalized result
  // from an ordinary missing active session. If the final socket event is missed, refresh()
  // falls back to routing from the last known result state.
  const finalizationPendingRef = useRef(false);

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
        if (!finalizationPendingRef.current) setActiveSession(null);
        return;
      }
      const json = await res.json();
      const next: ActiveSessionData = json?.activeSession ?? null;
      setActiveSession(prev => {
        if (next !== null) {
          if (next.session.status !== 'CLOSED' || !next.session.gameResult) {
            navigatedToGameOverRef.current = false;
          }
          return next;
        }

        if (
          !navigatedToGameOverRef.current &&
          prev?.session.status === 'CLOSED' &&
          prev.session.gameResult &&
          profile?.id
        ) {
          finalizationPendingRef.current = false;
          navigatedToGameOverRef.current = true;
          const result = prev.session.gameResult.winnerId === profile.id ? 'WIN' : 'LOSS';
          router.replace(`/game-over?result=${result}`);
        }

        return null;
      });
    } catch {
      if (!finalizationPendingRef.current) setActiveSession(null);
    } finally {
      setLoading(false);
    }
  }, [token, apiUrl, profile?.id]);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  // Fetch on mount and whenever token changes (e.g. after login).
  useEffect(() => {
    refresh();
  }, [refresh]);

  // ── Socket lifecycle ─────────────────────────────────────────────────────────
  // The WebSocket connection is created only when there is an active session and
  // torn down as soon as the session ends. Users with no active game never open
  // a socket connection.

  useEffect(() => {
    // No active session → ensure socket is disconnected.
    if (!activeSession) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Active session exists → create socket if not already connected.
    if (!socketRef.current) {
      socketRef.current = io(apiUrl!, {
        auth: {token},
        transports: ['websocket'],
      });
    }

    const socket = socketRef.current;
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

    const onSessionClosed = () => {
      const current = activeSessionRef.current;
      refresh();
      if (current?.role === 'player') {
        Alert.alert('Game Ended', 'The host has ended the game. The winner is being declared…');
      }
    };

    // Await refresh before navigating so confirm-result / result-status both mount
    // with status=CLOSED and gameResult already in state. Without the await, the
    // screens can arrive while activeSession still shows INPROGRESS, triggering
    // their guards and bouncing the user back — producing a blank screen.
    const onWinnerLogged = async () => {
      const current = activeSessionRef.current;
      await refresh();
      if (current?.role === 'host') {
        router.push('/result-status');
      } else if (current?.role === 'player') {
        router.push('/confirm-result');
      }
    };

    const onResultUpdate = () => {
      // Mark finalization as pending so refresh() keeps activeSession alive.
      // Without this, the socket disconnects before session-result-finalized arrives
      // and the host/player stay stuck on the result screen forever.
      finalizationPendingRef.current = true;
      refresh();
    };

    const onResultFinalized = ({winnerId}: {winnerId: number; winnerName: string; statsUpdated: boolean}) => {
      finalizationPendingRef.current = false;
      navigatedToGameOverRef.current = true;
      const result = profile?.id === winnerId ? 'WIN' : 'LOSS';
      router.replace(`/game-over?result=${result}`);
      // Do NOT call refresh() here — it would clear activeSession while result-status is still
      // mounted during the navigation transition, causing a blank screen. game-over's goHome()
      // calls refresh() once the user leaves that screen.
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
      // Leave the room and remove all handlers. The socket itself stays open
      // until activeSession becomes null (handled by the condition above).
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
  }, [activeSession?.session.id, token, apiUrl]);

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
