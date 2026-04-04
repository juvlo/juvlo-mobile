import React, {useState} from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../theme';
import {styles} from './styles/HomeScreenStyles';
import {useAuth} from '../context/AuthContext';

const MOCK_GAMES = [
  {id: 1, game: 'Catan', host: 'Alex M.', distance: '0.3 mi', time: 'Tonight 7pm', players: 3, max: 6, emoji: '🏝️', price: 10, address: 'The Nook Café, Fremont'},
  {id: 2, game: 'Poker', host: 'Jordan K.', distance: '0.7 mi', time: 'Fri 8pm', players: 4, max: 8, emoji: '🃏', price: 20, address: "Jordan's Place, Fremont"},
  {id: 3, game: 'Chess', host: 'Sam R.', distance: '1.1 mi', time: 'Now', players: 1, max: 2, emoji: '♟️', price: null, address: 'Central Park, Fremont'},
  {id: 4, game: 'MTG Draft', host: 'Priya S.', distance: '2.0 mi', time: 'Sun 2pm', players: 6, max: 8, emoji: '⚡', price: 15, address: "Priya's Game Room, Fremont"},
  {id: 5, game: 'D&D', host: 'Cole W.', distance: '2.3 mi', time: 'Sat 6pm', players: 4, max: 6, emoji: '🐉', price: 5, address: "Dragon's Lair LGS, Fremont"},
  {id: 6, game: 'Codenames', host: 'Maya L.', distance: '0.9 mi', time: 'Tomorrow 3pm', players: 2, max: 8, emoji: '🕵️', price: null, address: 'Brew & Board, Fremont'},
];

const SOON_TIMES = ['Now', 'Tonight 7pm', 'Tomorrow 3pm'];

export default function HomeScreen() {
  const {profile} = useAuth();
  const router = useRouter();
  const userName = profile?.userName;
  const [search, setSearch] = useState('');
  const [filterSoon, setFilterSoon] = useState(false);

  const filtered = MOCK_GAMES.filter((g) => {
    const matchSearch =
      !search ||
      g.game.toLowerCase().includes(search.toLowerCase()) ||
      g.host.toLowerCase().includes(search.toLowerCase());
    const matchFilter = !filterSoon || SOON_TIMES.includes(g.time);
    return matchSearch && matchFilter;
  });

  const initial = userName ? userName[0].toUpperCase() : 'U';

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

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Title */}
        <Text style={styles.screenTitle}>Upcoming Games</Text>
        <Text style={styles.screenSub}>📍 Nearby · {filtered.length} open</Text>

        {/* Search + Filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons
              name="search"
              size={15}
              color={colors.muted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search game or host…"
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <Pressable
            style={[styles.filterBtn, filterSoon && styles.filterBtnOn]}
            onPress={() => setFilterSoon((f) => !f)}>
            <Text style={[styles.filterText, filterSoon && styles.filterTextOn]}>
              ⚡ Soon
            </Text>
          </Pressable>
        </View>

        {/* Section Label */}
        <Text style={styles.sectionLabel}>Open Games</Text>

        {/* Game List */}
        <View style={styles.gameList}>
          {filtered.length === 0 && (
            <Text style={styles.emptyText}>No games match your search.</Text>
          )}
          {filtered.map((g) => {
            const isFull = g.players >= g.max;
            return (
              <Pressable key={g.id} style={styles.gameCard}>
                <View style={styles.gameCardTop}>
                  <Text style={styles.gameEmoji}>{g.emoji}</Text>
                  <View style={styles.gameInfo}>
                    <Text style={styles.gameName}>{g.game}</Text>
                    <Text style={styles.gameSub}>
                      By {g.host} · {g.address}
                    </Text>
                  </View>
                  <View style={styles.gameRight}>
                    <Text style={styles.gameDist}>{g.distance}</Text>
                    <Text style={styles.gameTime}>{g.time}</Text>
                  </View>
                </View>

                <View style={styles.gameBot}>
                  <View style={styles.pipsRow}>
                    <View style={styles.pips}>
                      {Array.from({length: g.max}).map((_, i) => (
                        <View
                          key={i}
                          style={i < g.players ? styles.pipOn : styles.pipOff}
                        />
                      ))}
                    </View>
                    <Text style={styles.pipLabel}>
                      {g.players}/{g.max}
                    </Text>
                  </View>

                  <View style={styles.botRight}>
                    {g.price ? (
                      <View style={styles.priceTagPaid}>
                        <Text style={styles.priceTagPaidText}>
                          ${g.price}/person
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.priceTagFree}>
                        <Text style={styles.priceTagFreeText}>Free</Text>
                      </View>
                    )}
                    {isFull ? (
                      <Text style={styles.fullText}>Full</Text>
                    ) : (
                      <Pressable style={styles.reserveBtn}>
                        <Text style={styles.reserveBtnText}>Reserve</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* FAB — Host a Game */}
      <Pressable style={styles.fab}>
        <Text style={styles.fabText}>＋</Text>
      </Pressable>
    </SafeAreaView>
  );
}
