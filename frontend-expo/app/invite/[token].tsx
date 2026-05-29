import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../../src/context/AuthContext';
import {useActiveSession} from '../../src/context/ActiveSessionContext';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../../src/theme';

type InviteSession = {
  id: number;
  title: string;
  type: string;
  location: string;
  price: number;
  spotsAvailable: number;
  spotsFilled: number;
  startTime: string;
  status: 'OPEN' | 'INPROGRESS' | 'CANCELLED' | 'CLOSED';
  visibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
  host: {id: number; userName: string};
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getVisibilityLabel(visibility: InviteSession['visibility']) {
  if (visibility === 'FRIENDS_ONLY') return 'Friends Only';
  if (visibility === 'INVITE_ONLY') return 'Invite Only';
  return 'Public';
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.bg},
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: c.surface2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
    },
    headerTitle: {
      fontSize: fontSizes.xl,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    scroll: {
      padding: spacing.lg,
      paddingBottom: spacing.huge,
      gap: spacing.lg,
    },
    card: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.xxl,
      padding: spacing.lg,
      gap: spacing.md,
    },
    badge: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: radii.sm,
      backgroundColor: c.accentLight,
    },
    badgeText: {
      color: c.accent,
      fontSize: fontSizes.xs,
      fontWeight: '800',
      fontFamily: fonts.sans,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    title: {
      color: c.text,
      fontSize: 28,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    subtitle: {
      color: c.muted,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    metaText: {
      flex: 1,
      color: c.text2,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
    primaryBtn: {
      height: 52,
      borderRadius: radii.lg,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    primaryBtnDisabled: {opacity: 0.45},
    primaryText: {
      color: c.white,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    message: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
      gap: spacing.md,
    },
    messageText: {
      color: c.muted,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
      textAlign: 'center',
    },
  });
}

export default function InviteLinkScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {token: inviteTokenParam} = useLocalSearchParams<{token?: string | string[]}>();
  const inviteToken = Array.isArray(inviteTokenParam) ? inviteTokenParam[0] : inviteTokenParam;
  const {token, isAuthenticated, isLoading} = useAuth();
  const {refresh} = useActiveSession();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [session, setSession] = useState<InviteSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !inviteToken) {
      router.replace(isAuthenticated ? '/(tabs)' : '/');
    }
  }, [inviteToken, isAuthenticated, isLoading]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && inviteToken) {
      router.replace(`/?redirect=${encodeURIComponent(`/invite/${inviteToken}`)}`);
    }
  }, [isAuthenticated, isLoading, inviteToken]);

  const loadInvite = useCallback(async () => {
    if (!inviteToken) return;
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiUrl}/api/sessions/invite-link/${encodeURIComponent(inviteToken)}`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'This invite link is no longer available.');
        return;
      }
      setSession(json.session);
    } catch {
      setError('Could not load this invite link.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token, inviteToken]);

  useEffect(() => {
    loadInvite();
  }, [loadInvite]);

  const joinGame = async () => {
    if (!token || !inviteToken) return;
    setJoining(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/invite-link/${encodeURIComponent(inviteToken)}/join`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      if (!res.ok) {
        await loadInvite();
        if (json?.code === 'FRIENDSHIP_REQUIRED' && session) {
          Alert.alert(
            'Friends Only',
            json?.message || 'Send the host a friend request before joining this game.',
            [
              {text: 'Cancel', style: 'cancel'},
              {text: 'Send Request', onPress: () => sendHostFriendRequest()},
            ],
          );
          return;
        }
        Alert.alert('Could Not Join', json?.message || 'This invite cannot be accepted.');
        return;
      }
      await refresh();
      router.replace('/game-detail');
    } catch {
      Alert.alert('Could Not Join', 'Could not connect to the server.');
    } finally {
      setJoining(false);
    }
  };

  const sendHostFriendRequest = async () => {
    if (!token || !session) return;
    try {
      const res = await fetch(`${apiUrl}/api/friendship/request`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({addresseeId: session.host.id}),
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Friend Request', json?.message || 'Could not send friend request.');
        return;
      }
      Alert.alert('Friend Request Sent', `Request sent to ${session.host.userName}. You can join after they accept.`);
    } catch {
      Alert.alert('Friend Request', 'Could not connect to the server.');
    }
  };

  if (isLoading || (!isAuthenticated && inviteToken) || loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator style={{flex: 1}} color={c.accent} size="large" />
      </SafeAreaView>
    );
  }

  if (error || !session) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable style={styles.iconBtn} onPress={() => router.replace('/(tabs)')}>
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Invite</Text>
          <View style={styles.iconBtn}>
            <Ionicons name="link-outline" size={18} color={c.muted} />
          </View>
        </View>
        <View style={styles.message}>
          <Ionicons name="alert-circle-outline" size={42} color={c.muted} />
          <Text style={styles.messageText}>{error || 'This invite link is unavailable.'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const spotsLeft = Math.max(session.spotsAvailable - session.spotsFilled, 0);
  const canJoin = session.status === 'OPEN' && spotsLeft > 0 && !joining;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} onPress={() => router.replace('/(tabs)')}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Game Invite</Text>
        <View style={styles.iconBtn}>
          <Ionicons name="lock-closed-outline" size={18} color={c.accent} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Ionicons name="link-outline" size={12} color={c.accent} />
            <Text style={styles.badgeText}>{getVisibilityLabel(session.visibility)}</Text>
          </View>
          <View>
            <Text style={styles.title}>{session.title}</Text>
            <Text style={styles.subtitle}>Hosted by {session.host.userName}</Text>
          </View>

          <View style={styles.metaRow}>
            <Ionicons name="game-controller-outline" size={18} color={c.muted} />
            <Text style={styles.metaText}>{session.type}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={18} color={c.muted} />
            <Text style={styles.metaText}>{session.location}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={18} color={c.muted} />
            <Text style={styles.metaText}>{formatTime(session.startTime)}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="people-outline" size={18} color={c.muted} />
            <Text style={styles.metaText}>{spotsLeft} spot{spotsLeft === 1 ? '' : 's'} left</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="card-outline" size={18} color={c.muted} />
            <Text style={styles.metaText}>{session.price > 0 ? `$${session.price}` : 'Free'}</Text>
          </View>

          <Pressable
            style={[styles.primaryBtn, !canJoin && styles.primaryBtnDisabled]}
            onPress={joinGame}
            disabled={!canJoin}>
            {joining ? (
              <ActivityIndicator color={c.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={c.white} />
                <Text style={styles.primaryText}>
                  {session.status !== 'OPEN' ? 'Game Closed' : spotsLeft === 0 ? 'Game Full' : 'Join Game'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
