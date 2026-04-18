import React, {useRef, useEffect, useState} from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {BlurView} from 'expo-blur';
import {Ionicons} from '@expo/vector-icons';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';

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

// ── Component ──────────────────────────────────────────────────────────────────

export default function GameDetailSheet({
  visible,
  session,
  onClose,
  onJoined,
  apiUrl,
  token,
}: GameDetailSheetProps) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  // 'idle' | 'loading' | 'success' | 'error'
  const [joinState, setJoinState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // Slide in when visible, reset join state for each new session
  useEffect(() => {
    if (visible) {
      setJoinState('idle');
      setErrorMsg('');
      slideAnim.setValue(SCREEN_HEIGHT);
      overlayAnim.setValue(0);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 25,
          stiffness: 200,
        }),
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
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
        console.log(res)
        setErrorMsg(json?.message || 'Failed to reserve spot');
        setJoinState('error');
        return;
      }
      setJoinState('success');
      // Give the user a moment to see the success state, then close and refresh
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
      {/* Blurred overlay — tap to dismiss */}
      <Animated.View style={[s.overlay, {opacity: overlayAnim}]}>
        <Pressable style={s.overlayPress} onPress={handleClose}>
          <BlurView intensity={24} tint="dark" style={s.blur} />
        </Pressable>
      </Animated.View>

      {/* Sheet */}
      <Animated.View style={[s.sheet, {transform: [{translateY: slideAnim}]}]}>
        {/* Drag handle */}
        <View style={s.handleRow}>
          <View style={s.handle} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={s.scroll}>

          {/* Hero emoji + title */}
          <View style={s.hero}>
            <Text style={s.heroEmoji}>{getEmoji(session.type)}</Text>
            <Text style={s.heroTitle}>{session.title}</Text>
            <Text style={s.heroType}>{session.type}</Text>
          </View>

          {/* Detail rows */}
          <View style={s.details}>
            <DetailRow icon="person-outline" label="Host" value={session.host.userName} />
            <DetailRow icon="location-outline" label="Location" value={session.location} />
            <DetailRow icon="time-outline" label="Starts" value={formatTime(session.startTime)} />
            <DetailRow
              icon="people-outline"
              label="Spots"
              value={`${spotsLeft} of ${session.spotsAvailable} remaining`}
              valueColor={spotsLeft <= 2 ? colors.amber : colors.accent}
            />
            <DetailRow
              icon="pricetag-outline"
              label="Entry fee"
              value={session.price > 0 ? `$${session.price}/person` : 'Free'}
              valueColor={session.price > 0 ? colors.amber : colors.accent}
            />
          </View>

          {/* Spots progress bar */}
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

        {/* Footer CTA */}
        <View style={s.footer}>
          {/* Session is full — can't join regardless of state */}
          {spotsLeft === 0 ? (
            <View style={s.fullBanner}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.muted} />
              <Text style={s.fullBannerText}>This session is full</Text>
            </View>
          ) : joinState === 'success' ? (
            <View style={s.successBanner}>
              <Ionicons name="checkmark-circle" size={20} color={colors.white} />
              <Text style={s.successText}>Spot reserved!</Text>
            </View>
          ) : (
            <>
              {/* Inline error (e.g. already in a session, network failure) */}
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
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={s.detailRow}>
      <Ionicons name={icon} size={16} color={colors.muted} style={s.detailIcon} />
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={[s.detailValue, valueColor ? {color: valueColor} : null]}>{value}</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  overlay: {...StyleSheet.absoluteFillObject},
  overlayPress: {flex: 1},
  blur: {flex: 1},

  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    maxHeight: SCREEN_HEIGHT * 0.75,
  },

  handleRow: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border},

  scroll: {paddingHorizontal: spacing.xl, paddingBottom: spacing.xl},

  // Hero
  hero: {alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.xl},
  heroEmoji: {fontSize: 52, marginBottom: spacing.sm},
  heroTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.title,
    color: colors.accentDark,
    fontWeight: '700',
    textAlign: 'center',
  },
  heroType: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
    marginTop: 4,
    textTransform: 'capitalize',
  },

  // Details
  details: {
    backgroundColor: colors.surface2,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.bg2,
  },
  detailIcon: {marginRight: 10, marginTop: 2},
  detailLabel: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    color: colors.text2,
  },
  detailValue: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: spacing.sm,
  },

  // Progress bar
  progressWrap: {marginBottom: spacing.lg},
  progressTrack: {
    height: 6,
    backgroundColor: colors.bg2,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  progressLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.sm,
    color: colors.muted,
    textAlign: 'right',
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.bg2,
    gap: spacing.sm,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.sm,
    color: colors.red,
    textAlign: 'center',
  },
  joinBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  joinBtnLoading: {opacity: 0.6},
  joinBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: fontSizes.body,
    fontFamily: fonts.sans,
  },
  fullBanner: {
    backgroundColor: colors.bg2,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  fullBannerText: {
    color: colors.muted,
    fontWeight: '700',
    fontSize: fontSizes.body,
    fontFamily: fonts.sans,
  },
  successBanner: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  successText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: fontSizes.body,
    fontFamily: fonts.sans,
  },
});
