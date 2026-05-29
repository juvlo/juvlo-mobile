import React, {useRef, useEffect, useState, useMemo} from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import {BlurView} from 'expo-blur';
import {Ionicons} from '@expo/vector-icons';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../../theme';

const SCREEN_HEIGHT = Dimensions.get('window').height;

// ── Types ──────────────────────────────────────────────────────────────────────

export type SessionDetail = {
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

interface GameDetailSheetProps {
  visible: boolean;
  session: SessionDetail | null;
  onClose: () => void;
  /** Called when the user successfully reserves a spot */
  onJoined: () => void;
  apiUrl: string;
  token: string;
  joinDisabled?: boolean;
  joinDisabledMessage?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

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
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    overlay: {...StyleSheet.absoluteFillObject},
    overlayPress: {flex: 1},
    blur: {flex: 1},

    sheet: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: c.surface,
      borderTopLeftRadius: radii.xxl,
      borderTopRightRadius: radii.xxl,
      maxHeight: SCREEN_HEIGHT * 0.75,
    },

    handleRow: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
    handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: c.border},

    scroll: {paddingHorizontal: spacing.xl, paddingBottom: spacing.xl},

    hero: {alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.xl},
    heroEmoji: {fontSize: 52, marginBottom: spacing.sm},
    heroTitle: {
      fontFamily: fonts.serif,
      fontSize: fontSizes.title,
      color: c.accentDark,
      fontWeight: '700',
      textAlign: 'center',
    },
    heroType: {
      fontFamily: fonts.sans,
      fontSize: fontSizes.md,
      color: c.muted,
      marginTop: 4,
      textTransform: 'capitalize',
    },

    details: {
      backgroundColor: c.surface2,
      borderRadius: radii.xl,
      borderWidth: 1.5,
      borderColor: c.border,
      overflow: 'hidden',
      marginBottom: spacing.lg,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 11,
      paddingHorizontal: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: c.bg2,
    },
    detailIcon: {marginRight: 10, marginTop: 2},
    detailLabel: {
      flex: 1,
      fontFamily: fonts.sans,
      fontSize: fontSizes.body,
      color: c.text2,
    },
    detailValue: {
      fontFamily: fonts.sans,
      fontSize: fontSizes.body,
      fontWeight: '600',
      color: c.text,
      textAlign: 'right',
      flexShrink: 1,
      marginLeft: spacing.sm,
    },

    progressWrap: {marginBottom: spacing.lg},
    progressTrack: {
      height: 6,
      backgroundColor: c.bg2,
      borderRadius: 3,
      overflow: 'hidden',
      marginBottom: 6,
    },
    progressFill: {
      height: '100%',
      backgroundColor: c.accent,
      borderRadius: 3,
    },
    progressLabel: {
      fontFamily: fonts.sans,
      fontSize: fontSizes.sm,
      color: c.muted,
      textAlign: 'right',
    },

    footer: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
      borderTopWidth: 1,
      borderTopColor: c.bg2,
      gap: spacing.sm,
    },
    errorText: {
      fontFamily: fonts.sans,
      fontSize: fontSizes.sm,
      color: c.red,
      textAlign: 'center',
    },
    joinBtn: {
      backgroundColor: c.accent,
      borderRadius: radii.lg,
      paddingVertical: 14,
      alignItems: 'center',
    },
    joinBtnLoading: {opacity: 0.6},
    joinBtnText: {
      color: c.white,
      fontWeight: '700',
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
    fullBanner: {
      backgroundColor: c.bg2,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingVertical: 14,
      paddingHorizontal: spacing.md,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
    },
    fullBannerText: {
      color: c.muted,
      fontWeight: '700',
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
      flexShrink: 1,
      textAlign: 'center',
      lineHeight: 20,
    },
    successBanner: {
      backgroundColor: c.accent,
      borderRadius: radii.lg,
      paddingVertical: 14,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
    },
    successText: {
      color: c.white,
      fontWeight: '700',
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
  });
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function GameDetailSheet({
  visible,
  session,
  onClose,
  onJoined,
  apiUrl,
  token,
  joinDisabled = false,
  joinDisabledMessage = 'You cannot join this game right now.',
}: GameDetailSheetProps) {
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const [joinState, setJoinState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (visible) {
      setJoinState('idle');
      setErrorMsg('');
      slideAnim.setValue(SCREEN_HEIGHT);
      overlayAnim.setValue(0);
      Animated.parallel([
        Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, damping: 25, stiffness: 200}),
        Animated.timing(overlayAnim, {toValue: 1, duration: 250, useNativeDriver: true}),
      ]).start();
    }
  }, [visible]);

  const animateClose = (cb: () => void) => {
    Animated.parallel([
      Animated.timing(slideAnim, {toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true}),
      Animated.timing(overlayAnim, {toValue: 0, duration: 200, useNativeDriver: true}),
    ]).start(cb);
  };

  const handleClose = () => animateClose(onClose);

  const handleJoin = async () => {
    if (!session) return;
    setJoinState('loading');
    setErrorMsg('');
    try {
      const res = await fetch(`${apiUrl}/api/sessions/${session.id}/join`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.log(res);
        setErrorMsg(json?.message || 'Failed to reserve spot');
        setJoinState('error');
        return;
      }
      setJoinState('success');
      setTimeout(() => animateClose(onJoined), 1200);
    } catch {
      setErrorMsg('Network error — please try again');
      setJoinState('error');
    }
  };

  if (!session) return null;

  const spotsLeft = session.spotsAvailable - session.spotsFilled;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[s.overlay, {opacity: overlayAnim}]}>
        <Pressable style={s.overlayPress} onPress={handleClose}>
          <BlurView intensity={24} tint={isDark ? 'dark' : 'light'} style={s.blur} />
        </Pressable>
      </Animated.View>

      <Animated.View style={[s.sheet, {transform: [{translateY: slideAnim}]}]}>
        <View style={s.handleRow}>
          <View style={s.handle} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={s.scroll}>

          <View style={s.hero}>
            <Text style={s.heroEmoji}>{getEmoji(session.type)}</Text>
            <Text style={s.heroTitle}>{session.title}</Text>
            <Text style={s.heroType}>{session.type}</Text>
          </View>

          <View style={s.details}>
            <DetailRow icon="person-outline" label="Host" value={session.host.userName} styles={s} mutedColor={c.muted} />
            <DetailRow icon="location-outline" label="Location" value={session.location} styles={s} mutedColor={c.muted} />
            <DetailRow icon="time-outline" label="Starts" value={formatTime(session.startTime)} styles={s} mutedColor={c.muted} />
            <DetailRow
              icon="people-outline"
              label="Spots"
              value={`${spotsLeft} of ${session.spotsAvailable} remaining`}
              valueColor={spotsLeft <= 2 ? c.amber : c.accent}
              styles={s}
              mutedColor={c.muted}
            />
            <DetailRow
              icon="pricetag-outline"
              label="Entry fee"
              value={session.price > 0 ? `$${session.price}/person` : 'Free'}
              valueColor={session.price > 0 ? c.amber : c.accent}
              styles={s}
              mutedColor={c.muted}
            />
          </View>

          <View style={s.progressWrap}>
            <View style={s.progressTrack}>
              <View
                style={[
                  s.progressFill,
                  {width: `${(session.spotsFilled / session.spotsAvailable) * 100}%`},
                ]}
              />
            </View>
            <Text style={s.progressLabel}>
              {session.spotsFilled}/{session.spotsAvailable} spots filled
            </Text>
          </View>
        </ScrollView>

        <View style={s.footer}>
          {joinDisabled ? (
            <View style={s.fullBanner}>
              <Ionicons name="information-circle-outline" size={18} color={c.muted} />
              <Text style={s.fullBannerText}>{joinDisabledMessage}</Text>
            </View>
          ) : spotsLeft === 0 ? (
            <View style={s.fullBanner}>
              <Ionicons name="lock-closed-outline" size={18} color={c.muted} />
              <Text style={s.fullBannerText}>This session is full</Text>
            </View>
          ) : joinState === 'success' ? (
            <View style={s.successBanner}>
              <Ionicons name="checkmark-circle" size={20} color={c.white} />
              <Text style={s.successText}>Spot reserved!</Text>
            </View>
          ) : (
            <>
              {joinState === 'error' && (
                <Text style={s.errorText}>{errorMsg}</Text>
              )}
              <Pressable
                style={[s.joinBtn, joinState === 'loading' && s.joinBtnLoading]}
                onPress={handleJoin}
                disabled={joinState === 'loading'}>
                <Text style={s.joinBtnText}>
                  {joinState === 'loading' ? 'Reserving…' : 'Confirm & Reserve Spot'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </Animated.View>
    </Modal>
  );
}

// ── Detail Row ─────────────────────────────────────────────────────────────────

function DetailRow({
  icon,
  label,
  value,
  valueColor,
  styles,
  mutedColor,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  valueColor?: string;
  styles: ReturnType<typeof makeStyles>;
  mutedColor: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={mutedColor} style={styles.detailIcon} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, valueColor ? {color: valueColor} : null]} numberOfLines={1}>{value}</Text>
    </View>
  );
}
