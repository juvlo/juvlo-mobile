import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';
import {colors, fonts, fontSizes, spacing, radii} from '../theme';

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

// ── Screen ────────────────────────────────────────────────────────────────────

export default function FriendsScreen() {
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
  const [removingIds, setRemovingIds] = useState<Set<number>>(new Set());
  const [blockingIds, setBlockingIds] = useState<Set<number>>(new Set());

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
      setSendingIds(prev => { const next = new Set(prev); next.delete(addresseeId); return next; });
    }
  };

  // ── Requests ────────────────────────────────────────────────────────────────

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

  useEffect(() => {
    fetchFriends();
    fetchRequests();
  }, [fetchFriends, fetchRequests]);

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
      setRespondingIds(prev => { const next = new Set(prev); next.delete(friendshipId); return next; });
    }
  };

  const handleRemove = async (friendshipId: number) => {
    setRemovingIds(prev => new Set(prev).add(friendshipId));
    try {
      const res = await fetch(`${apiUrl}/api/friendship/${friendshipId}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      if (!res.ok) { Alert.alert('Error', json.message); return; }
      setFriends(prev => prev.filter(f => f.friendshipId !== friendshipId));
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setRemovingIds(prev => { const next = new Set(prev); next.delete(friendshipId); return next; });
    }
  };

  const handleBlock = async (friendshipId: number) => {
    setBlockingIds(prev => new Set(prev).add(friendshipId));
    try {
      const res = await fetch(`${apiUrl}/api/friendship/${friendshipId}/block`, {
        method: 'PATCH',
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      if (!res.ok) { Alert.alert('Error', json.message); return; }
      setFriends(prev => prev.filter(f => f.friendshipId !== friendshipId));
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setBlockingIds(prev => { const next = new Set(prev); next.delete(friendshipId); return next; });
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  const showResults = query.trim().length >= 2;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by username…"
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          {searching && (
            <ActivityIndicator size="small" color={colors.muted} style={styles.searchSpinner} />
          )}
        </View>
      </View>

      {showResults ? (
        /* ── Search results ── */
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {!searching && searched && results.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="person-outline" size={40} color={colors.muted} />
              <Text style={styles.emptyText}>No players found for "{query.trim()}"</Text>
            </View>
          )}
          {results.map(profile => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              sending={sendingIds.has(profile.id)}
              onAdd={() => handleAdd(profile.id)}
            />
          ))}
        </ScrollView>
      ) : (
        /* ── Tabs ── */
        <>
          <View style={styles.tabBar}>
            <Pressable
              style={[styles.tab, activeTab === 'friends' && styles.tabActive]}
              onPress={() => setActiveTab('friends')}>
              <Text style={[styles.tabLabel, activeTab === 'friends' && styles.tabLabelActive]}>
                Friends
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tab, activeTab === 'requests' && styles.tabActive]}
              onPress={() => setActiveTab('requests')}>
              <Text style={[styles.tabLabel, activeTab === 'requests' && styles.tabLabelActive]}>
                Requests
              </Text>
              {requests.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{requests.length}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            {activeTab === 'friends' && (
              <>
                {loadingFriends && (
                  <ActivityIndicator style={styles.loader} color={colors.accent} />
                )}
                {!loadingFriends && friends.length === 0 && (
                  <View style={styles.emptyState}>
                    <Ionicons name="people-outline" size={40} color={colors.muted} />
                    <Text style={styles.emptyText}>No friends yet — search for a player by username to add them</Text>
                  </View>
                )}
                {friends.map(({friendshipId, friend}) => (
                  <FriendCard
                    key={friendshipId}
                    friendshipId={friendshipId}
                    friend={friend}
                    removing={removingIds.has(friendshipId)}
                    blocking={blockingIds.has(friendshipId)}
                    onRemove={() => handleRemove(friendshipId)}
                    onBlock={() => handleBlock(friendshipId)}
                  />
                ))}
              </>
            )}

            {activeTab === 'requests' && (
              <>
                {loadingRequests && (
                  <ActivityIndicator style={styles.loader} color={colors.accent} />
                )}
                {!loadingRequests && requests.length === 0 && (
                  <View style={styles.emptyState}>
                    <Ionicons name="mail-outline" size={40} color={colors.muted} />
                    <Text style={styles.emptyText}>No pending friend requests</Text>
                  </View>
                )}
                {requests.map(req => (
                  <RequestCard
                    key={req.friendshipId}
                    request={req}
                    responding={respondingIds.has(req.friendshipId)}
                    onRespond={(accept) => handleRespond(req.friendshipId, accept)}
                  />
                ))}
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
}: {
  profile: ProfileResult;
  sending: boolean;
  onAdd: () => void;
}) {
  const winPct = Math.round(profile.winRate * 100);
  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{profile.userName[0].toUpperCase()}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{profile.userName}</Text>
        <Text style={styles.cardSub}>{profile.gamesPlayed} games · {winPct}% win rate</Text>
      </View>
      <StatusBadge status={profile.friendshipStatus} sending={sending} onAdd={onAdd} />
    </View>
  );
}

function StatusBadge({
  status,
  sending,
  onAdd,
}: {
  status: FriendshipStatus;
  sending: boolean;
  onAdd: () => void;
}) {
  if (status === 'ACCEPTED') {
    return (
      <View style={[styles.pill, styles.pillFriends]}>
        <Ionicons name="checkmark" size={13} color={colors.accent} />
        <Text style={[styles.pillText, styles.pillTextFriends]}>Friends</Text>
      </View>
    );
  }
  if (status === 'PENDING_SENT') {
    return (
      <View style={[styles.pill, styles.pillPending]}>
        <Ionicons name="hourglass-outline" size={13} color={colors.muted} />
        <Text style={[styles.pillText, styles.pillTextPending]}>Pending</Text>
      </View>
    );
  }
  if (status === 'PENDING_RECEIVED') {
    return (
      <View style={[styles.pill, styles.pillReceived]}>
        <Ionicons name="person-add-outline" size={13} color={colors.accentDark} />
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
        ? <ActivityIndicator size="small" color={colors.white} />
        : <>
            <Ionicons name="person-add-outline" size={13} color={colors.white} />
            <Text style={[styles.pillText, styles.pillTextAdd]}>Add</Text>
          </>
      }
    </Pressable>
  );
}

// ── Friend card ───────────────────────────────────────────────────────────────

const ACTION_WIDTH = 144; // two 72-wide buttons

function FriendCard({
  friend,
  removing,
  blocking,
  onRemove,
  onBlock,
}: {
  friend: Friend['friend'];
  friendshipId: number;
  removing: boolean;
  blocking: boolean;
  onRemove: () => void;
  onBlock: () => void;
}) {
  const winPct = Math.round(friend.winRate * 100);
  const translateX = useRef(new Animated.Value(0)).current;
  const open = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const next = Math.max(-ACTION_WIDTH, Math.min(0, (open.current ? -ACTION_WIDTH : 0) + g.dx));
        translateX.setValue(next);
      },
      onPanResponderRelease: (_, g) => {
        const shouldOpen = open.current ? g.dx > -ACTION_WIDTH / 2 === false : g.dx < -ACTION_WIDTH / 2;
        open.current = shouldOpen;
        Animated.spring(translateX, {
          toValue: shouldOpen ? -ACTION_WIDTH : 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  const close = () => {
    open.current = false;
    Animated.spring(translateX, {toValue: 0, useNativeDriver: true}).start();
  };

  return (
    <View style={styles.swipeContainer}>
      {/* Action buttons sit behind the card */}
      <View style={styles.swipeActions}>
        <Pressable
          style={[styles.swipeBtn, styles.swipeBtnBlock]}
          onPress={() => { close(); onBlock(); }}
          disabled={blocking}>
          {blocking
            ? <ActivityIndicator size="small" color={colors.white} />
            : <Ionicons name="ban-outline" size={18} color={colors.white} />
          }
          <Text style={styles.swipeBtnText}>Block</Text>
        </Pressable>
        <Pressable
          style={[styles.swipeBtn, styles.swipeBtnRemove]}
          onPress={() => { close(); onRemove(); }}
          disabled={removing}>
          {removing
            ? <ActivityIndicator size="small" color={colors.white} />
            : <Ionicons name="person-remove-outline" size={18} color={colors.white} />
          }
          <Text style={styles.swipeBtnText}>Remove</Text>
        </Pressable>
      </View>

      {/* Card slides left to reveal the buttons */}
      <Animated.View style={{transform: [{translateX}]}} {...panResponder.panHandlers}>
        <View style={[styles.card, {marginBottom: 0}]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{friend.userName[0].toUpperCase()}</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{friend.userName}</Text>
            <Text style={styles.cardSub}>{friend.gamesPlayed} games · {winPct}% win rate</Text>
          </View>
          <View style={[styles.pill, styles.pillFriends]}>
            <Ionicons name="checkmark" size={13} color={colors.accent} />
            <Text style={[styles.pillText, styles.pillTextFriends]}>Friends</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

// ── Incoming request card ─────────────────────────────────────────────────────

function RequestCard({
  request,
  responding,
  onRespond,
}: {
  request: IncomingRequest;
  responding: boolean;
  onRespond: (accept: boolean) => void;
}) {
  const winPct = Math.round(request.requester.winRate * 100);
  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{request.requester.userName[0].toUpperCase()}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{request.requester.userName}</Text>
        <Text style={styles.cardSub}>
          {request.requester.gamesPlayed} games · {winPct}% win rate
        </Text>
      </View>
      {responding ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <View style={styles.respondRow}>
          <Pressable
            style={[styles.respondBtn, styles.respondBtnAccept]}
            onPress={() => onRespond(true)}>
            <Ionicons name="checkmark" size={16} color={colors.white} />
          </Pressable>
          <Pressable
            style={[styles.respondBtn, styles.respondBtnDecline]}
            onPress={() => onRespond(false)}>
            <Ionicons name="close" size={16} color={colors.red} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.bg},
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: {fontFamily: fonts.serif, fontSize: fontSizes.title, color: colors.accentDark},

  searchRow: {paddingHorizontal: spacing.lg, paddingVertical: spacing.sm},
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchIcon: {marginRight: spacing.sm},
  searchInput: {flex: 1, fontSize: fontSizes.md, color: colors.text, height: '100%'},
  searchSpinner: {marginLeft: spacing.sm},

  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginHorizontal: spacing.lg,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: -1,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {borderBottomColor: colors.accent},
  tabLabel: {fontSize: fontSizes.sm, fontWeight: '600', color: colors.muted},
  tabLabelActive: {color: colors.accent},
  badge: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {fontSize: 10, fontWeight: '700', color: colors.white},

  scroll: {paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.huge},
  loader: {marginTop: spacing.xl},
  emptyState: {alignItems: 'center', paddingTop: spacing.huge, gap: spacing.md},
  emptyText: {fontSize: fontSizes.md, color: colors.muted, textAlign: 'center', maxWidth: 260},

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {fontSize: fontSizes.lg, fontWeight: '700', color: colors.accent},
  cardInfo: {flex: 1},
  cardName: {fontSize: fontSizes.md, fontWeight: '600', color: colors.text},
  cardSub: {fontSize: fontSizes.sm, color: colors.muted, marginTop: 2},

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  pillText: {fontSize: fontSizes.xs, fontWeight: '700'},
  pillAdd: {backgroundColor: colors.accent},
  pillTextAdd: {color: colors.white},
  pillDisabled: {opacity: 0.5},
  pillFriends: {backgroundColor: colors.accentLight},
  pillTextFriends: {color: colors.accent},
  pillPending: {backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border},
  pillTextPending: {color: colors.muted},
  pillReceived: {backgroundColor: '#fef9ec', borderWidth: 1, borderColor: colors.amber},
  pillTextReceived: {color: colors.accentDark},

  swipeContainer: {marginBottom: spacing.sm, overflow: 'hidden', borderRadius: radii.xl},
  swipeActions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    width: ACTION_WIDTH,
  },
  swipeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeBtnBlock: {backgroundColor: colors.text2},
  swipeBtnRemove: {backgroundColor: colors.red},
  swipeBtnText: {fontSize: fontSizes.xs, fontWeight: '700', color: colors.white},

  respondRow: {flexDirection: 'row', gap: spacing.sm},
  respondBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  respondBtnAccept: {backgroundColor: colors.accent},
  respondBtnDecline: {borderWidth: 1.5, borderColor: colors.red},
});
