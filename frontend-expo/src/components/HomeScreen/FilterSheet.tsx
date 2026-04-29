import React, {useRef, useEffect, useState} from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {BlurView} from 'expo-blur';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {Ionicons} from '@expo/vector-icons';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';
import {useLocation} from '../../context/LocationContext';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export type Filters = {
  priceMode: 'any' | 'free' | 'paid' | 'custom';
  minPrice: string;
  maxPrice: string;
  gameType: string;
  availableOnly: boolean;
  timeSort: 'earliest' | 'latest' | 'custom';
  customFrom: Date | null;
  customTo: Date | null;
  locationLabel: string;
  visibility: 'all' | 'public' | 'friends_only';
};

export const DEFAULT_FILTERS: Filters = {
  priceMode: 'any',
  minPrice: '',
  maxPrice: '',
  gameType: '',
  availableOnly: false,
  timeSort: 'earliest',
  customFrom: null,
  customTo: null,
  locationLabel: '',
  visibility: 'all',
};

export function hasActiveFilters(f: Filters): boolean {
  return (
    f.priceMode !== 'any' ||
    f.gameType.trim().length > 0 ||
    f.availableOnly ||
    f.timeSort !== 'earliest' ||
    f.locationLabel.trim().length > 0 ||
    f.visibility !== 'all'
  );
}

interface FilterSheetProps {
  visible: boolean;
  filters: Filters;
  onClose: () => void;
  onApply: (filters: Filters) => void;
}

type ActivePicker = 'from' | 'to' | null;
type DatePickerMode = 'date' | 'time';

export default function FilterSheet({visible, filters, onClose, onApply}: FilterSheetProps) {
  const {city} = useLocation();

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const [local, setLocal] = useState<Filters>(filters);
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [pickerMode, setPickerMode] = useState<DatePickerMode>('date');
  const [visOpen, setVisOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setLocal({
        ...filters,
        locationLabel: filters.locationLabel || city || '',
      });
      slideAnim.setValue(SCREEN_HEIGHT);
      overlayAnim.setValue(0);
      Animated.parallel([
        Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, damping: 25, stiffness: 200}),
        Animated.timing(overlayAnim, {toValue: 1, duration: 250, useNativeDriver: true}),
      ]).start();
    }
  }, [visible]);

  const close = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true}),
      Animated.timing(overlayAnim, {toValue: 0, duration: 200, useNativeDriver: true}),
    ]).start(() => onClose());
  };

  const apply = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true}),
      Animated.timing(overlayAnim, {toValue: 0, duration: 200, useNativeDriver: true}),
    ]).start(() => onApply(local));
  };

  const reset = () =>
    setLocal({...DEFAULT_FILTERS, locationLabel: city || ''});

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setLocal((prev) => ({...prev, [key]: value}));

  // Date picker helpers
  const handleDateChange = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'dismissed') {
      setActivePicker(null);
      return;
    }
    if (!date) return;

    if (pickerMode === 'date') {
      if (activePicker === 'from') {
        const merged = new Date(date);
        if (local.customFrom) merged.setHours(local.customFrom.getHours(), local.customFrom.getMinutes());
        set('customFrom', merged);
      } else {
        const merged = new Date(date);
        if (local.customTo) merged.setHours(local.customTo.getHours(), local.customTo.getMinutes());
        set('customTo', merged);
      }
      if (Platform.OS === 'android') setPickerMode('time');
    } else {
      if (activePicker === 'from') {
        const merged = new Date(local.customFrom || date);
        merged.setHours(date.getHours(), date.getMinutes());
        set('customFrom', merged);
      } else {
        const merged = new Date(local.customTo || date);
        merged.setHours(date.getHours(), date.getMinutes());
        set('customTo', merged);
      }
      if (Platform.OS === 'android') setActivePicker(null);
    }
  };

  const formatDate = (d: Date | null) =>
    d
      ? d.toLocaleString(undefined, {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})
      : 'Tap to set';

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[s.overlay, {opacity: overlayAnim}]}>
          <Pressable style={s.overlayPress} onPress={close}>
            <BlurView intensity={24} tint="dark" style={s.blur} />
          </Pressable>
        </Animated.View>

        <Animated.View style={[s.sheet, {transform: [{translateY: slideAnim}]}]}>
          <View style={s.handleRow}>
            <View style={s.handle} />
          </View>

          <View style={s.titleRow}>
            <Text style={s.title}>Filters</Text>
            <Pressable onPress={reset} hitSlop={8}>
              <Text style={s.resetText}>Reset</Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.scroll}
            bounces={false}>

            {/* Location */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>Location</Text>
              <View style={s.locationInputWrap}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={local.locationLabel.trim() ? colors.accent : colors.muted}
                  style={s.locationIcon}
                />
                <TextInput
                  style={s.locationInput}
                  placeholder="City or neighbourhood…"
                  placeholderTextColor={colors.muted}
                  value={local.locationLabel}
                  onChangeText={(v) => set('locationLabel', v)}
                  returnKeyType="done"
                />
                {local.locationLabel.trim().length > 0 && (
                  <Pressable
                    hitSlop={8}
                    style={s.locationAction}
                    onPress={() => set('locationLabel', city || '')}>
                    <Ionicons name="close-circle" size={16} color={colors.muted} />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Price */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>Price</Text>
              <View style={s.chipRow}>
                {(['any', 'free', 'paid', 'custom'] as const).map((m) => (
                  <Pressable
                    key={m}
                    style={[s.chip, local.priceMode === m && s.chipActive]}
                    onPress={() => set('priceMode', m)}>
                    <Text style={[s.chipText, local.priceMode === m && s.chipTextActive]}>
                      {m === 'any' ? 'Any' : m === 'free' ? 'Free' : m === 'paid' ? 'Paid' : 'Custom'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {local.priceMode === 'custom' && (
                <View style={s.rangeRow}>
                  <View style={s.rangeField}>
                    <Text style={s.rangeLabel}>Min ($)</Text>
                    <TextInput
                      style={s.rangeInput}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      value={local.minPrice}
                      onChangeText={(v) => set('minPrice', v)}
                    />
                  </View>
                  <Text style={s.rangeDash}>–</Text>
                  <View style={s.rangeField}>
                    <Text style={s.rangeLabel}>Max ($)</Text>
                    <TextInput
                      style={s.rangeInput}
                      keyboardType="decimal-pad"
                      placeholder="10"
                      placeholderTextColor={colors.muted}
                      value={local.maxPrice}
                      onChangeText={(v) => set('maxPrice', v)}
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Game Type */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>Game Type</Text>
              <TextInput
                style={s.textInput}
                placeholder="e.g. Catan, Poker, Chess…"
                placeholderTextColor={colors.muted}
                value={local.gameType}
                onChangeText={(v) => set('gameType', v)}
              />
            </View>

            {/* Visibility */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>Visibility</Text>
              {(() => {
                const options: {value: Filters['visibility']; label: string}[] = [
                  {value: 'all', label: 'All Games'},
                  {value: 'public', label: 'Public'},
                  {value: 'friends_only', label: 'Friends Only'},
                ];
                const selected = options.find(o => o.value === local.visibility)!;
                return (
                  <>
                    <Pressable
                      style={[s.dropdown, visOpen && s.dropdownOpen]}
                      onPress={() => setVisOpen(v => !v)}>
                      <Text style={s.dropdownText}>{selected.label}</Text>
                      <Ionicons
                        name={visOpen ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={local.visibility !== 'all' ? colors.accent : colors.muted}
                      />
                    </Pressable>
                    {visOpen && (
                      <View style={s.dropdownMenu}>
                        {options.map((opt, i) => (
                          <Pressable
                            key={opt.value}
                            style={[s.dropdownItem, i < options.length - 1 && s.dropdownItemBorder]}
                            onPress={() => {
                              set('visibility', opt.value);
                              setVisOpen(false);
                            }}>
                            <Text style={[s.dropdownItemText, local.visibility === opt.value && s.dropdownItemTextActive]}>
                              {opt.label}
                            </Text>
                            {local.visibility === opt.value && (
                              <Ionicons name="checkmark" size={16} color={colors.accent} />
                            )}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </>
                );
              })()}
            </View>

            {/* Availability */}
            <View style={s.section}>
              <View style={s.toggleRow}>
                <View>
                  <Text style={s.sectionLabel}>Availability</Text>
                  <Text style={s.toggleSub}>Only show games with open spots</Text>
                </View>
                <Switch
                  value={local.availableOnly}
                  onValueChange={(v) => set('availableOnly', v)}
                  trackColor={{false: colors.border, true: colors.accentLight}}
                  thumbColor={local.availableOnly ? colors.accent : colors.bg2}
                />
              </View>
            </View>

            {/* Time */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>Time</Text>
              <View style={s.chipRow}>
                {(['earliest', 'latest', 'custom'] as const).map((t) => (
                  <Pressable
                    key={t}
                    style={[s.chip, local.timeSort === t && s.chipActive]}
                    onPress={() => set('timeSort', t)}>
                    <Text style={[s.chipText, local.timeSort === t && s.chipTextActive]}>
                      {t === 'earliest' ? 'Earliest' : t === 'latest' ? 'Latest' : 'Custom'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {local.timeSort === 'custom' && (
                <View style={s.dateRangeWrap}>
                  <View style={s.dateField}>
                    <Text style={s.rangeLabel}>From</Text>
                    <Pressable
                      style={[s.dateBtn, activePicker === 'from' && s.dateBtnActive]}
                      onPress={() => {
                        setPickerMode('date');
                        setActivePicker(activePicker === 'from' ? null : 'from');
                      }}>
                      <Ionicons name="calendar-outline" size={14} color={activePicker === 'from' ? colors.accent : colors.muted} />
                      <Text style={[s.dateBtnText, !local.customFrom && s.dateBtnPlaceholder]}>
                        {formatDate(local.customFrom)}
                      </Text>
                      {local.customFrom && (
                        <Pressable hitSlop={8} onPress={() => set('customFrom', null)}>
                          <Ionicons name="close-circle" size={14} color={colors.muted} />
                        </Pressable>
                      )}
                    </Pressable>
                  </View>

                  <View style={s.dateField}>
                    <Text style={s.rangeLabel}>To</Text>
                    <Pressable
                      style={[s.dateBtn, activePicker === 'to' && s.dateBtnActive]}
                      onPress={() => {
                        setPickerMode('date');
                        setActivePicker(activePicker === 'to' ? null : 'to');
                      }}>
                      <Ionicons name="calendar-outline" size={14} color={activePicker === 'to' ? colors.accent : colors.muted} />
                      <Text style={[s.dateBtnText, !local.customTo && s.dateBtnPlaceholder]}>
                        {formatDate(local.customTo)}
                      </Text>
                      {local.customTo && (
                        <Pressable hitSlop={8} onPress={() => set('customTo', null)}>
                          <Ionicons name="close-circle" size={14} color={colors.muted} />
                        </Pressable>
                      )}
                    </Pressable>
                  </View>

                  {activePicker !== null && (
                    <View style={s.pickerWrap}>
                      <DateTimePicker
                        value={activePicker === 'from' ? local.customFrom || new Date() : local.customTo || new Date()}
                        mode={pickerMode}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        themeVariant="light"
                        minimumDate={new Date()}
                        onChange={handleDateChange}
                      />
                      {Platform.OS === 'ios' && (
                        <View style={s.pickerActions}>
                          <Pressable
                            style={s.pickerModeBtn}
                            onPress={() => setPickerMode(pickerMode === 'date' ? 'time' : 'date')}>
                            <Ionicons
                              name={pickerMode === 'date' ? 'time-outline' : 'calendar-outline'}
                              size={14}
                              color={colors.accent}
                            />
                            <Text style={s.pickerModeBtnText}>
                              {pickerMode === 'date' ? 'Pick Time' : 'Pick Date'}
                            </Text>
                          </Pressable>
                          <Pressable style={s.pickerDoneBtn} onPress={() => setActivePicker(null)}>
                            <Text style={s.pickerDoneBtnText}>Done</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>
          </ScrollView>

          <View style={s.footer}>
            <Pressable style={s.applyBtn} onPress={apply}>
              <Text style={s.applyBtnText}>Apply Filters</Text>
            </Pressable>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: {flex: 1, justifyContent: 'flex-end'},
  overlay: {...StyleSheet.absoluteFillObject},
  overlayPress: {flex: 1},
  blur: {flex: 1},
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    maxHeight: SCREEN_HEIGHT * 0.88,
  },
  handleRow: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border},
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  title: {fontFamily: fonts.serif, fontSize: fontSizes.lg, color: colors.accentDark, fontWeight: '700'},
  resetText: {fontSize: fontSizes.md, color: colors.accent, fontWeight: '600', fontFamily: fonts.sans},
  scroll: {paddingHorizontal: spacing.xl, paddingBottom: spacing.xl},
  section: {marginBottom: spacing.xl},
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontFamily: fonts.sans,
    marginBottom: spacing.sm,
  },
  // Location
  locationRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  locationInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
  },
  locationInputWrapActive: {borderColor: colors.accent, backgroundColor: colors.accentLight},
  locationIcon: {marginRight: 6},
  locationInput: {
    flex: 1,
    paddingVertical: 10,
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    color: colors.text,
  },
  locationAction: {paddingLeft: 6},
  gpsBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationConfirmed: {
    marginTop: 5,
    fontSize: fontSizes.sm,
    color: colors.accent,
    fontFamily: fonts.sans,
  },
  locationError: {
    marginTop: 5,
    fontSize: fontSizes.sm,
    color: colors.red,
    fontFamily: fonts.sans,
  },
  // Chips
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    backgroundColor: colors.surface,
  },
  chipActive: {backgroundColor: colors.accentLight, borderColor: colors.accent},
  chipText: {fontSize: fontSizes.md, color: colors.text2, fontFamily: fonts.sans, fontWeight: '600'},
  chipTextActive: {color: colors.accent},
  // Price range
  rangeRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md},
  rangeField: {flex: 1},
  rangeLabel: {fontSize: 11, color: colors.muted, fontFamily: fonts.sans, marginBottom: 4},
  rangeInput: {
    backgroundColor: colors.surface2,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 9,
    paddingHorizontal: 12,
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    color: colors.text,
  },
  rangeDash: {color: colors.muted, fontSize: fontSizes.lg, marginTop: 18},
  // Game type
  textInput: {
    backgroundColor: colors.surface2,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    color: colors.text,
  },
  // Availability toggle
  toggleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  toggleSub: {fontSize: fontSizes.sm, color: colors.muted, fontFamily: fonts.sans, marginTop: 2},
  // Date range
  dateRangeWrap: {gap: spacing.sm, marginTop: spacing.sm},
  dateField: {},
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.surface2,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  dateBtnActive: {borderColor: colors.accent, backgroundColor: colors.accentLight},
  dateBtnText: {flex: 1, fontSize: fontSizes.body, color: colors.text, fontFamily: fonts.sans},
  dateBtnPlaceholder: {color: colors.muted},
  pickerWrap: {backgroundColor: colors.surface2, borderRadius: radii.md, overflow: 'hidden', marginTop: spacing.sm},
  pickerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pickerModeBtn: {flexDirection: 'row', alignItems: 'center', gap: 5},
  pickerModeBtnText: {fontSize: fontSizes.sm, color: colors.accent, fontFamily: fonts.sans, fontWeight: '600'},
  pickerDoneBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  pickerDoneBtnText: {color: colors.white, fontSize: fontSizes.sm, fontWeight: '700', fontFamily: fonts.sans},
  // Visibility dropdown
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface2,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  dropdownOpen: {
    borderColor: colors.accent,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dropdownText: {fontSize: fontSizes.body, color: colors.text, fontFamily: fonts.sans},
  dropdownMenu: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: colors.accent,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  dropdownItemBorder: {borderBottomWidth: 1, borderBottomColor: colors.border},
  dropdownItemText: {fontSize: fontSizes.body, color: colors.text2, fontFamily: fonts.sans},
  dropdownItemTextActive: {color: colors.accent, fontWeight: '600'},
  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.bg2,
  },
  applyBtn: {backgroundColor: colors.accent, borderRadius: radii.lg, paddingVertical: 14, alignItems: 'center'},
  applyBtnText: {color: colors.white, fontWeight: '700', fontSize: fontSizes.body, fontFamily: fonts.sans},
});
