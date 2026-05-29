import React, {useRef, useEffect, useState, useMemo} from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import {BlurView} from 'expo-blur';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {Ionicons} from '@expo/vector-icons';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';
import {useColors, fonts, fontSizes, spacing, radii} from '../../theme';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const KEYBOARD_SHEET_TOP_GAP = 72;
const MIN_KEYBOARD_SHEET_HEIGHT = SCREEN_HEIGHT * 0.48;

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

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    root: {flex: 1, justifyContent: 'flex-end'},
    overlay: {...StyleSheet.absoluteFillObject},
    overlayPress: {flex: 1},
    blur: {flex: 1},
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: radii.xxl,
      borderTopRightRadius: radii.xxl,
      maxHeight: SCREEN_HEIGHT * 0.88,
    },
    handleRow: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
    handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: c.border2},
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.md,
    },
    title: {
      fontSize: fontSizes.xl,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    resetText: {
      fontSize: fontSizes.md,
      color: c.accent,
      fontWeight: '600',
      fontFamily: fonts.sans,
    },
    scroll: {paddingHorizontal: spacing.xl, paddingBottom: spacing.huge},
    scrollArea: {
      flexShrink: 1,
      minHeight: 0,
    },
    scrollIndicator: {
      position: 'absolute',
      right: spacing.xl,
      bottom: spacing.sm,
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 4,
    },
    section: {marginBottom: spacing.xl},
    locationSection: {
      zIndex: 30,
      elevation: 30,
    },
    sectionLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
      marginBottom: spacing.sm,
    },
    locationInputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface2,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.md,
      paddingHorizontal: 12,
    },
    locationInputWrapActive: {
      borderColor: c.accent,
      backgroundColor: c.surface,
    },
    locationIcon: {marginRight: 6},
    locationInput: {
      flex: 1,
      paddingVertical: 10,
      fontFamily: fonts.sans,
      fontSize: fontSizes.body,
      color: c.text,
    },
    locationAction: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    locationActionPressed: {
      backgroundColor: c.surface2,
    },
    locationAutocompleteWrap: {
      position: 'relative',
      zIndex: 20,
      elevation: 20,
    },
    locationLeftButton: {
      width: 34,
      alignItems: 'flex-end',
      justifyContent: 'center',
      paddingRight: 6,
    },
    locationRightButton: {
      width: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    locationDropdownList: {
      position: 'absolute',
      top: 48,
      left: 0,
      right: 0,
      zIndex: 100,
      maxHeight: 220,
      marginTop: 6,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      overflow: 'hidden',
      elevation: 6,
      shadowColor: c.black,
      shadowOpacity: 0.10,
      shadowRadius: 12,
      shadowOffset: {width: 0, height: 4},
    },
    locationDropdownRowContainer: {
      paddingVertical: 0,
      paddingHorizontal: 0,
      backgroundColor: 'transparent',
    },
    locationDropdownRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 11,
      paddingHorizontal: 12,
    },
    locationDropdownIconWrap: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    locationDropdownTextWrap: {
      flex: 1,
      minWidth: 0,
    },
    locationDropdownMain: {
      fontSize: fontSizes.body,
      fontWeight: '600',
      color: c.text,
      fontFamily: fonts.sans,
    },
    locationDropdownSub: {
      fontSize: fontSizes.sm,
      color: c.muted,
      marginTop: 1,
      fontFamily: fonts.sans,
    },
    locationDropdownSeparator: {
      height: 1,
      backgroundColor: c.border,
      marginHorizontal: 12,
    },
    locationError: {
      marginTop: 5,
      fontSize: fontSizes.sm,
      color: c.red,
      fontFamily: fonts.sans,
    },
    chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
    chip: {
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.lg,
      paddingVertical: 7,
      backgroundColor: c.surface,
    },
    chipActive: {backgroundColor: c.accentLight, borderColor: c.accent},
    chipText: {
      fontSize: fontSizes.md,
      color: c.text2,
      fontFamily: fonts.sans,
      fontWeight: '600',
    },
    chipTextActive: {color: c.accent},
    rangeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    rangeField: {flex: 1},
    rangeLabel: {
      fontSize: 11,
      color: c.muted,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    rangeInput: {
      backgroundColor: c.surface2,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.md,
      paddingVertical: 9,
      paddingHorizontal: 12,
      fontFamily: fonts.sans,
      fontSize: fontSizes.body,
      color: c.text,
    },
    rangeDash: {color: c.muted, fontSize: fontSizes.lg, marginTop: 18},
    textInput: {
      backgroundColor: c.surface2,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.md,
      paddingVertical: 10,
      paddingHorizontal: 12,
      fontFamily: fonts.sans,
      fontSize: fontSizes.body,
      color: c.text,
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    toggleSub: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
      marginTop: 2,
    },
    dateRangeWrap: {gap: spacing.sm, marginTop: spacing.sm},
    dateField: {},
    dateBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      backgroundColor: c.surface2,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.md,
      paddingVertical: 10,
      paddingHorizontal: 12,
      marginTop: 4,
    },
    dateBtnActive: {borderColor: c.accent, backgroundColor: c.accentLight},
    dateBtnText: {
      flex: 1,
      fontSize: fontSizes.body,
      color: c.text,
      fontFamily: fonts.sans,
    },
    dateBtnPlaceholder: {color: c.muted},
    pickerWrap: {
      backgroundColor: c.surface2,
      borderRadius: radii.md,
      overflow: 'hidden',
      marginTop: spacing.sm,
    },
    pickerActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    pickerModeBtn: {flexDirection: 'row', alignItems: 'center', gap: 5},
    pickerModeBtnText: {
      fontSize: fontSizes.sm,
      color: c.accent,
      fontFamily: fonts.sans,
      fontWeight: '600',
    },
    pickerDoneBtn: {
      backgroundColor: c.accent,
      borderRadius: radii.sm,
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    pickerDoneBtnText: {
      color: c.white,
      fontSize: fontSizes.sm,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    dropdown: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.surface2,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radii.md,
      paddingVertical: 11,
      paddingHorizontal: 12,
    },
    dropdownOpen: {
      borderColor: c.accent,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },
    dropdownText: {
      fontSize: fontSizes.body,
      color: c.text,
      fontFamily: fonts.sans,
    },
    dropdownMenu: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderTopWidth: 0,
      borderColor: c.accent,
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
    dropdownItemBorder: {borderBottomWidth: 1, borderBottomColor: c.border},
    dropdownItemText: {
      fontSize: fontSizes.body,
      color: c.text2,
      fontFamily: fonts.sans,
    },
    dropdownItemTextActive: {color: c.accent, fontWeight: '600'},
    footer: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxl,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    applyBtn: {
      backgroundColor: c.accent,
      borderRadius: radii.lg,
      paddingVertical: 14,
      alignItems: 'center',
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    applyBtnText: {
      color: c.white,
      fontWeight: '700',
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
  });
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
  const c = useColors();
  const s = useMemo(() => makeStyles(c), [c]);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
  const confirmedCityRef = useRef(false);
  const ignoreTextChangeRef = useRef(false);

  const [local, setLocal] = useState<Filters>(filters);
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [pickerMode, setPickerMode] = useState<DatePickerMode>('date');
  const [visOpen, setVisOpen] = useState(false);
  const [locationFocused, setLocationFocused] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [scrollAreaHeight, setScrollAreaHeight] = useState(0);
  const [scrollContentHeight, setScrollContentHeight] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  const keyboardSheetMaxHeight = Math.max(
    MIN_KEYBOARD_SHEET_HEIGHT,
    SCREEN_HEIGHT - keyboardHeight - KEYBOARD_SHEET_TOP_GAP,
  );
  const sheetMaxHeight = keyboardHeight > 0
    ? Math.min(SCREEN_HEIGHT * 0.88, keyboardSheetMaxHeight)
    : SCREEN_HEIGHT * 0.88;
  const filterContentScrollable = scrollContentHeight > scrollAreaHeight + 8;
  const filterScrolledToBottom = scrollOffset + scrollAreaHeight >= scrollContentHeight - 24;
  const showFilterScrollIndicator = filterContentScrollable && !filterScrolledToBottom;

  useEffect(() => {
    if (visible) {
      setLocal(filters);
      slideAnim.setValue(SCREEN_HEIGHT);
      overlayAnim.setValue(0);
      Animated.parallel([
        Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, damping: 25, stiffness: 200}),
        Animated.timing(overlayAnim, {toValue: 1, duration: 250, useNativeDriver: true}),
      ]).start();
      ignoreTextChangeRef.current = filters.locationLabel.length > 0;
      placesRef.current?.setAddressText(filters.locationLabel);
      setPlacesError(null);
    } else {
      placesRef.current?.clear();
      setPlacesError(null);
    }
  }, [visible]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setLocal((prev) => ({...prev, [key]: value}));

  const clearCity = () => {
    confirmedCityRef.current = false;
    placesRef.current?.clear();
    set('locationLabel', '');
    setPlacesError(null);
  };

  const reset = () => {
    Keyboard.dismiss();
    confirmedCityRef.current = false;
    ignoreTextChangeRef.current = false;
    placesRef.current?.clear();
    setPlacesError(null);
    setLocationFocused(false);
    setActivePicker(null);
    setPickerMode('date');
    setVisOpen(false);
    setScrollOffset(0);
    setLocal(DEFAULT_FILTERS);
  };

  const handleDateChange = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'dismissed') { setActivePicker(null); return; }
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
      <View style={s.root}>
        <Animated.View style={[s.overlay, {opacity: overlayAnim}]}>
          <Pressable style={s.overlayPress} onPress={close}>
            <BlurView intensity={24} tint={isDark ? 'dark' : 'light'} style={s.blur} />
          </Pressable>
        </Animated.View>

        <Animated.View
          style={[
            s.sheet,
            {
              maxHeight: sheetMaxHeight,
              marginBottom: keyboardHeight,
              transform: [{translateY: slideAnim}],
            },
          ]}>
          <View style={s.handleRow}>
            <View style={s.handle} />
          </View>

          <View style={s.titleRow}>
            <Text style={s.title}>Filters</Text>
            <Pressable onPress={reset} hitSlop={8}>
              <Text style={s.resetText}>Reset</Text>
            </Pressable>
          </View>

          <View
            style={s.scrollArea}
            onLayout={(event) => setScrollAreaHeight(event.nativeEvent.layout.height)}>
            <FlatList
              showsVerticalScrollIndicator={filterContentScrollable}
              persistentScrollbar={filterContentScrollable}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              removeClippedSubviews={false}
              data={[]}
              renderItem={null}
              contentContainerStyle={s.scroll}
              bounces
              decelerationRate="normal"
              scrollEventThrottle={16}
              onContentSizeChange={(_, height) => setScrollContentHeight(height)}
              onScroll={(event) => setScrollOffset(event.nativeEvent.contentOffset.y)}
              ListHeaderComponent={
                <>
                {/* Location */}
                <View style={[s.section, s.locationSection]}>
                  <Text style={s.sectionLabel}>Location</Text>
                  <View style={s.locationAutocompleteWrap}>
                    <GooglePlacesAutocomplete
                      ref={placesRef}
                      placeholder="Select a city"
                      fetchDetails={false}
                      onPress={(data) => {
                        confirmedCityRef.current = true;
                        setPlacesError(null);
                        const cityLabel = data.structured_formatting?.main_text || data.description;
                        set('locationLabel', cityLabel);
                        ignoreTextChangeRef.current = true;
                        placesRef.current?.setAddressText(cityLabel);
                      }}
                      onFail={() =>
                        setPlacesError('Could not load city suggestions. Check your connection.')
                      }
                      query={{
                        key: process.env.EXPO_PUBLIC_GOOGLE_API_KEY,
                        language: 'en',
                        types: '(cities)',
                      }}
                      textInputProps={{
                        placeholderTextColor: c.muted,
                        returnKeyType: 'done',
                        onFocus: () => setLocationFocused(true),
                        onBlur: () => {
                          setLocationFocused(false);
                          setTimeout(() => {
                            if (!confirmedCityRef.current && !local.locationLabel.trim()) {
                              placesRef.current?.clear();
                            }
                            confirmedCityRef.current = false;
                          }, 200);
                        },
                        onChangeText: () => {
                          if (ignoreTextChangeRef.current) {
                            ignoreTextChangeRef.current = false;
                            return;
                          }
                          confirmedCityRef.current = false;
                          if (local.locationLabel) set('locationLabel', '');
                          setPlacesError(null);
                        },
                      }}
                      renderLeftButton={() => (
                        <View style={s.locationLeftButton}>
                          <Ionicons
                            name="location-outline"
                            size={16}
                            color={local.locationLabel.trim() ? c.accent : c.muted}
                          />
                        </View>
                      )}
                      renderRightButton={() =>
                        local.locationLabel.trim().length > 0 ? (
                          <Pressable
                            hitSlop={8}
                            style={({pressed}) => [s.locationRightButton, pressed && s.locationActionPressed]}
                            onPress={clearCity}>
                            <Ionicons name="close" size={16} color={c.muted} />
                          </Pressable>
                        ) : null
                      }
                      renderRow={(data) => (
                        <View style={s.locationDropdownRow}>
                          <View style={s.locationDropdownIconWrap}>
                            <Ionicons name="business-outline" size={15} color={c.accent} />
                          </View>
                          <View style={s.locationDropdownTextWrap}>
                            <Text style={s.locationDropdownMain} numberOfLines={1}>
                              {data.structured_formatting?.main_text || data.description}
                            </Text>
                            <Text style={s.locationDropdownSub} numberOfLines={1}>
                              {data.structured_formatting?.secondary_text || 'City'}
                            </Text>
                          </View>
                        </View>
                      )}
                      styles={{
                        container: {flex: 0},
                        textInputContainer: [
                          s.locationInputWrap,
                          locationFocused && s.locationInputWrapActive,
                          {paddingHorizontal: 0},
                        ],
                        textInput: [
                          s.locationInput,
                          {backgroundColor: 'transparent', marginBottom: 0, paddingHorizontal: 0},
                        ],
                        listView: s.locationDropdownList,
                        row: s.locationDropdownRowContainer,
                        separator: s.locationDropdownSeparator,
                        poweredContainer: {display: 'none'},
                      }}
                      enablePoweredByContainer={false}
                      keyboardShouldPersistTaps="handled"
                    />
                  </View>
                  {placesError && <Text style={s.locationError}>{placesError}</Text>}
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
                      placeholderTextColor={c.muted}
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
                      placeholderTextColor={c.muted}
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
                placeholderTextColor={c.muted}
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
                        color={local.visibility !== 'all' ? c.accent : c.muted}
                      />
                    </Pressable>
                    {visOpen && (
                      <View style={s.dropdownMenu}>
                        {options.map((opt, i) => (
                          <Pressable
                            key={opt.value}
                            style={[s.dropdownItem, i < options.length - 1 && s.dropdownItemBorder]}
                            onPress={() => { set('visibility', opt.value); setVisOpen(false); }}>
                            <Text style={[s.dropdownItemText, local.visibility === opt.value && s.dropdownItemTextActive]}>
                              {opt.label}
                            </Text>
                            {local.visibility === opt.value && (
                              <Ionicons name="checkmark" size={16} color={c.accent} />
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
                  trackColor={{false: c.border, true: c.accentLight}}
                  thumbColor={local.availableOnly ? c.accent : c.bg2}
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
                      onPress={() => { setPickerMode('date'); setActivePicker(activePicker === 'from' ? null : 'from'); }}>
                      <Ionicons name="calendar-outline" size={14} color={activePicker === 'from' ? c.accent : c.muted} />
                      <Text style={[s.dateBtnText, !local.customFrom && s.dateBtnPlaceholder]}>
                        {formatDate(local.customFrom)}
                      </Text>
                      {local.customFrom && (
                        <Pressable hitSlop={8} onPress={() => set('customFrom', null)}>
                          <Ionicons name="close-circle" size={14} color={c.muted} />
                        </Pressable>
                      )}
                    </Pressable>
                  </View>

                  <View style={s.dateField}>
                    <Text style={s.rangeLabel}>To</Text>
                    <Pressable
                      style={[s.dateBtn, activePicker === 'to' && s.dateBtnActive]}
                      onPress={() => { setPickerMode('date'); setActivePicker(activePicker === 'to' ? null : 'to'); }}>
                      <Ionicons name="calendar-outline" size={14} color={activePicker === 'to' ? c.accent : c.muted} />
                      <Text style={[s.dateBtnText, !local.customTo && s.dateBtnPlaceholder]}>
                        {formatDate(local.customTo)}
                      </Text>
                      {local.customTo && (
                        <Pressable hitSlop={8} onPress={() => set('customTo', null)}>
                          <Ionicons name="close-circle" size={14} color={c.muted} />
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
                        themeVariant={isDark ? 'dark' : 'light'}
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
                              color={c.accent}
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
                </>
              }
            />
            {showFilterScrollIndicator && (
              <View pointerEvents="none" style={s.scrollIndicator}>
                <Ionicons name="chevron-down" size={18} color={c.accent} />
              </View>
            )}
          </View>

          <View style={s.footer}>
            <Pressable
              style={({pressed}) => [s.applyBtn, pressed && {opacity: 0.88}]}
              onPress={apply}>
              <Text style={s.applyBtnText}>Apply Filters</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
