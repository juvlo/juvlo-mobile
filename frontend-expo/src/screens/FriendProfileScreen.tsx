import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Animated,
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
import {useColors, Colors, fonts, fontSizes, spacing} from '../theme';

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
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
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
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [apiUrl, profileId, token]);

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
    Alert.alert('Coming Soon', 'Game invites will be available in the next update.');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={false} styles={styles} c={c} />
        <ProfileSkeleton styles={styles} />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={false} styles={styles} c={c} />
        <View style={styles.errorState}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="person-outline" size={30} color={c.muted} />
          </View>
          <Text style={styles.errorText}>Could not load profile</Text>
        </View>
      </SafeAreaView>
    );
  }

  const winPct = Math.round(profile.winRate * 100);
  const initial = profile.userName[0]?.toUpperCase() ?? '?';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header onBack={() => router.back()} onMore={showMoreOptions} actionLoading={actionLoading} styles={styles} c={c} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.heroName} numberOfLines={1}>{profile.userName}</Text>
          <Text style={styles.heroHandle} numberOfLines={1}>@{profile.userName}</Text>
          <View style={styles.friendBadge}>
            <Ionicons name="checkmark" size={14} color={c.accent} />
            <Text style={styles.friendBadgeText}>Friends</Text>
          </View>
        </View>

        <View style={styles.statsSection}>
          <Text style={styles.statsSectionTitle}>Player Stats</Text>

          <View style={styles.statsRow}>
            <StatBox label="Games Played" value={String(profile.gamesPlayed)} styles={styles} />
            <StatBox label="Wins" value={String(profile.wins)} highlight styles={styles} />
          </View>

          <View style={styles.statsRow}>
            <StatBox label="Win Rate" value={`${winPct}%`} small styles={styles} />
            <StatBox
              label="Best Streak"
              value={String(profile.bestStreak)}
              small
              icon={<Ionicons name="flash" size={13} color={c.accent} />}
              styles={styles}
            />
            <StatBox
              label="Cur. Streak"
              value={String(profile.currentStreak)}
              small
              styles={styles}
            />
          </View>
        </View>

        <View style={styles.actionSection}>
          <Pressable style={({pressed}) => [styles.inviteBtn, pressed && styles.pressed]} onPress={handleInvite}>
            <Ionicons name="game-controller-outline" size={20} color={c.white} />
            <Text style={styles.inviteBtnText}>Invite to Game</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({
  onBack,
  onMore,
  actionLoading,
  styles,
  c,
}: {
  onBack: () => void;
  onMore: () => void;
  actionLoading: boolean;
  styles: ReturnType<typeof makeStyles>;
  c: Colors;
}) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.headerBtn} onPress={onBack}>
        <Ionicons name="chevron-back" size={22} color={c.text} />
      </Pressable>
      <Text style={styles.headerTitle}>Profile</Text>
      {actionLoading ? (
        <View style={styles.headerBtn}>
          <ActivityIndicator size="small" color={c.muted} />
        </View>
      ) : (
        <Pressable style={styles.headerBtn} onPress={onMore}>
          <Ionicons name="ellipsis-horizontal" size={22} color={c.text} />
        </Pressable>
      )}
    </View>
  );
}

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
    <Animated.View style={[styles.scroll, {opacity}]}>
      <View style={styles.skeletonHeroCard}>
        <View style={styles.skeletonAvatar} />
        <View style={[styles.skeletonLine, {width: 132}]} />
        <View style={[styles.skeletonLine, {width: 92, marginBottom: 14}]} />
        <View style={styles.skeletonBadge} />
      </View>
      <View style={styles.statsSection}>
        <View style={[styles.skeletonLine, {width: 112, marginBottom: 14}]} />
        <View style={styles.statsRow}>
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

function StatBox({
  label,
  value,
  highlight,
  small,
  icon,
  styles,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  small?: boolean;
  icon?: React.ReactNode;
  styles: ReturnType<typeof makeStyles>;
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

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.bg},
    scroll: {paddingBottom: spacing.tabBar},
    errorState: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md},
    errorText: {
      fontSize: fontSizes.body,
      fontWeight: '700',
      color: c.text2,
      fontFamily: fonts.sans,
    },
    emptyIconWrap: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: c.bg2,
      alignItems: 'center',
      justifyContent: 'center',
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 10,
    },
    headerBtn: {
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
    headerTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },

    heroCard: {
      marginHorizontal: 16,
      marginTop: 6,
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
      maxWidth: '100%',
      fontSize: 22,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    heroHandle: {
      maxWidth: '100%',
      fontSize: fontSizes.body,
      color: c.muted,
      fontFamily: fonts.sans,
      marginBottom: 14,
    },
    friendBadge: {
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
    friendBadgeText: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fonts.sans,
    },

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
    statBox: {
      flex: 1,
      minHeight: 76,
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
    statValueLg: {
      fontSize: 30,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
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

    actionSection: {
      paddingHorizontal: 16,
      marginTop: 10,
    },
    inviteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: c.accent,
      borderRadius: 16,
      paddingVertical: spacing.lg,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 4,
    },
    pressed: {opacity: 0.9, transform: [{scale: 0.986}]},
    inviteBtnText: {
      color: c.white,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },

    skeletonHeroCard: {
      marginHorizontal: 16,
      marginTop: 6,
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
      width: 108,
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
      height: 76,
      borderRadius: 16,
      backgroundColor: c.bg2,
    },
  });
}
