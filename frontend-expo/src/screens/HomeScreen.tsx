import React, {useState, useEffect, useCallback, useRef, useMemo} from 'react';
import {
  Animated,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import MapView, {Marker, Region} from 'react-native-maps';
import {useColors} from '../theme';
import {makeStyles} from './styles/HomeScreenStyles';
import {useAuth} from '../context/AuthContext';
import {useLocation} from '../context/LocationContext';
import {useActiveSession} from '../context/ActiveSessionContext';
import {useSocket} from '../context/SocketContext';
import FilterSheet, {DEFAULT_FILTERS, Filters, hasActiveFilters} from '../components/HomeScreen/FilterSheet';
import GameDetailSheet, {SessionDetail} from '../components/HomeScreen/GameDetailSheet';
import HomeActiveCard from '../components/HomeScreen/HomeActiveCard';

const MIN_SKELETON_LOADING_MS = 1500;
const PIN_TRACKING_SETTLE_MS = 250;

// ── Types ────────────────────────────────────────────────────────────────────

type Session = {
  id: number;
  title: string;
  type: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  price: number;
  spotsAvailable: number;
  spotsFilled: number;
  startTime: string;
  host: {id: number; userName: string};
  participants: {profileId: number}[];
  visibility?: string;
};

type PendingInvite = {
  id: number;
  invitedBy: {id: number; userName: string};
  gameSession: {
    id: number;
    title: string;
    type: string;
    location: string;
    price: number;
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
  };
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️', poker: '🃏', chess: '♟️', mtg: '⚡',
  'd&d': '🐉', monopoly: '🎩', risk: '🌍',
};

const CARD_BG_COLORS = [
  '#fef3c7', '#dbeafe', '#f0fdf4', '#fce7f3', '#ede9fe', '#ecfdf5',
];

function getEmoji(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(GAME_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎲';
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function buildQuery(search: string, filters: Filters, city: string | null): string {
  const params = new URLSearchParams();
  const resolvedCity = filters.locationLabel.trim() || city;
  if (resolvedCity) params.set('city', resolvedCity);
  if (search.trim()) params.set('search', search.trim());
  if (filters.gameType.trim()) params.set('type', filters.gameType.trim());
  if (filters.priceMode === 'free') {
    params.set('maxPrice', '0');
  } else if (filters.priceMode === 'paid') {
    params.set('minPrice', '0.01');
  } else if (filters.priceMode === 'custom') {
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  }
  if (filters.availableOnly) params.set('availableOnly', 'true');
  if (filters.visibility !== 'all') params.set('visibility', filters.visibility);
  if (filters.timeSort === 'latest') params.set('timeSort', 'latest');
  if (filters.timeSort === 'custom') {
    if (filters.customFrom) params.set('customFrom', filters.customFrom.toISOString());
    if (filters.customTo) params.set('customTo', filters.customTo.toISOString());
  }
  return params.toString();
}

// ── Map pin positions (fractional x/y within the map area) ──────────────────

// ── SkeletonCard ─────────────────────────────────────────────────────────────

function SkeletonCard() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 0.9, duration: 600, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.4, duration: 600, useNativeDriver: true}),
      ]),
    ).start();
  }, [opacity]);

  return (
    <Animated.View style={[styles.skeletonCard, {opacity}]}>
      <View style={styles.skeletonImageArea} />
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonMetaRow}>
        <View style={styles.skeletonMetaItem1} />
        <View style={styles.skeletonMetaItem2} />
      </View>
    </Animated.View>
  );
}

// ── GameCard ─────────────────────────────────────────────────────────────────

interface GameCardProps {
  session: Session;
  blocked: boolean;
  onPress: () => void;
}

function GameCard({session: s, blocked, onPress}: GameCardProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const emoji = getEmoji(s.type);
  const isFree = s.price === 0;
  const bgColor = CARD_BG_COLORS[s.id % CARD_BG_COLORS.length];
  const hostInitial = s.host.userName[0]?.toUpperCase() ?? '?';

  return (
    <Pressable
      style={({pressed}) => [
        styles.gameCard,
        blocked && styles.gameCardBlocked,
        pressed && !blocked && styles.gameCardPressed,
      ]}
      onPress={blocked ? undefined : onPress}>

      <View style={[styles.gameImageArea, {backgroundColor: bgColor}]}>
        <Text style={styles.gameImageEmoji}>{emoji}</Text>

        <View style={styles.imageBadgesTop}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{s.type}</Text>
          </View>
          {s.visibility && s.visibility !== 'PUBLIC' && (
            <View style={styles.visibilityBadge}>
              <Ionicons name="shield-outline" size={11} color="#ffffff" />
              <Text style={styles.visibilityBadgeText}>
                {s.visibility === 'FRIENDS_ONLY' ? 'Friends' : 'Invite'}
              </Text>
            </View>
          )}
        </View>

        {isFree ? (
          <View style={styles.priceBadgeFree}>
            <Text style={styles.priceBadgeFreeText}>Free Entry</Text>
          </View>
        ) : (
          <View style={styles.priceBadgePaid}>
            <Text style={styles.priceBadgePaidText}>${s.price} Entry</Text>
          </View>
        )}

        <View style={styles.imageGradientBar}>
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 70,
              backgroundColor: 'rgba(0,0,0,0.55)',
            }}
          />
          <View style={styles.hostRow}>
            <View style={styles.hostAvatar}>
              <Text style={styles.hostAvatarText}>{hostInitial}</Text>
            </View>
            <Text style={styles.hostByText}>By {s.host.userName}</Text>
          </View>
          <View style={styles.spotsChip}>
            <Ionicons name="people" size={11} color="rgba(251,146,60,1)" />
            <Text style={styles.spotsChipText}>
              {s.spotsFilled}/{s.spotsAvailable}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.gameCardTitle} numberOfLines={1}>
        {s.title}
      </Text>
      <View style={styles.gameCardMeta}>
        <View style={styles.gameCardMetaItem}>
          <Ionicons name="calendar-outline" size={13} color={c.muted} />
          <Text style={styles.gameCardMetaText}>{formatTime(s.startTime)}</Text>
        </View>
        <View style={[styles.gameCardMetaItem, {flex: 1, minWidth: 0}]}>
          <Ionicons name="location-outline" size={13} color={c.muted} />
          <Text style={styles.gameCardMetaText} numberOfLines={1}>
            {s.location}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function InviteCard({
  invites,
  responding,
  onAccept,
  onDecline,
  onDeclineAll,
}: {
  invites: PendingInvite[];
  responding: boolean;
  onAccept: (inviteId: number) => void;
  onDecline: (inviteId: number) => void;
  onDeclineAll: () => void;
}) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const invite = invites[0];
  if (!invite) return null;
  const session = invite.gameSession;
  const moreCount = invites.length - 1;

  return (
    <View style={styles.inviteCard}>
      <View style={styles.inviteHeader}>
        <View style={styles.inviteIconWrap}>
          <Ionicons name="mail-unread-outline" size={18} color={c.accent} />
        </View>
        <View style={styles.inviteHeaderText}>
          <Text style={styles.inviteLabel}>Invite</Text>
          <Text style={styles.inviteTitle} numberOfLines={1}>{session.title}</Text>
        </View>
        {moreCount > 0 && (
          <View style={styles.inviteCountBadge}>
            <Text style={styles.inviteCountText}>+{moreCount}</Text>
          </View>
        )}
      </View>

      <View style={styles.inviteMeta}>
        <View style={styles.inviteMetaItem}>
          <Ionicons name="person-outline" size={13} color={c.muted} />
          <Text style={styles.inviteMetaText}>{invite.invitedBy.userName}</Text>
        </View>
        <View style={styles.inviteMetaItem}>
          <Ionicons name="calendar-outline" size={13} color={c.muted} />
          <Text style={styles.inviteMetaText}>{formatTime(session.startTime)}</Text>
        </View>
      </View>

      <View style={styles.inviteMeta}>
        <View style={styles.inviteMetaItem}>
          <Ionicons name="game-controller-outline" size={13} color={c.muted} />
          <Text style={styles.inviteMetaText}>{session.type}</Text>
        </View>
        <View style={styles.inviteMetaItem}>
          <Ionicons name="people-outline" size={13} color={c.muted} />
          <Text style={styles.inviteMetaText}>
            {session.spotsFilled}/{session.spotsAvailable}
          </Text>
        </View>
      </View>

      <View style={styles.inviteActions}>
        <Pressable
          style={[styles.inviteSecondaryBtn, responding && styles.inviteBtnDisabled]}
          disabled={responding}
          onPress={() => onDecline(invite.id)}>
          <Text style={styles.inviteSecondaryText}>Decline</Text>
        </Pressable>
        {moreCount > 0 && (
          <Pressable
            style={[styles.inviteSecondaryBtn, responding && styles.inviteBtnDisabled]}
            disabled={responding}
            onPress={onDeclineAll}>
            <Text style={styles.inviteSecondaryText}>Decline All</Text>
          </Pressable>
        )}
        <Pressable
          style={[styles.invitePrimaryBtn, responding && styles.inviteBtnDisabled]}
          disabled={responding}
          onPress={() => onAccept(invite.id)}>
          <Text style={styles.invitePrimaryText}>Accept</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ── MapView (simulated) ──────────────────────────────────────────────────────

interface MapViewProps {
  sessions: Session[];
  loading: boolean;
  selectedId: number | null;
  userCoords: {lat: number; lng: number} | null;
  onSelectPin: (s: Session | null) => void;
  onOpenDetail: (s: Session) => void;
}

type DiscoveryMapPinProps = {
  session: Session;
  isSelected: boolean;
  styles: ReturnType<typeof makeStyles>;
  onSelectPin: (s: Session) => void;
};

const DiscoveryMapPin = React.memo(function DiscoveryMapPin({
  session,
  isSelected,
  styles,
  onSelectPin,
}: DiscoveryMapPinProps) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const priceLabel = session.price === 0 ? 'Free' : `$${session.price}`;
  const coordinate = useMemo(
    () => ({latitude: session.latitude!, longitude: session.longitude!}),
    [session.latitude, session.longitude],
  );

  useEffect(() => {
    setTracksViewChanges(true);
    const timeout = setTimeout(() => setTracksViewChanges(false), PIN_TRACKING_SETTLE_MS);
    return () => clearTimeout(timeout);
  }, [isSelected, priceLabel, styles]);

  return (
    <Marker
      key={session.id}
      identifier={`game-${session.id}`}
      tappable
      anchor={{x: 0.5, y: 1}}
      zIndex={isSelected ? 10 : 1}
      tracksViewChanges={tracksViewChanges}
      coordinate={coordinate}
      onPress={(event) => {
        event.stopPropagation?.();
        onSelectPin(session);
      }}>
      <View style={styles.mapPin}>
        <View style={[styles.mapGamePin, isSelected && styles.mapGamePinSelected]}>
          <Text style={[styles.mapGamePinText, isSelected && styles.mapGamePinTextSelected]}>
            {priceLabel}
          </Text>
        </View>
        <View
          style={[
            styles.mapPinArrow,
            isSelected ? styles.mapPinArrowSelected : styles.mapPinArrowUnselected,
          ]}
        />
      </View>
    </Marker>
  );
});

function DiscoveryMapView({sessions, loading, selectedId, userCoords, onSelectPin, onOpenDetail}: MapViewProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const mappedSessions = sessions.filter(
    s => typeof s.latitude === 'number' && Number.isFinite(s.latitude) &&
      typeof s.longitude === 'number' && Number.isFinite(s.longitude),
  );
  const selectedSession = sessions.find(s => s.id === selectedId) ?? null;
  const firstSession = mappedSessions[0];
  const initialRegion: Region = {
    latitude: firstSession?.latitude ?? userCoords?.lat ?? 37.7749,
    longitude: firstSession?.longitude ?? userCoords?.lng ?? -122.4194,
    latitudeDelta: 0.12,
    longitudeDelta: 0.12,
  };

  const handleMapPress = (event: any) => {
    if (event?.nativeEvent?.action === 'marker-press') return;
    onSelectPin(null);
  };

  return (
    <View style={styles.mapContainer}>
      {loading ? (
        <MapLoadingPlaceholder />
      ) : (
        <>
          <MapView
            style={styles.nativeMap}
            initialRegion={initialRegion}
            showsUserLocation={!!userCoords}
            showsMyLocationButton
            onPress={handleMapPress}>
            {mappedSessions.map((s) => (
              <DiscoveryMapPin
                key={s.id}
                session={s}
                isSelected={s.id === selectedId}
                styles={styles}
                onSelectPin={onSelectPin}
              />
            ))}
          </MapView>

          {mappedSessions.length === 0 && (
            <View style={styles.mapEmptyOverlay}>
              <Ionicons name="location-outline" size={28} color={c.muted} />
              <Text style={styles.mapEmptyText}>No mapped games found.</Text>
            </View>
          )}

          {selectedSession && (
            <View style={styles.mapMiniCard}>
              <Text style={styles.mapMiniEmoji}>{getEmoji(selectedSession.type)}</Text>
              <View style={styles.mapMiniInfo}>
                <Text style={styles.mapMiniTitle} numberOfLines={1}>
                  {selectedSession.title}
                </Text>
                <Text style={styles.mapMiniLocation} numberOfLines={1}>
                  {selectedSession.location}
                </Text>
                <View style={styles.mapMiniMeta}>
                  <Text style={styles.mapMiniTime}>
                    {formatTime(selectedSession.startTime)}
                  </Text>
                  <Text style={styles.mapMiniSpots}>
                    {selectedSession.spotsFilled}/{selectedSession.spotsAvailable} spots
                  </Text>
                </View>
              </View>
              <Pressable
                style={({pressed}) => [styles.mapMiniArrowBtn, pressed && {opacity: 0.8}]}
                onPress={() => onOpenDetail(selectedSession)}>
                <Ionicons name="arrow-forward" size={18} color="#ffffff" />
              </Pressable>
            </View>
          )}
        </>
      )}
    </View>
  );
}

function MapLoadingPlaceholder() {
  const c = useColors();
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 0.85, duration: 700, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.4, duration: 700, useNativeDriver: true}),
      ]),
    ).start();
  }, [opacity]);
  return (
    <Animated.View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.bg2,
        opacity,
      }}>
      <Ionicons name="map-outline" size={48} color={c.muted} />
    </Animated.View>
  );
}

// ── HomeScreen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const {profile, token} = useAuth();
  const {city, coords} = useLocation();
  const {activeSession: myActiveSession, refresh: refreshActiveSession} = useActiveSession();
  const {socket} = useSocket();
  const isInGame = myActiveSession !== null;
  const router = useRouter();

  const handleActiveCardPress = () => {
    const s = myActiveSession;
    if (!s) return;
    if (s.session.status === 'CLOSED') {
      if (s.role === 'host') {
        router.push(s.session.gameResult ? '/result-status' : '/log-result');
      } else {
        router.push(s.session.gameResult ? '/confirm-result' : '/game-detail');
      }
    } else {
      router.push('/game-detail');
    }
  };

  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const userName = profile?.userName;
  const initial = userName ? userName[0].toUpperCase() : 'U';

  // ── State ────────────────────────────────────────────────────────────────
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionDetail | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapSelectedId, setMapSelectedId] = useState<number | null>(null);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [respondingInvite, setRespondingInvite] = useState(false);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const searchPending = search !== debouncedSearch;
  const filtersActive = hasActiveFilters(filters) || search.trim().length > 0;

  // ── Debounce search ──────────────────────────────────────────────────────
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedSearch(search), 400);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [search]);

  // ── Fetch sessions ───────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const {signal} = abortRef.current;

    setLoading(true);
    setError(null);
    const fetchStart = Date.now();
    try {
      const qs = buildQuery(debouncedSearch, filters, city);
      const res = await fetch(`${apiUrl}/api/sessions${qs ? `?${qs}` : ''}`, {
        headers: {Authorization: `Bearer ${token}`},
        signal,
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || 'Failed to load sessions');
      }
      const json = await res.json();
      setSessions(json.sessions ?? []);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setError(e.message || 'Unknown error');
    } finally {
      if (!signal.aborted) {
        const elapsed = Date.now() - fetchStart;
        const remaining = Math.max(0, MIN_SKELETON_LOADING_MS - elapsed);
        setTimeout(() => setLoading(false), remaining);
      }
    }
  }, [apiUrl, token, debouncedSearch, filters, city]);

  const fetchInvites = useCallback(async () => {
    if (!token) {
      setPendingInvites([]);
      return;
    }
    try {
      const res = await fetch(`${apiUrl}/api/invites`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json();
      setPendingInvites(res.ok ? json.invites ?? [] : []);
    } catch {
      setPendingInvites([]);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useFocusEffect(
    useCallback(() => {
      fetchSessions();
      fetchInvites();
    }, [fetchSessions, fetchInvites]),
  );

  useEffect(() => {
    if (!socket) return;
    const onInviteReceived = () => fetchInvites();
    socket.on('invite-received', onInviteReceived);
    return () => {
      socket.off('invite-received', onInviteReceived);
    };
  }, [socket, fetchInvites]);

  const respondToInvite = async (inviteId: number, action: 'ACCEPT' | 'DECLINE') => {
    setRespondingInvite(true);
    try {
      const res = await fetch(`${apiUrl}/api/invites/${inviteId}`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({action}),
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Error', json?.message || 'Could not update invite');
        return;
      }
      await fetchInvites();
      await fetchSessions();
      await refreshActiveSession();
      if (action === 'ACCEPT') router.push('/game-detail');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not update invite');
    } finally {
      setRespondingInvite(false);
    }
  };

  const declineAllInvites = async () => {
    setRespondingInvite(true);
    try {
      const res = await fetch(`${apiUrl}/api/invites/decline-all`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        Alert.alert('Error', json?.message || 'Could not decline invites');
        return;
      }
      await fetchInvites();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not decline invites');
    } finally {
      setRespondingInvite(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerLocationLabel}>Location</Text>
          <View style={styles.headerCityRow}>
            <Ionicons name="location" size={16} color={c.accent} />
            <Text style={styles.headerCity}>{city ?? 'Nearby'}</Text>
          </View>
        </View>
        <Pressable
          style={({pressed}) => [styles.avatarBtn, pressed && {opacity: 0.8}]}
          onPress={() => router.push('/profile')}>
          <Text style={styles.avatarText}>{initial}</Text>
        </Pressable>
      </View>

      {/* ── Active game banner ──────────────────────────────────────────── */}
      {myActiveSession && (
        <HomeActiveCard
          activeSession={myActiveSession}
          onPress={handleActiveCardPress}
        />
      )}

      {!myActiveSession && pendingInvites.length > 0 && (
        <InviteCard
          invites={pendingInvites}
          responding={respondingInvite}
          onAccept={(inviteId) => respondToInvite(inviteId, 'ACCEPT')}
          onDecline={(inviteId) => respondToInvite(inviteId, 'DECLINE')}
          onDeclineAll={declineAllInvites}
        />
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ── Search + Filter ─────────────────────────────────────────── */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons
              name="search"
              size={18}
              color={c.muted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder={city ? `Find games in ${city}…` : 'Find games nearby…'}
              placeholderTextColor={c.muted}
              value={search}
              onChangeText={setSearch}
            />
            {searchPending && (
              <Ionicons
                name="time-outline"
                size={16}
                color={c.accent}
                style={styles.searchSpinner}
              />
            )}
          </View>
          <Pressable
            style={({pressed}) => [
              styles.filterBtn,
              filtersActive && styles.filterBtnOn,
              pressed && {opacity: 0.75},
            ]}
            onPress={() => setShowFilters(true)}>
            <Ionicons
              name="options-outline"
              size={20}
              color={filtersActive ? c.accent : c.text2}
            />
            {filtersActive && <View style={styles.filterDot} />}
          </Pressable>
        </View>

        {/* ── List / Map toggle ───────────────────────────────────────── */}
        <View style={styles.toggleWrap}>
          <Pressable
            style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
            onPress={() => setViewMode('list')}>
            <Ionicons
              name="list"
              size={18}
              color={viewMode === 'list' ? c.text : c.muted}
            />
            <Text
              style={[
                styles.toggleBtnText,
                viewMode === 'list' && styles.toggleBtnTextActive,
              ]}>
              List
            </Text>
          </Pressable>
          <Pressable
            style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
            onPress={() => setViewMode('map')}>
            <Ionicons
              name="map-outline"
              size={18}
              color={viewMode === 'map' ? c.text : c.muted}
            />
            <Text
              style={[
                styles.toggleBtnText,
                viewMode === 'map' && styles.toggleBtnTextActive,
              ]}>
              Map
            </Text>
          </Pressable>
        </View>

        {/* ── Section heading ─────────────────────────────────────────── */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>
            {viewMode === 'list' ? 'Upcoming Sessions' : 'Nearby Games'}
          </Text>
          {!loading && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {sessions.length} Found
              </Text>
            </View>
          )}
        </View>

        {/* ── List View ───────────────────────────────────────────────── */}
        {viewMode === 'list' && (
          <View style={styles.gameList}>
            {loading && (
              <>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </>
            )}
            {!loading && error && (
              <Text style={styles.emptyText}>{error}</Text>
            )}
            {!loading && !error && sessions.length === 0 && (
              <Text style={styles.emptyText}>No games found nearby.</Text>
            )}
            {!loading &&
              !error &&
              sessions.map((s) => (
                <GameCard
                  key={s.id}
                  session={s}
                  blocked={isInGame}
                  onPress={() => setSelectedSession(s)}
                />
              ))}
          </View>
        )}

        {/* ── Map View ────────────────────────────────────────────────── */}
        {viewMode === 'map' && (
          <DiscoveryMapView
            sessions={sessions}
            loading={loading}
            selectedId={mapSelectedId}
            userCoords={coords}
            onSelectPin={(s) => setMapSelectedId(s?.id ?? null)}
            onOpenDetail={(s) => setSelectedSession(s)}
          />
        )}
      </ScrollView>

      {/* ── Sheets ─────────────────────────────────────────────────────── */}
      <FilterSheet
        visible={showFilters}
        filters={filters}
        onClose={() => setShowFilters(false)}
        onApply={(f) => {
          setFilters(f);
          setShowFilters(false);
        }}
      />

      <GameDetailSheet
        visible={selectedSession !== null}
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
        onJoined={() => {
          setSelectedSession(null);
          fetchSessions();
          refreshActiveSession();
        }}
        apiUrl={apiUrl ?? ''}
        token={token ?? ''}
        joinDisabled={isInGame}
        joinDisabledMessage="You must leave your current game before joining another."
      />
    </SafeAreaView>
  );
}
