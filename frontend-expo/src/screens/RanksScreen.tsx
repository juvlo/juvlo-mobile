import React, {useMemo} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {BlurView} from 'expo-blur';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../theme';

const PREVIEW_ROWS = [
  {rank: 1, name: 'Player One', wins: 47, games: 52, winRate: 90},
  {rank: 2, name: 'Player Two', wins: 38, games: 45, winRate: 84},
  {rank: 3, name: 'You', wins: 12, games: 18, winRate: 67, isYou: true},
];

function initial(name: string) {
  return name[0]?.toUpperCase() ?? '?';
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    scroll: {
      paddingBottom: spacing.tabBar,
    },
    header: {
      paddingHorizontal: spacing.xxl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.md,
    },
    eyebrow: {
      fontSize: fontSizes.xs,
      fontWeight: '800',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
      marginBottom: spacing.xs,
    },
    title: {
      fontSize: 32,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    subtitle: {
      color: c.muted,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
      marginTop: spacing.xs,
      lineHeight: 20,
    },
    tabs: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
    },
    tab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    tabActive: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    tabText: {
      fontSize: fontSizes.md,
      fontWeight: '800',
      color: c.muted,
      fontFamily: fonts.sans,
    },
    tabTextActive: {
      color: c.accent,
    },
    previewWrap: {
      marginHorizontal: spacing.lg,
      marginTop: spacing.xs,
      borderRadius: radii.xxl,
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface,
      minHeight: 258,
    },
    previewContent: {
      padding: spacing.md,
      gap: spacing.sm,
    },
    previewBlur: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
    },
    blurMessage: {
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.lg,
      borderRadius: radii.xxl,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md,
      borderWidth: 1,
      borderColor: c.accent,
    },
    comingSoon: {
      fontSize: fontSizes.xxl,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: spacing.xs,
    },
    comingSoonSub: {
      fontSize: fontSizes.body,
      color: c.muted,
      fontFamily: fonts.sans,
      textAlign: 'center',
      lineHeight: 20,
      maxWidth: 270,
    },
    sectionLabel: {
      paddingHorizontal: spacing.xl,
      marginBottom: spacing.sm,
      fontSize: fontSizes.xs,
      fontWeight: '800',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
    },
    list: {
      gap: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      opacity: 0.78,
    },
    firstRow: {
      borderColor: c.amber,
      backgroundColor: c.amberLight,
    },
    youRow: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    rank: {
      width: 24,
      textAlign: 'center',
      fontSize: fontSizes.xl,
      fontWeight: '800',
      color: c.muted,
      fontFamily: fonts.sans,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarYou: {
      backgroundColor: c.amber,
    },
    avatarText: {
      color: c.white,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    rowInfo: {
      flex: 1,
      minWidth: 0,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    name: {
      fontSize: fontSizes.body,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    youBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: radii.sm,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    youBadgeText: {
      fontSize: fontSizes.xs,
      fontWeight: '800',
      color: c.amber,
      fontFamily: fonts.sans,
    },
    meta: {
      marginTop: 2,
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
    },
    winRate: {
      alignItems: 'flex-end',
    },
    winRateValue: {
      fontSize: fontSizes.xl,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
    },
    winRateLabel: {
      fontSize: fontSizes.xs,
      color: c.muted,
      fontFamily: fonts.sans,
    },
  });
}

export default function RanksScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Ranks</Text>
          <Text style={styles.title}>Leaderboard</Text>
          <Text style={styles.subtitle}>
            Compare wins, streaks, and win rate once ranked play is live.
          </Text>
        </View>

        <View style={styles.tabs}>
          <View style={[styles.tab, styles.tabActive]}>
            <Ionicons name="earth-outline" size={15} color={c.accent} />
            <Text style={[styles.tabText, styles.tabTextActive]}>Global</Text>
          </View>
          <View style={styles.tab}>
            <Ionicons name="people-outline" size={15} color={c.muted} />
            <Text style={styles.tabText}>Friends</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Preview</Text>
        <View style={styles.previewWrap}>
          <View style={styles.previewContent}>
            <View style={styles.list}>
              {PREVIEW_ROWS.map(player => (
                <View
                  key={`${player.rank}-${player.name}`}
                  style={[
                    styles.row,
                    player.rank === 1 && styles.firstRow,
                    player.isYou && styles.youRow,
                  ]}>
                  <Text style={styles.rank}>{player.rank}</Text>
                  <View style={[styles.avatar, player.isYou && styles.avatarYou]}>
                    <Text style={styles.avatarText}>{initial(player.name)}</Text>
                  </View>
                  <View style={styles.rowInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name}>{player.name}</Text>
                      {player.isYou && (
                        <View style={styles.youBadge}>
                          <Text style={styles.youBadgeText}>You</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.meta}>
                      {player.wins}W - {player.games} games
                    </Text>
                  </View>
                  <View style={styles.winRate}>
                    <Text style={styles.winRateValue}>{player.winRate}%</Text>
                    <Text style={styles.winRateLabel}>win rate</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
          <BlurView intensity={32} tint={c.bg === '#020617' ? 'dark' : 'light'} style={styles.previewBlur}>
            <View style={styles.blurMessage}>
              <Ionicons name="podium-outline" size={28} color={c.accent} />
              <Text style={styles.comingSoon}>Coming Soon</Text>
            </View>
          </BlurView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
