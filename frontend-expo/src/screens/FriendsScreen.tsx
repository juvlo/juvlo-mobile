import React, {useState, useEffect, useRef, useCallback, useMemo} from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';
import {useColors, Colors, fonts, fontSizes, spacing} from '../theme';

// ── Types ──────────────────────────────────────────────────────────────────────

type FriendshipStatus = 'ACCEPTED' | 'PENDING_SENT' | 'PENDING_RECEIVED' | null;

type ProfileResult = {
  id: number;
  userName: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  friendshipStatus: FriendshipStatus;
};

type IncomingRequest = {
  friendshipId: number;
  requester: {
    id: number;
    userName: string;
    gamesPlayed: number;
    wins: number;
    winRate: number;
  };
  createdAt: string;
};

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

type Tab = 'friends' | 'requests';

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.bg},

    // Header
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingTop: 16,
      paddingBottom: 10,
    },
    title: {
      fontSize: 32,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    bellBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    bellBtnActive: {
      backgroundColor: c.accentLight,
      borderColor: c.accent,
    },
    bellBadge: {
      position: 'absolute',
      top: -2,
      right: -2,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
      borderWidth: 2,
      borderColor: c.bg,
    },
    bellBadgeText: {
      fontSize: 9,
      fontWeight: '800',
      color: c.white,
      fontFamily: fonts.sans,
    },

    // Search
    searchWrap: {
      paddingHorizontal: 16,
      paddingBottom: 14,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: 14,
      height: 50,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 1,
    },
    searchIcon: {marginRight: 8},
    searchInput: {
      flex: 1,
      fontSize: fontSizes.body,
      color: c.text,
      height: '100%',
      fontFamily: fonts.sans,
    },
    searchSpinner: {marginLeft: 8},

    // Tab toggle
    tabToggle: {
      flexDirection: 'row',
      backgroundColor: c.bg2,
      borderRadius: 16,
      padding: 4,
      marginHorizontal: 16,
      marginBottom: 16,
    },
    tabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      borderRadius: 12,
      gap: 7,
    },
    tabBtnActive: {
      backgroundColor: c.surface,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.06,
      shadowRadius: 3,
      elevation: 2,
    },
    tabBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: c.muted,
      fontFamily: fonts.sans,
    },
    tabBtnTextActive: {color: c.text},
    tabChip: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 5,
    },
    tabChipActive: {backgroundColor: c.accent},
    tabChipInactive: {backgroundColor: c.border2},
    tabChipText: {
      fontSize: 10,
      fontWeight: '800',
      color: c.white,
      fontFamily: fonts.sans,
    },
    tabChipTextInactive: {color: c.text2},

    // Scroll
    scroll: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: spacing.tabBar,
    },
    sectionLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
      marginBottom: 10,
      marginLeft: 2,
    },

    // Cards
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: 14,
      marginBottom: 10,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
    cardPressed: {opacity: 0.9, transform: [{scale: 0.986}]},

    // Avatar
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 18,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
    },

    // Card content
    cardInfo: {flex: 1, minWidth: 0},
    cardName: {
      fontSize: fontSizes.lg,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 3,
    },
    cardSub: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
    },

    // Status pills
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 99,
    },
    pillText: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    pillAdd: {
      backgroundColor: c.accent,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 2,
    },
    pillTextAdd: {color: c.white},
    pillDisabled: {opacity: 0.55},
    pillFriends: {backgroundColor: c.accentLight},
    pillTextFriends: {color: c.accent},
    pillPending: {backgroundColor: c.surface2, borderWidth: 1.5, borderColor: c.border},
    pillTextPending: {color: c.muted},
    pillReceived: {backgroundColor: c.amberLight, borderWidth: 1.5, borderColor: c.amber},
    pillTextReceived: {color: c.amber},

    // Respond buttons
    respondRow: {flexDirection: 'row', gap: 8},
    respondBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    respondBtnAccept: {
      backgroundColor: c.accent,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 2,
    },
    respondBtnDecline: {
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface2,
    },

    // Empty state
    emptyState: {alignItems: 'center', paddingTop: 48, paddingBottom: 24, gap: 10},
    emptyIconWrap: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: c.bg2,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: fontSizes.body,
      fontWeight: '700',
      color: c.text2,
      fontFamily: fonts.sans,
    },
    emptyText: {
      fontSize: fontSizes.sm,
      color: c.muted,
      textAlign: 'center',
      maxWidth: 250,
      lineHeight: 18,
      fontFamily: fonts.sans,
    },

    // Skeleton
    skeletonCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: 14,
      marginBottom: 10,
    },
    skeletonAvatar: {width: 48, height: 48, borderRadius: 24, backgroundColor: c.bg2},
    skeletonContent: {flex: 1, gap: 8},
    skeletonLine1: {height: 14, borderRadius: 7, backgroundColor: c.bg2, width: '55%'},
    skeletonLine2: {height: 11, borderRadius: 5, backgroundColor: c.bg2, width: '38%'},
    skeletonPill: {width: 54, height: 30, borderRadius: 15, backgroundColor: c.bg2},
  });
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonCard({styles}: {styles: ReturnType<typeof makeStyles>}) {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 1, duration: 650, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.5, duration: 650, useNativeDriver: true}),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.skeletonCard, {opacity}]}>
      <View style={styles.skeletonAvatar} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonLine1} />
        <View style={styles.skeletonLine2} />
      </View>
      <View style={styles.skeletonPill} />
    </Animated.View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function FriendsScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProfileResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sendingIds, setSendingIds] = useState<Set<number>>(new Set());

  const [activeTab, setActiveTab] = useState<Tab>('friends');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [respondingIds, setRespondingIds] = useState<Set<number>>(new Set());

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Search ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `${apiUrl}/api/friendship/search?q=${encodeURIComponent(trimmed)}`,
          {headers: {Authorization: `Bearer ${token}`}},
        );
        const json = await res.json();
        setResults(res.ok ? json.profiles : []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
        setSearched(true);
      }
    }, 300);
  }, [query]);

  const handleAdd = async (addresseeId: number) => {
    setSendingIds(prev => new Set(prev).add(addresseeId));
    try {
      const res = await fetch(`${apiUrl}/api/friendship/request`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({addresseeId}),
      });
      const json = await res.json();
      if (!res.ok) { Alert.alert('Error', json.message); return; }
      setResults(prev =>
        prev.map(p => p.id === addresseeId ? {...p, friendshipStatus: 'PENDING_SENT'} : p),
      );
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setSendingIds(prev => {const next = new Set(prev); next.delete(addresseeId); return next;});
    }
  };

  // ── Friends & Requests ──────────────────────────────────────────────────────

  const fetchFriends = useCallback(async () => {
    setLoadingFriends(true);
    try {
      const res = await fetch(`${apiUrl}/api/friendship`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      setFriends(res.ok ? json.friends : []);
    } catch {
      setFriends([]);
    } finally {
      setLoadingFriends(false);
    }
  }, [token, apiUrl]);

  const fetchRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const res = await fetch(`${apiUrl}/api/friendship/request`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      setRequests(res.ok ? json.requests : []);
    } catch {
      setRequests([]);
    } finally {
      setLoadingRequests(false);
    }
  }, [token, apiUrl]);

  useFocusEffect(
    useCallback(() => {
      fetchFriends();
      fetchRequests();
    }, [fetchFriends, fetchRequests]),
  );

  const handleRespond = async (friendshipId: number, accept: boolean) => {
    setRespondingIds(prev => new Set(prev).add(friendshipId));
    try {
      const res = await fetch(`${apiUrl}/api/friendship/${friendshipId}/request`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({accept}),
      });
      const json = await res.json();
      if (!res.ok) { Alert.alert('Error', json.message); return; }
      const accepted = requests.find(r => r.friendshipId === friendshipId);
      setRequests(prev => prev.filter(r => r.friendshipId !== friendshipId));
      if (accept && accepted) {
        setFriends(prev => [{friendshipId, friend: accepted.requester}, ...prev]);
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setRespondingIds(prev => {const next = new Set(prev); next.delete(friendshipId); return next;});
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  const showResults = query.trim().length >= 2;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Social</Text>
        <Pressable
          style={[styles.bellBtn, activeTab === 'requests' && styles.bellBtnActive]}
          onPress={() => { setQuery(''); setActiveTab('requests'); }}>
          <Ionicons
            name="notifications-outline"
            size={20}
            color={activeTab === 'requests' ? c.accent : c.text2}
          />
          {requests.length > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {requests.length > 9 ? '9+' : requests.length}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={c.muted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search players…"
            placeholderTextColor={c.muted}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          {searching && (
            <ActivityIndicator size="small" color={c.muted} style={styles.searchSpinner} />
          )}
        </View>
      </View>

      {showResults ? (
        /* ── Search results ── */
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {!searching && searched && results.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="person-outline" size={28} color={c.muted} />
              </View>
              <Text style={styles.emptyTitle}>No players found</Text>
              <Text style={styles.emptyText}>
                No results for "{query.trim()}" — try a different username
              </Text>
            </View>
          )}
          {results.length > 0 && (
            <Text style={styles.sectionLabel}>Results</Text>
          )}
          {results.map(profile => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              sending={sendingIds.has(profile.id)}
              onAdd={() => handleAdd(profile.id)}
              styles={styles}
              c={c}
            />
          ))}
        </ScrollView>
      ) : (
        /* ── Tabs ── */
        <>
          {/* Tab toggle */}
          <View style={styles.tabToggle}>
            <Pressable
              style={[styles.tabBtn, activeTab === 'friends' && styles.tabBtnActive]}
              onPress={() => setActiveTab('friends')}>
              <Text style={[styles.tabBtnText, activeTab === 'friends' && styles.tabBtnTextActive]}>
                Friends
              </Text>
              <View style={[styles.tabChip, activeTab === 'friends' ? styles.tabChipActive : styles.tabChipInactive]}>
                <Text style={[styles.tabChipText, activeTab !== 'friends' && styles.tabChipTextInactive]}>
                  {friends.length}
                </Text>
              </View>
            </Pressable>
            <Pressable
              style={[styles.tabBtn, activeTab === 'requests' && styles.tabBtnActive]}
              onPress={() => setActiveTab('requests')}>
              <Text style={[styles.tabBtnText, activeTab === 'requests' && styles.tabBtnTextActive]}>
                Requests
              </Text>
              <View style={[styles.tabChip, activeTab === 'requests' ? styles.tabChipActive : styles.tabChipInactive]}>
                <Text style={[styles.tabChipText, activeTab !== 'requests' && styles.tabChipTextInactive]}>
                  {requests.length}
                </Text>
              </View>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

            {/* Friends tab */}
            {activeTab === 'friends' && (
              <>
                {loadingFriends ? (
                  <>
                    <SkeletonCard styles={styles} />
                    <SkeletonCard styles={styles} />
                    <SkeletonCard styles={styles} />
                  </>
                ) : friends.length === 0 ? (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIconWrap}>
                      <Ionicons name="people-outline" size={28} color={c.muted} />
                    </View>
                    <Text style={styles.emptyTitle}>No friends yet</Text>
                    <Text style={styles.emptyText}>
                      Search for a player by username above to send them a friend request
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.sectionLabel}>
                      {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'}
                    </Text>
                    {friends.map(({friendshipId, friend}) => (
                      <FriendCard
                        key={friendshipId}
                        friendshipId={friendshipId}
                        friend={friend}
                        styles={styles}
                        c={c}
                      />
                    ))}
                  </>
                )}
              </>
            )}

            {/* Requests tab */}
            {activeTab === 'requests' && (
              <>
                {loadingRequests ? (
                  <>
                    <SkeletonCard styles={styles} />
                    <SkeletonCard styles={styles} />
                  </>
                ) : requests.length === 0 ? (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIconWrap}>
                      <Ionicons name="mail-outline" size={28} color={c.muted} />
                    </View>
                    <Text style={styles.emptyTitle}>No pending requests</Text>
                    <Text style={styles.emptyText}>
                      Friend requests you receive will show up here
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.sectionLabel}>
                      {requests.length} Pending
                    </Text>
                    {requests.map(req => (
                      <RequestCard
                        key={req.friendshipId}
                        request={req}
                        responding={respondingIds.has(req.friendshipId)}
                        onRespond={(accept) => handleRespond(req.friendshipId, accept)}
                        styles={styles}
                        c={c}
                      />
                    ))}
                  </>
                )}
              </>
            )}

          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

// ── Search result card ────────────────────────────────────────────────────────

function ProfileCard({
  profile,
  sending,
  onAdd,
  styles,
  c,
}: {
  profile: ProfileResult;
  sending: boolean;
  onAdd: () => void;
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  const winPct = Math.round(profile.winRate * 100);
  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{profile.userName[0].toUpperCase()}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName} numberOfLines={1}>{profile.userName}</Text>
        <Text style={styles.cardSub}>{profile.gamesPlayed} games · {winPct}% win rate</Text>
      </View>
      <StatusBadge status={profile.friendshipStatus} sending={sending} onAdd={onAdd} styles={styles} c={c} />
    </View>
  );
}

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({
  status,
  sending,
  onAdd,
  styles,
  c,
}: {
  status: FriendshipStatus;
  sending: boolean;
  onAdd: () => void;
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  if (status === 'ACCEPTED') {
    return (
      <View style={[styles.pill, styles.pillFriends]}>
        <Ionicons name="checkmark" size={12} color={c.accent} />
        <Text style={[styles.pillText, styles.pillTextFriends]}>Friends</Text>
      </View>
    );
  }
  if (status === 'PENDING_SENT') {
    return (
      <View style={[styles.pill, styles.pillPending]}>
        <Ionicons name="hourglass-outline" size={12} color={c.muted} />
        <Text style={[styles.pillText, styles.pillTextPending]}>Pending</Text>
      </View>
    );
  }
  if (status === 'PENDING_RECEIVED') {
    return (
      <View style={[styles.pill, styles.pillReceived]}>
        <Ionicons name="person-add-outline" size={12} color={c.amber} />
        <Text style={[styles.pillText, styles.pillTextReceived]}>Respond</Text>
      </View>
    );
  }
  return (
    <Pressable
      style={[styles.pill, styles.pillAdd, sending && styles.pillDisabled]}
      onPress={onAdd}
      disabled={sending}>
      {sending
        ? <ActivityIndicator size="small" color={c.white} />
        : <>
            <Ionicons name="person-add-outline" size={12} color={c.white} />
            <Text style={[styles.pillText, styles.pillTextAdd]}>Add</Text>
          </>
      }
    </Pressable>
  );
}

// ── Friend card ───────────────────────────────────────────────────────────────

function FriendCard({
  friendshipId,
  friend,
  styles,
  c,
}: {
  friendshipId: number;
  friend: Friend['friend'];
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  const winPct = Math.round(friend.winRate * 100);
  return (
    <Pressable
      style={({pressed}) => [styles.card, pressed && styles.cardPressed]}
      onPress={() =>
        router.push(`/friend-profile?profileId=${friend.id}&friendshipId=${friendshipId}`)
      }>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{friend.userName[0].toUpperCase()}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName} numberOfLines={1}>{friend.userName}</Text>
        <Text style={styles.cardSub}>{friend.gamesPlayed} games · {winPct}% win rate</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.muted} />
    </Pressable>
  );
}

// ── Request card ──────────────────────────────────────────────────────────────

function RequestCard({
  request,
  responding,
  onRespond,
  styles,
  c,
}: {
  request: IncomingRequest;
  responding: boolean;
  onRespond: (accept: boolean) => void;
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  const winPct = Math.round(request.requester.winRate * 100);
  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{request.requester.userName[0].toUpperCase()}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName} numberOfLines={1}>{request.requester.userName}</Text>
        <Text style={styles.cardSub}>{request.requester.gamesPlayed} games · {winPct}% win rate</Text>
      </View>
      {responding ? (
        <ActivityIndicator color={c.accent} />
      ) : (
        <View style={styles.respondRow}>
          <Pressable
            style={[styles.respondBtn, styles.respondBtnAccept]}
            onPress={() => onRespond(true)}>
            <Ionicons name="checkmark" size={18} color={c.white} />
          </Pressable>
          <Pressable
            style={[styles.respondBtn, styles.respondBtnDecline]}
            onPress={() => onRespond(false)}>
            <Ionicons name="close" size={18} color={c.muted} />
          </Pressable>
        </View>
      )}
    </View>
  );
}
