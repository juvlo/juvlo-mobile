import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../theme';
import {styles} from './styles/HomeScreenStyles';
import {useAuth} from '../context/AuthContext';
import {useLocation} from '../context/LocationContext';
import {useActiveSession} from '../context/ActiveSessionContext';
import FilterSheet, {DEFAULT_FILTERS, Filters, hasActiveFilters} from '../components/HomeScreen/FilterSheet';
import GameDetailSheet, {SessionDetail} from '../components/HomeScreen/GameDetailSheet';
import HomeActiveCard from '../components/HomeScreen/HomeActiveCard';

type Session = {
  id: number;
  title: string;
  type: string;
  location: string;
  status: string;
  price: number;
  spotsAvailable: number;
  spotsFilled: number;
  startTime: string;
  host: {id: number; userName: string};
  participants: {profileId: number}[];
};

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️', poker: '🃏', chess: '♟️', mtg: '⚡',
  'd&d': '🐉', monopoly: '🎩', risk: '🌍',
};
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

export default function HomeScreen() {
  const {profile, token} = useAuth();
  const {city} = useLocation();
  const {activeSession: myActiveSession, refresh: refreshActiveSession} = useActiveSession();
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

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  // The session currently selected for the detail / reserve sheet
  const [selectedSession, setSelectedSession] = useState<SessionDetail | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const searchPending = search !== debouncedSearch;
  const filtersActive = hasActiveFilters(filters) || search.trim().length > 0;

  // Debounce search — 400 ms after the user stops typing
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedSearch(search), 400);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [search]);

  const fetchSessions = useCallback(async () => {
    // Cancel any previous in-flight request so stale results never overwrite fresh ones
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const {signal} = abortRef.current;

    setLoading(true);
    setError(null);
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
      if (!signal.aborted) setLoading(false);
    }
  }, [apiUrl, token, debouncedSearch, filters, city]);

  // Refetch when filters/search/coords change
  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Refetch every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchSessions();
    }, [fetchSessions]),
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>
          Board Game <Text style={styles.logoAccent}>Nights</Text>
        </Text>
        <Pressable style={styles.avatarBtn} onPress={() => router.push('/profile')}>
          <Text style={styles.avatarText}>{initial}</Text>
        </Pressable>
      </View>

      {/* Current game banner — pinned below header, outside scroll */}
      {myActiveSession && (
        <HomeActiveCard
          activeSession={myActiveSession}
          onPress={handleActiveCardPress}
        />
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>Upcoming Games</Text>
        <Text style={styles.screenSub}>
          📍 {city ?? 'Nearby'} · {loading ? '…' : `${sessions.length} open`}
        </Text>

        {/* Search + Filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={15} color={colors.muted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={city ? `Search games in ${city}…` : 'Search game or host…'}
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
            />
            {searchPending && (
              <ActivityIndicator
                size="small"
                color={colors.accent}
                style={styles.searchSpinner}
              />
            )}
          </View>
          <Pressable
            style={[styles.filterBtn, filtersActive && styles.filterBtnOn]}
            onPress={() => setShowFilters(true)}>
            <Ionicons
              name="options-outline"
              size={18}
              color={filtersActive ? colors.accent : colors.text2}
            />
            {filtersActive && <View style={styles.filterDot} />}
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Open Games</Text>

        <View style={styles.gameList}>
          {loading && (
            <ActivityIndicator color={colors.accent} style={{paddingVertical: 32}} />
          )}
          {!loading && error && (
            <Text style={styles.emptyText}>{error}</Text>
          )}
          {!loading && !error && sessions.length === 0 && (
            <Text style={styles.emptyText}>No games found nearby.</Text>
          )}
          {!loading && !error && sessions.map((s) => {
            const isFull = s.spotsFilled >= s.spotsAvailable;
            // Disable all interactions on this card if the user is already in a game
            const blocked = isInGame;
            return (
              // Card is only tappable when the user is not already in a game
              <Pressable
                key={s.id}
                style={[styles.gameCard, blocked && styles.gameCardBlocked]}
                onPress={blocked ? undefined : () => setSelectedSession(s)}>
                <View style={styles.gameCardTop}>
                  <Text style={styles.gameEmoji}>{getEmoji(s.type)}</Text>
                  <View style={styles.gameInfo}>
                    <Text style={styles.gameName}>{s.title}</Text>
                    <Text style={styles.gameSub}>
                      By {s.host.userName} · {s.location}
                    </Text>
                  </View>
                  <View style={styles.gameRight}>
                    <Text style={styles.gameTime}>{formatTime(s.startTime)}</Text>
                  </View>
                </View>

                <View style={styles.gameBot}>
                  <View style={styles.pipsRow}>
                    <View style={styles.pips}>
                      {Array.from({length: Math.min(s.spotsAvailable, 8)}).map((_, i) => (
                        <View key={i} style={i < s.spotsFilled ? styles.pipOn : styles.pipOff} />
                      ))}
                    </View>
                    <Text style={styles.pipLabel}>{s.spotsFilled}/{s.spotsAvailable}</Text>
                  </View>

                  <View style={styles.botRight}>
                    {s.price > 0 ? (
                      <View style={styles.priceTagPaid}>
                        <Text style={styles.priceTagPaidText}>${s.price}/person</Text>
                      </View>
                    ) : (
                      <View style={styles.priceTagFree}>
                        <Text style={styles.priceTagFreeText}>Free</Text>
                      </View>
                    )}
                    {/* Button is non-interactive when user is already in a game or when session is full */}
                    <Pressable
                      style={[
                        styles.reserveBtn,
                        (isFull || blocked) && styles.reserveBtnFull,
                      ]}
                      disabled={blocked}
                      onPress={blocked ? undefined : (e) => {
                        e.stopPropagation();
                        setSelectedSession(s);
                      }}>
                      <Text style={[styles.reserveBtnText, (isFull || blocked) && styles.reserveBtnFullText]}>
                        {isFull ? 'Full' : 'Reserve'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Pressable style={styles.fab}>
        <Text style={styles.fabText}>＋</Text>
      </Pressable>

      <FilterSheet
        visible={showFilters}
        filters={filters}
        onClose={() => setShowFilters(false)}
        onApply={(f) => {
          setFilters(f);
          setShowFilters(false);
        }}
      />

      {/* Game detail + reserve sheet — opens when user taps a card or Reserve button */}
      <GameDetailSheet
        visible={selectedSession !== null}
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
        onJoined={() => {
          setSelectedSession(null);
          fetchSessions();          // refresh list so spotsFilled is up to date
          refreshActiveSession();   // update context so Reserve buttons disable immediately
        }}
        apiUrl={apiUrl ?? ''}
        token={token ?? ''}
      />
    </SafeAreaView>
  );
}
