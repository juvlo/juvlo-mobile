import React from 'react';
import {Alert, Pressable, ScrollView, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAuth} from '../context/AuthContext';
import {styles} from './styles/ProfileScreenStyles';

const RECENT_GAMES = [
  {game: 'Catan', result: 'Win', date: 'Mar 25', venue: 'The Nook Café', emoji: '🏝️'},
  {game: 'Poker', result: 'Loss', date: 'Mar 22', venue: "Jordan's Place", emoji: '🃏'},
  {game: 'Chess', result: 'Win', date: 'Mar 20', venue: 'Central Park', emoji: '♟️'},
  {game: 'Codenames', result: 'Win', date: 'Mar 18', venue: 'Brew & Board', emoji: '🕵️'},
  {game: 'Catan', result: 'Loss', date: 'Mar 15', venue: 'The Nook Café', emoji: '🏝️'},
];

export default function ProfileScreen() {
  const {account, profile, logout} = useAuth();

  const displayName = account
    ? `${account.firstName} ${account.lastName}`
    : 'Your Name';
  const initial = account ? account.firstName[0].toUpperCase() : 'U';
  const handle = profile?.userName ? `@${profile.userName}` : '@username';

  const wins = profile?.wins ?? 0;
  const gamesPlayed = profile?.gamesPlayed ?? 0;
  const winRate = profile?.winRate ?? 0;
  const bestStreak = profile?.bestStreak ?? 0;
  const currentStreak = profile?.currentStreak ?? 0;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.handle}>{handle}</Text>
        </View>

        {/* Stats Row 1 */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, styles.statBoxAccent]}>
            <Text style={styles.statNumber}>{wins}</Text>
            <Text style={styles.statLabel}>Wins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{gamesPlayed}</Text>
            <Text style={styles.statLabel}>Games</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{Math.round(winRate)}%</Text>
            <Text style={styles.statLabel}>Win Rate</Text>
          </View>
        </View>

        {/* Stats Row 2 */}
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{bestStreak}</Text>
            <Text style={styles.statLabel}>Best Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>
              {currentStreak > 0 ? `🔥${currentStreak}` : '0'}
            </Text>
            <Text style={styles.statLabel}>Current</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Recent Games */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Games</Text>
          <View style={styles.sectionCard}>
            {RECENT_GAMES.map((g, i) => (
              <View
                key={i}
                style={[
                  styles.recentItem,
                  i === RECENT_GAMES.length - 1 && styles.recentItemLast,
                ]}>
                <Text style={styles.recentEmoji}>{g.emoji}</Text>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentGame}>{g.game}</Text>
                  <Text style={styles.recentMeta}>
                    {g.venue} · {g.date}
                  </Text>
                </View>
                <Text
                  style={
                    g.result === 'Win' ? styles.resultWin : styles.resultLoss
                  }>
                  {g.result}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Sign Out */}
        <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
