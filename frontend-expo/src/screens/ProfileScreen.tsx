import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {ActivityIndicator, Alert, Animated, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';
import {useColors, Colors, fonts, fontSizes, spacing} from '../theme';

const NEW_PLAYER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function isNewPlayer(createdAt?: string) {
  if (!createdAt) return false;

  const createdAtMs = new Date(createdAt).getTime();
  if (!Number.isFinite(createdAtMs)) return false;

  const ageMs = Date.now() - createdAtMs;
  return ageMs >= 0 && ageMs <= NEW_PLAYER_WINDOW_MS;
}

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.bg},
    scroll: {paddingBottom: spacing.tabBar},

    // Header
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 16,
    },
    title: {
      fontSize: 30,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    refreshBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.bg2,
      borderWidth: 1,
      borderColor: c.border,
    },
    refreshBtnDisabled: {
      opacity: 0.6,
    },
    signOutBtn: {paddingHorizontal: 4, paddingVertical: 4},
    signOutText: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      color: c.muted,
      fontFamily: fonts.sans,
    },

    // Hero card
    heroCard: {
      marginHorizontal: 16,
      marginBottom: 24,
      backgroundColor: c.surface,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: c.border,
      padding: 24,
      alignItems: 'center',
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    avatarWrap: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
      borderWidth: 4,
      borderColor: c.bg2,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 4,
    },
    avatarText: {
      fontSize: 38,
      fontWeight: '800',
      color: c.white,
      fontFamily: fonts.sans,
    },
    heroName: {
      fontSize: 22,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    heroHandle: {
      fontSize: fontSizes.body,
      color: c.muted,
      fontFamily: fonts.sans,
      marginBottom: 14,
    },
    rankBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.bg2,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 99,
    },
    rankBadgeText: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fonts.sans,
    },

    // Stats section
    statsSection: {
      paddingHorizontal: 16,
      marginBottom: 4,
    },
    statsSectionTitle: {
      fontSize: fontSizes.lg,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 14,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 10,
    },

    // Stat box — base (gray tint, faint border)
    statBox: {
      flex: 1,
      backgroundColor: c.bg2,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 16,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statBoxHighlight: {
      backgroundColor: c.accent,
      borderColor: c.accent,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 4,
    },
    statIcon: {marginBottom: 4},
    // Large value — used in 2-col row
    statValueLg: {
      fontSize: 30,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    // Small value — used in 3-col row
    statValueSm: {
      fontSize: 20,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    statValueHighlight: {color: c.white},
    statLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      fontFamily: fonts.sans,
      textAlign: 'center',
    },
    statLabelHighlight: {color: 'rgba(255,255,255,0.75)'},

    // Skeletons
    skeletonHeroCard: {
      marginHorizontal: 16,
      marginBottom: 24,
      backgroundColor: c.surface,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: c.border,
      padding: 24,
      alignItems: 'center',
    },
    skeletonAvatar: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: c.bg2,
      marginBottom: 14,
    },
    skeletonLine: {
      height: 16,
      borderRadius: 8,
      backgroundColor: c.bg2,
      marginBottom: 10,
    },
    skeletonBadge: {
      width: 140,
      height: 30,
      borderRadius: 15,
      backgroundColor: c.bg2,
    },
    skeletonStatLg: {
      flex: 1,
      height: 88,
      borderRadius: 16,
      backgroundColor: c.bg2,
    },
    skeletonStatSm: {
      flex: 1,
      height: 72,
      borderRadius: 16,
      backgroundColor: c.bg2,
    },
  });
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ProfileSkeleton({styles}: {styles: ReturnType<typeof makeStyles>}) {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 1, duration: 700, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.5, duration: 700, useNativeDriver: true}),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View style={{opacity}}>
      {/* Hero card skeleton */}
      <View style={styles.skeletonHeroCard}>
        <View style={styles.skeletonAvatar} />
        <View style={[styles.skeletonLine, {width: 130}]} />
        <View style={[styles.skeletonLine, {width: 90, marginBottom: 14}]} />
        <View style={styles.skeletonBadge} />
      </View>

      {/* Stats skeleton */}
      <View style={styles.statsSection}>
        <View style={[styles.skeletonLine, {width: 110, marginBottom: 14}]} />
        <View style={[styles.statsRow]}>
          <View style={styles.skeletonStatLg} />
          <View style={styles.skeletonStatLg} />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.skeletonStatSm} />
          <View style={styles.skeletonStatSm} />
          <View style={styles.skeletonStatSm} />
        </View>
      </View>
    </Animated.View>
  );
}

// ── Stat box ──────────────────────────────────────────────────────────────────

function StatBox({
  label,
  value,
  highlight,
  small,
  icon,
  styles,
  c,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  small?: boolean;
  icon?: React.ReactNode;
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  return (
    <View style={[styles.statBox, highlight && styles.statBoxHighlight]}>
      {icon && <View style={styles.statIcon}>{icon}</View>}
      <Text style={[
        small ? styles.statValueSm : styles.statValueLg,
        highlight && styles.statValueHighlight,
      ]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, highlight && styles.statLabelHighlight]}>
        {label}
      </Text>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {account, profile, logout, refreshProfile} = useAuth();
  const [refreshingProfile, setRefreshingProfile] = React.useState(false);

  const isLoaded = !!profile;

  const displayName = account ? `${account.firstName} ${account.lastName}` : 'Your Name';
  const initial = account ? account.firstName[0].toUpperCase() : 'U';
  const handle = profile?.userName ? `@${profile.userName}` : '@username';

  const wins = profile?.wins ?? 0;
  const gamesPlayed = profile?.gamesPlayed ?? 0;
  const winRate = profile?.winRate ?? 0;
  const bestStreak = profile?.bestStreak ?? 0;
  const currentStreak = profile?.currentStreak ?? 0;
  const showNewPlayerBadge = isNewPlayer(profile?.createdAt);

  useFocusEffect(
    useCallback(() => {
      refreshProfile({force: true}).catch((error) => {
        console.error('Failed to refresh profile:', error);
      });
    }, [refreshProfile]),
  );

  const handleRefreshProfile = useCallback(async () => {
    if (refreshingProfile) return;

    setRefreshingProfile(true);
    try {
      await refreshProfile({force: true});
    } catch (error) {
      console.error('Failed to refresh profile:', error);
      Alert.alert('Refresh Failed', 'Could not refresh your profile. Please try again.');
    } finally {
      setRefreshingProfile(false);
    }
  }, [refreshProfile, refreshingProfile]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Sign Out', style: 'destructive', onPress: () => logout()},
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityLabel="Refresh profile"
              style={[styles.refreshBtn, refreshingProfile && styles.refreshBtnDisabled]}
              disabled={refreshingProfile}
              onPress={handleRefreshProfile}>
              {refreshingProfile ? (
                <ActivityIndicator size="small" color={c.accent} />
              ) : (
                <Ionicons name="refresh" size={18} color={c.accent} />
              )}
            </Pressable>
            <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>
        </View>

        {!isLoaded ? (
          <ProfileSkeleton styles={styles} />
        ) : (
          <>
            {/* Hero card */}
            <View style={styles.heroCard}>
              <View style={styles.avatarWrap}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
              <Text style={styles.heroName}>{displayName}</Text>
              <Text style={styles.heroHandle}>{handle}</Text>

              {showNewPlayerBadge && (
                <View style={styles.rankBadge}>
                  <Ionicons name="sparkles" size={15} color={c.accent} />
                  <Text style={styles.rankBadgeText}>New Player</Text>
                </View>
              )}
            </View>

            {/* Stats */}
            <View style={styles.statsSection}>
              <Text style={styles.statsSectionTitle}>Player Stats</Text>

              {/* Row 1 — 2 cols */}
              <View style={styles.statsRow}>
                <StatBox label="Games Played" value={String(gamesPlayed)} styles={styles} c={c} />
                <StatBox label="Wins" value={String(wins)} highlight styles={styles} c={c} />
              </View>

              {/* Row 2 — 3 cols */}
              <View style={styles.statsRow}>
                <StatBox label="Win Rate" value={`${Math.round(winRate)}%`} small styles={styles} c={c} />
                <StatBox
                  label="Best Streak"
                  value={String(bestStreak)}
                  small
                  icon={<Ionicons name="flash" size={13} color={c.accent} />}
                  styles={styles}
                  c={c}
                />
                <StatBox
                  label="Cur. Streak"
                  value={currentStreak > 0 ? `🔥${currentStreak}` : String(currentStreak)}
                  small
                  styles={styles}
                  c={c}
                />
              </View>
            </View>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
