import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  StatusBar,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect, useLocalSearchParams} from 'expo-router';
import * as Linking from 'expo-linking';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';
import {useActiveSession} from '../context/ActiveSessionContext';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../theme';

type Friend = {
  friendshipId: number;
  friend: {
    id: number;
    userName: string;
    gamesPlayed: number;
    wins: number;
    winRate: number;
  };
};

type SessionDetail = {
  id: number;
  title: string;
  type: string;
  location: string;
  price: number;
  spotsAvailable: number;
  spotsFilled: number;
  startTime: string;
  visibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
  inviteLinkToken?: string | null;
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

function makeInviteLink(token: string) {
  return Linking.createURL(`/invite/${token}`);
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.surface},
    body: {flex: 1, backgroundColor: c.bg},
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
      paddingBottom: spacing.tabBar + 110,
      gap: spacing.lg,
    },
    summaryCard: {
      borderRadius: radii.xxl,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.lg,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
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
      marginBottom: spacing.sm,
    },
    badgeText: {
      color: c.accent,
      fontSize: fontSizes.xs,
      fontWeight: '800',
      fontFamily: fonts.sans,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    sessionTitle: {
      fontSize: fontSizes.xxl,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: spacing.xs,
    },
    sessionSub: {
      fontSize: fontSizes.body,
      color: c.muted,
      fontFamily: fonts.sans,
      marginBottom: spacing.md,
    },
    metaGrid: {
      gap: spacing.sm,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    metaText: {
      flex: 1,
      color: c.text2,
      fontSize: fontSizes.sm,
      fontFamily: fonts.sans,
    },
    sectionTitle: {
      fontSize: fontSizes.lg,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: spacing.sm,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      height: 48,
      paddingHorizontal: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
    },
    searchInput: {
      flex: 1,
      height: '100%',
      color: c.text,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
    friendList: {
      gap: spacing.sm,
    },
    friendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: c.surface,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.md,
    },
    friendRowSelected: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: c.white,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    friendInfo: {flex: 1, minWidth: 0},
    friendName: {
      color: c.text,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    friendSub: {
      color: c.muted,
      fontSize: fontSizes.sm,
      fontFamily: fonts.sans,
      marginTop: 2,
    },
    checkCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: c.border2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
    },
    checkCircleSelected: {
      borderColor: c.accent,
      backgroundColor: c.accent,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: spacing.huge,
      gap: spacing.sm,
    },
    emptyText: {
      color: c.muted,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
      textAlign: 'center',
    },
    bottomBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.border,
      gap: spacing.sm,
    },
    shareRow: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    secondaryBtn: {
      flex: 1,
      height: 44,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    secondaryText: {
      color: c.text2,
      fontSize: fontSizes.sm,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    primaryBtn: {
      height: 50,
      borderRadius: radii.lg,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 4,
    },
    primaryBtnDisabled: {opacity: 0.45},
    primaryText: {
      color: c.white,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
  });
}

export default function InviteUsersScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const isDark = useColorScheme() === 'dark';
  const {token} = useAuth();
  const {refresh} = useActiveSession();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const {sessionId} = useLocalSearchParams<{sessionId: string}>();

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const inviteLink = session?.inviteLinkToken ? makeInviteLink(session.inviteLinkToken) : '';

  const fetchData = useCallback(async () => {
    if (!token || !sessionId) return;
    setLoading(true);
    try {
      const [sessionRes, friendsRes] = await Promise.all([
        fetch(`${apiUrl}/api/sessions/${sessionId}`, {
          headers: {Authorization: `Bearer ${token}`},
        }),
        fetch(`${apiUrl}/api/friendship`, {
          headers: {Authorization: `Bearer ${token}`},
        }),
      ]);

      const sessionJson = await sessionRes.json();
      const friendsJson = await friendsRes.json();

      if (!sessionRes.ok) throw new Error(sessionJson?.message || 'Could not load session');
      if (!friendsRes.ok) throw new Error(friendsJson?.message || 'Could not load friends');

      setSession(sessionJson.session);
      setFriends(friendsJson.friends ?? []);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load invites');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token, sessionId]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

  const filteredFriends = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(({friend}) => friend.userName.toLowerCase().includes(q));
  }, [friends, query]);

  const toggleFriend = (profileId: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(profileId)) next.delete(profileId);
      else next.add(profileId);
      return next;
    });
  };

  const copyLink = () => {
    if (!inviteLink) {
      Alert.alert('Invite Link Unavailable', 'This game does not have a shareable invite link yet.');
      return;
    }
    Alert.alert('Invite Link', inviteLink);
  };

  const shareLink = async () => {
    if (!inviteLink) {
      Alert.alert('Invite Link Unavailable', 'This game does not have a shareable invite link yet.');
      return;
    }
    try {
      await Share.share({message: inviteLink});
    } catch {}
  };

  const continueToGame = () => {
    router.replace('/game-detail');
  };

  const sendInvites = async () => {
    if (!sessionId || selectedIds.size === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/${sessionId}/invites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({inviteeIds: Array.from(selectedIds)}),
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Error', json?.message || 'Could not send invites');
        return;
      }
      await refresh();
      Alert.alert('Invites Sent', `${json.invitedCount ?? selectedIds.size} invite${(json.invitedCount ?? selectedIds.size) === 1 ? '' : 's'} sent.`);
      router.replace('/game-detail');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not send invites');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={c.surface}
        />
        <ActivityIndicator style={{flex: 1}} color={c.accent} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={c.surface}
      />
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} onPress={() => router.replace('/(tabs)/games')}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Invite Players</Text>
        <View style={styles.iconBtn}>
          <Ionicons name="lock-closed-outline" size={18} color={c.accent} />
        </View>
      </View>

      <View style={styles.body}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {session && (
            <View style={styles.summaryCard}>
              <View style={styles.badge}>
                <Ionicons name="lock-closed-outline" size={12} color={c.accent} />
                <Text style={styles.badgeText}>Invite Only</Text>
              </View>
              <Text style={styles.sessionTitle}>{session.title}</Text>
              <Text style={styles.sessionSub}>{session.type}</Text>
              <View style={styles.metaGrid}>
                <View style={styles.metaRow}>
                  <Ionicons name="calendar-outline" size={15} color={c.muted} />
                  <Text style={styles.metaText}>{formatTime(session.startTime)}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={15} color={c.muted} />
                  <Text style={styles.metaText} numberOfLines={1}>{session.location}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="people-outline" size={15} color={c.muted} />
                  <Text style={styles.metaText}>
                    {session.spotsFilled}/{session.spotsAvailable} players
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="cash-outline" size={15} color={c.muted} />
                  <Text style={styles.metaText}>{session.price > 0 ? `$${session.price}` : 'Free'}</Text>
                </View>
              </View>
            </View>
          )}

          <View>
            <Text style={styles.sectionTitle}>Friends</Text>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={c.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search friends"
                placeholderTextColor={c.muted}
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <View style={styles.friendList}>
            {filteredFriends.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="people-outline" size={34} color={c.muted} />
                <Text style={styles.emptyText}>No friends found.</Text>
              </View>
            ) : (
              filteredFriends.map(({friend}) => {
                const selected = selectedIds.has(friend.id);
                return (
                  <Pressable
                    key={friend.id}
                    style={[styles.friendRow, selected && styles.friendRowSelected]}
                    onPress={() => toggleFriend(friend.id)}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{friend.userName[0]?.toUpperCase() ?? '?'}</Text>
                    </View>
                    <View style={styles.friendInfo}>
                      <Text style={styles.friendName}>{friend.userName}</Text>
                      <Text style={styles.friendSub}>
                        {friend.gamesPlayed} games - {Math.round(friend.winRate * 100)}% win rate
                      </Text>
                    </View>
                    <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
                      {selected && <Ionicons name="checkmark" size={18} color={c.white} />}
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <View style={styles.shareRow}>
            <Pressable style={styles.secondaryBtn} onPress={copyLink}>
              <Ionicons name="copy-outline" size={17} color={c.text2} />
              <Text style={styles.secondaryText}>Copy URL</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={shareLink}>
              <Ionicons name="share-social-outline" size={17} color={c.text2} />
              <Text style={styles.secondaryText}>Share URL</Text>
            </Pressable>
          </View>
          <Pressable
            style={[styles.primaryBtn, submitting && styles.primaryBtnDisabled]}
            disabled={submitting}
            onPress={selectedIds.size > 0 ? sendInvites : continueToGame}>
            {submitting ? (
              <ActivityIndicator color={c.white} />
            ) : (
              <>
                <Ionicons name={selectedIds.size > 0 ? 'send-outline' : 'arrow-forward-outline'} size={18} color={c.white} />
                <Text style={styles.primaryText}>
                  {selectedIds.size > 0 ? `Send Invites (${selectedIds.size})` : 'Continue to Game'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
