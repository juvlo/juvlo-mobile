import React, {useEffect, useState} from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';
import {colors, fonts, fontSizes, spacing, radii} from '../theme';

type FriendProfile = {
  id: number;
  userName: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
};

type Props = {
  profileId: number;
  friendshipId: number;
};

export default function FriendProfileScreen({profileId, friendshipId}: Props) {
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${apiUrl}/api/friendship/profile/${profileId}`, {
          headers: {Authorization: `Bearer ${token}`},
        });
        const json = await res.json();
        if (res.ok) setProfile(json.profile);
      } catch {}
      finally { setLoading(false); }
    })();
  }, [profileId]);

  const handleRemove = () => {
    Alert.alert(
      'Remove Friend',
      `Remove ${profile?.userName ?? 'this player'} from your friends?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await fetch(`${apiUrl}/api/friendship/${friendshipId}`, {
                method: 'DELETE',
                headers: {Authorization: `Bearer ${token}`},
              });
              if (res.ok) router.back();
              else {
                const json = await res.json();
                Alert.alert('Error', json.message);
              }
            } catch {
              Alert.alert('Error', 'Something went wrong. Please try again.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleBlock = () => {
    Alert.alert(
      'Block Player',
      `Block ${profile?.userName ?? 'this player'}? They won't be able to see your profile or send you requests.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await fetch(`${apiUrl}/api/friendship/${friendshipId}/block`, {
                method: 'PATCH',
                headers: {Authorization: `Bearer ${token}`},
              });
              if (res.ok) router.back();
              else {
                const json = await res.json();
                Alert.alert('Error', json.message);
              }
            } catch {
              Alert.alert('Error', 'Something went wrong. Please try again.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  const showMoreOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Remove Friend', 'Block'],
          destructiveButtonIndex: [1, 2],
          cancelButtonIndex: 0,
        },
        (index) => {
          if (index === 1) handleRemove();
          if (index === 2) handleBlock();
        },
      );
    } else {
      Alert.alert(
        'More Options',
        undefined,
        [
          {text: 'Remove Friend', style: 'destructive', onPress: handleRemove},
          {text: 'Block', style: 'destructive', onPress: handleBlock},
          {text: 'Cancel', style: 'cancel'},
        ],
      );
    }
  };

  const handleInvite = () => {
    // Invite to game — placeholder until session invite API is wired up
    Alert.alert('Coming Soon', 'Game invites will be available in the next update.');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={false} />
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={false} />
        <View style={styles.errorState}>
          <Ionicons name="person-outline" size={48} color={colors.muted} />
          <Text style={styles.errorText}>Could not load profile</Text>
        </View>
      </SafeAreaView>
    );
  }

  const winPct = Math.round(profile.winRate * 100);
  const initial = profile.userName[0].toUpperCase();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={actionLoading} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{profile.userName}</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusLabel}>Friends</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, styles.statBoxAccent]}>
            <Text style={styles.statNumber}>{profile.wins}</Text>
            <Text style={styles.statLabel}>Wins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.gamesPlayed}</Text>
            <Text style={styles.statLabel}>Games</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{winPct}%</Text>
            <Text style={styles.statLabel}>Win Rate</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.bestStreak}</Text>
            <Text style={styles.statLabel}>Best Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>
              {profile.currentStreak > 0 ? `${profile.currentStreak}` : '0'}
            </Text>
            <Text style={styles.statLabel}>Current</Text>
          </View>
        </View>

        {/* Invite button */}
        <View style={styles.actionsRow}>
          <Pressable style={styles.inviteBtn} onPress={handleInvite}>
            <Ionicons name="game-controller-outline" size={20} color={colors.white} />
            <Text style={styles.inviteBtnText}>Invite to Game</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Header ────────────────────────────────────────────────────────────────────

function Header({
  onBack,
  onMore,
  actionLoading,
}: {
  onBack: () => void;
  onMore: () => void;
  actionLoading: boolean;
}) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.headerBtn} onPress={onBack}>
        <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
      </Pressable>
      <Text style={styles.headerTitle}>Profile</Text>
      {actionLoading ? (
        <View style={styles.headerBtn}>
          <ActivityIndicator size="small" color={colors.muted} />
        </View>
      ) : (
        <Pressable style={styles.headerBtn} onPress={onMore}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.accentDark} />
        </Pressable>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.bg},
  loader: {marginTop: spacing.huge},
  errorState: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md},
  errorText: {fontSize: fontSizes.md, color: colors.muted},

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  headerTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xl,
    color: colors.accentDark,
  },

  scroll: {paddingBottom: spacing.huge},

  hero: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
    marginBottom: 12,
  },
  avatarText: {
    fontFamily: fonts.serif,
    fontSize: 34,
    color: colors.white,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.accentDark,
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  statusLabel: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.accent,
  },

  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: 9,
    marginBottom: spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 13,
    alignItems: 'center',
  },
  statBoxAccent: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  statNumber: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.accent,
  },
  statLabel: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },

  actionsRow: {
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 3,
  },
  inviteBtnText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
});
