import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {BlurView} from 'expo-blur';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../theme';
import {styles} from './styles/HostScreenStyles';
import {useAuth} from '../context/AuthContext';

const SCREEN_HEIGHT = Dimensions.get('window').height;

type Visibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';

type ActiveSessionData = {
  role: 'host' | 'player';
  session: {
    id: number;
    title: string;
    type: string;
    location: string;
    status: 'OPEN' | 'INPROGRESS';
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
    host: {id: number; userName: string};
    participants: {profile: {id: number; userName: string}}[];
  };
} | null;

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️',
  poker: '🃏',
  chess: '♟️',
  mtg: '⚡',
  'd&d': '🐉',
  monopoly: '🎩',
  risk: '🌍',
};

const PAYOUT_OPTIONS = [
  {id: 'TO_HOST' as const, icon: '🏠', label: 'Goes to Host'},
  {id: 'TO_VENUE' as const, icon: '🏢', label: 'Venue Fee'},
];

function getEmoji(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(GAME_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎲';
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HostScreen() {
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [activeSession, setActiveSession] = useState<ActiveSessionData>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [type, setType] = useState('');
  const [location, setLocation] = useState('');
  const [spotsAvailable, setSpotsAvailable] = useState('');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time'>('date');
  const [price, setPrice] = useState('');
  const [priceDest, setPriceDest] = useState<'TO_HOST' | 'TO_VENUE'>('TO_HOST');
  const [visibility, setVisibility] = useState<Visibility>('PUBLIC');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Animation
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const canSubmit =
    title.trim().length > 0 &&
    type.trim().length > 0 &&
    location.trim().length > 0 &&
    parseInt(spotsAvailable) >= 2 &&
    startTime !== null;

  const fetchActiveSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/active`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load');
      setActiveSession(data.activeSession);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchActiveSession();
  }, [fetchActiveSession]);

  // Auto-open modal when no active session and done loading
  useEffect(() => {
    if (!loading && !error && !activeSession) {
      openModal();
    }
  }, [loading, error, activeSession]);

  const openModal = () => {
    setShowModal(true);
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
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setShowModal(false));
  };

  const resetForm = () => {
    setTitle('');
    setType('');
    setLocation('');
    setSpotsAvailable('');
    setStartTime(null);
    setShowDatePicker(false);
    setPrice('');
    setPriceDest('TO_HOST');
    setVisibility('PUBLIC');
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          type: type.trim(),
          location: location.trim(),
          spotsAvailable: parseInt(spotsAvailable),
          startTime: startTime!.toISOString(),
          price: price ? parseFloat(price) : 0,
          priceDest: price ? priceDest : undefined,
          visibility,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Error', data.message || 'Could not create session');
        return;
      }
      closeModal();
      resetForm();
      Alert.alert('Game Created 🎉', `"${data.session.title}" is live! Players can find you.`);
      fetchActiveSession();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Active session card ──

  const renderActiveSession = () => {
    if (!activeSession) return null;
    const {role, session} = activeSession;
    const isInProgress = session.status === 'INPROGRESS';

    return (
      <View style={styles.activeSection}>
        <Text style={styles.activeSectionLabel}>
          {role === 'host' ? '🎯 Your Active Game' : '🎮 Currently Playing'}
        </Text>
        <View style={styles.activeCard}>
          <View style={styles.activeCardHeader}>
            <Text style={styles.activeEmoji}>{getEmoji(session.type)}</Text>
            <View style={styles.activeCardTitleWrap}>
              <Text style={styles.activeCardTitle}>{session.title}</Text>
              <Text style={styles.activeCardType}>{session.type}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                isInProgress ? styles.statusInProgress : styles.statusOpen,
              ]}>
              <Text
                style={[
                  styles.statusText,
                  isInProgress ? styles.statusTextInProgress : styles.statusTextOpen,
                ]}>
                {isInProgress ? 'In Progress' : 'Open'}
              </Text>
            </View>
          </View>

          <View style={styles.activeCardDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={14} color={colors.muted} />
              <Text style={styles.detailText}>{session.location}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="time-outline" size={14} color={colors.muted} />
              <Text style={styles.detailText}>{formatTime(session.startTime)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="people-outline" size={14} color={colors.muted} />
              <Text style={styles.detailText}>
                {session.spotsFilled}/{session.spotsAvailable} players
              </Text>
            </View>
          </View>

          <View style={styles.participantsRow}>
            <Text style={styles.roleTag}>{role}</Text>
            {session.participants.map((p) => (
              <View key={p.profile.id} style={styles.participantChip}>
                <Text style={styles.participantChipText}>{p.profile.userName}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  // ── Slide-up modal form ──

  const renderModal = () => (
    <Modal visible={showModal} transparent animationType="none" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Blurred overlay */}
        <Animated.View style={[styles.overlay, {opacity: overlayAnim}]}>
          <Pressable style={styles.overlayPress} onPress={closeModal}>
            <BlurView intensity={24} tint="dark" style={styles.blur} />
          </Pressable>
        </Animated.View>

        {/* Sliding sheet */}
        <Animated.View
          style={[styles.sheet, {transform: [{translateY: slideAnim}]}]}>
          {/* Handle */}
          <View style={styles.handleRow}>
            <View style={styles.handle} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetScroll}
            bounces={false}>
            <Text style={styles.sheetTitle}>Host a Game</Text>
            <Text style={styles.sheetSub}>Fill in the details and go live</Text>

            {/* Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Game Title</Text>
              <TextInput
                style={[
                  styles.textInput,
                  focusedField === 'title' && styles.textInputFocused,
                ]}
                placeholder="e.g. Friday Catan Night"
                placeholderTextColor={colors.muted}
                value={title}
                onChangeText={setTitle}
                onFocus={() => setFocusedField('title')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {/* Type + Spots */}
            <View style={[styles.inputGroup, styles.row]}>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Game Type</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    focusedField === 'type' && styles.textInputFocused,
                  ]}
                  placeholder="Catan, Poker…"
                  placeholderTextColor={colors.muted}
                  value={type}
                  onChangeText={setType}
                  onFocus={() => setFocusedField('type')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Max Players</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    focusedField === 'spots' && styles.textInputFocused,
                  ]}
                  placeholder="2–20"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  value={spotsAvailable}
                  onChangeText={setSpotsAvailable}
                  onFocus={() => setFocusedField('spots')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Location */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Location</Text>
              <TextInput
                style={[
                  styles.textInput,
                  focusedField === 'location' && styles.textInputFocused,
                ]}
                placeholder="Address or venue name"
                placeholderTextColor={colors.muted}
                value={location}
                onChangeText={setLocation}
                onFocus={() => setFocusedField('location')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {/* Date & Time Picker */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date & Time</Text>
              <Pressable
                style={[styles.datePickerBtn, startTime && styles.datePickerBtnSelected]}
                onPress={() => {
                  setDatePickerMode('date');
                  setShowDatePicker(true);
                }}>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={startTime ? colors.accent : colors.muted}
                />
                <Text
                  style={[
                    styles.datePickerText,
                    !startTime && styles.datePickerPlaceholder,
                  ]}>
                  {startTime
                    ? startTime.toLocaleString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : 'Tap to pick a date & time'}
                </Text>
                {startTime && (
                  <Pressable
                    hitSlop={8}
                    onPress={() => setStartTime(null)}>
                    <Ionicons name="close-circle" size={18} color={colors.muted} />
                  </Pressable>
                )}
              </Pressable>

              {showDatePicker && (
                <View style={styles.datePickerWrap}>
                  <DateTimePicker
                    value={startTime || new Date()}
                    mode={datePickerMode}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    themeVariant="light"
                    minimumDate={new Date()}
                    maximumDate={new Date(Date.now() + 28 * 24 * 60 * 60 * 1000)}
                    onChange={(event: DateTimePickerEvent, date?: Date) => {
                      if (event.type === 'dismissed') {
                        setShowDatePicker(false);
                        return;
                      }
                      if (date) {
                        if (datePickerMode === 'date') {
                          // Keep previously selected time (if any) or use current time
                          const merged = new Date(date);
                          if (startTime) {
                            merged.setHours(startTime.getHours(), startTime.getMinutes());
                          }
                          setStartTime(merged);
                          // On Android, switch to time picker next
                          if (Platform.OS === 'android') {
                            setDatePickerMode('time');
                          }
                        } else {
                          // Time selected
                          const merged = new Date(startTime || date);
                          merged.setHours(date.getHours(), date.getMinutes());
                          setStartTime(merged);
                          if (Platform.OS === 'android') {
                            setShowDatePicker(false);
                          }
                        }
                      }
                    }}
                  />
                  {Platform.OS === 'ios' && (
                    <View style={styles.datePickerActions}>
                      <Pressable
                        style={styles.datePickerModeBtn}
                        onPress={() =>
                          setDatePickerMode(datePickerMode === 'date' ? 'time' : 'date')
                        }>
                        <Ionicons
                          name={datePickerMode === 'date' ? 'time-outline' : 'calendar-outline'}
                          size={16}
                          color={colors.accent}
                        />
                        <Text style={styles.datePickerModeBtnText}>
                          {datePickerMode === 'date' ? 'Pick Time' : 'Pick Date'}
                        </Text>
                      </Pressable>
                      <Pressable
                        style={styles.datePickerDoneBtn}
                        onPress={() => setShowDatePicker(false)}>
                        <Text style={styles.datePickerDoneBtnText}>Done</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Entry Fee */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Entry Fee ($)</Text>
              <TextInput
                style={[
                  styles.textInput,
                  focusedField === 'price' && styles.textInputFocused,
                ]}
                placeholder="0 for free"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={price}
                onChangeText={setPrice}
                onFocus={() => setFocusedField('price')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {/* Payout destination — only if price > 0 */}
            {price.length > 0 && parseFloat(price) > 0 && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Where does the fee go?</Text>
                <View style={styles.payoutRow}>
                  {PAYOUT_OPTIONS.map((o) => (
                    <Pressable
                      key={o.id}
                      style={[
                        styles.payoutChip,
                        priceDest === o.id && styles.payoutChipActive,
                      ]}
                      onPress={() => setPriceDest(o.id)}>
                      <Text style={styles.payoutIcon}>{o.icon}</Text>
                      <Text
                        style={[
                          styles.payoutLabel,
                          priceDest === o.id && styles.payoutLabelActive,
                        ]}>
                        {o.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Visibility */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Visibility</Text>
              <View style={styles.visibilityRow}>
                {(['PUBLIC', 'FRIENDS_ONLY', 'INVITE_ONLY'] as Visibility[]).map(
                  (v) => (
                    <Pressable
                      key={v}
                      style={[
                        styles.visibilityChip,
                        visibility === v && styles.visibilityChipActive,
                      ]}
                      onPress={() => setVisibility(v)}>
                      <Text
                        style={[
                          styles.visibilityChipText,
                          visibility === v && styles.visibilityChipTextActive,
                        ]}>
                        {v === 'PUBLIC'
                          ? '🌍 Public'
                          : v === 'FRIENDS_ONLY'
                            ? '👥 Friends'
                            : '🔒 Invite'}
                      </Text>
                    </Pressable>
                  ),
                )}
              </View>
            </View>

            {/* Submit */}
            <Pressable
              style={[
                styles.submitBtn,
                (!canSubmit || submitting) && styles.submitBtnDisabled,
              ]}
              disabled={!canSubmit || submitting}
              onPress={handleCreate}>
              {submitting ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Post Game 🎲</Text>
              )}
            </Pressable>

            <Pressable style={styles.cancelBtn} onPress={closeModal}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );

  // ── Main render ──

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Host</Text>
        </View>
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Host</Text>
        </View>
        <View style={styles.centerWrap}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={fetchActiveSession}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Active session → show session card
  if (activeSession) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Host</Text>
          <Text style={styles.subtitle}>You have an active session</Text>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {renderActiveSession()}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // No active session → show empty state with modal auto-opened
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Host</Text>
        <Text style={styles.subtitle}>Set up a new game night</Text>
      </View>
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyEmoji}>🎲</Text>
        <Text style={styles.emptyTitle}>No active games</Text>
        <Text style={styles.emptySub}>
          Host a game and players nearby will find you
        </Text>
        <Pressable style={styles.hostBtn} onPress={openModal}>
          <Ionicons name="add" size={18} color={colors.white} />
          <Text style={styles.hostBtnText}>Host a Game</Text>
        </Pressable>
      </View>
      {renderModal()}
    </SafeAreaView>
  );
}
