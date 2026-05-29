import React, {useMemo, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';

const SCREEN_HEIGHT = Dimensions.get('window').height;

type Filters = {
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

const DEFAULT_FILTERS: Filters = {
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

const colors = {
  bg: '#f6f3ee',
  surface: '#ffffff',
  surface2: '#f5f2ed',
  border: '#e3ded6',
  text: '#231f20',
  text2: '#4f4842',
  muted: '#8b8278',
  accent: '#22a06b',
  accentLight: '#e7f6ef',
  white: '#ffffff',
  black: '#000000',
};

export default function FilterSheetTemplate({
  visible,
  filters,
  onClose,
  onApply,
}: {
  visible: boolean;
  filters: Filters;
  onClose: () => void;
  onApply: (filters: Filters) => void;
}) {
  const s = useMemo(() => styles, []);
  const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [local, setLocal] = useState<Filters>(filters);
  const [visOpen, setVisOpen] = useState(false);
  const [locationFocused, setLocationFocused] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [scrollAreaHeight, setScrollAreaHeight] = useState(0);
  const [scrollContentHeight, setScrollContentHeight] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  const sheetMaxHeight = keyboardHeight > 0
    ? Math.min(SCREEN_HEIGHT * 0.88, Math.max(SCREEN_HEIGHT * 0.48, SCREEN_HEIGHT - keyboardHeight - 72))
    : SCREEN_HEIGHT * 0.88;
  const isScrollable = scrollContentHeight > scrollAreaHeight + 8;
  const showScrollCue = isScrollable && scrollOffset + scrollAreaHeight < scrollContentHeight - 24;

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setLocal(prev => ({...prev, [key]: value}));

  const reset = () => {
    Keyboard.dismiss();
    placesRef.current?.clear();
    setLocationFocused(false);
    setVisOpen(false);
    setScrollOffset(0);
    setLocal(DEFAULT_FILTERS);
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <View style={s.root}>
        <Pressable style={s.backdrop} onPress={onClose} />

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

          <View style={s.scrollArea} onLayout={event => setScrollAreaHeight(event.nativeEvent.layout.height)}>
            <FlatList
              data={[]}
              renderItem={null}
              showsVerticalScrollIndicator={isScrollable}
              persistentScrollbar={isScrollable}
              keyboardShouldPersistTaps="handled"
              removeClippedSubviews={false}
              contentContainerStyle={s.scrollContent}
              scrollEventThrottle={16}
              onContentSizeChange={(_, height) => setScrollContentHeight(height)}
              onScroll={event => setScrollOffset(event.nativeEvent.contentOffset.y)}
              ListHeaderComponent={
                <>
                  <View style={[s.section, s.locationSection]}>
                    <Text style={s.sectionLabel}>Location</Text>
                    <GooglePlacesAutocomplete
                      ref={placesRef}
                      placeholder="Select a city"
                      fetchDetails={false}
                      onPress={(data) => {
                        const cityLabel = data.structured_formatting?.main_text || data.description;
                        set('locationLabel', cityLabel);
                        placesRef.current?.setAddressText(cityLabel);
                      }}
                      query={{
                        key: process.env.EXPO_PUBLIC_GOOGLE_API_KEY,
                        language: 'en',
                        types: '(cities)',
                      }}
                      textInputProps={{
                        placeholderTextColor: colors.muted,
                        onFocus: () => setLocationFocused(true),
                        onBlur: () => setLocationFocused(false),
                        onChangeText: () => local.locationLabel && set('locationLabel', ''),
                      }}
                      renderLeftButton={() => (
                        <View style={s.locationLeftButton}>
                          <Ionicons name="location-outline" size={16} color={local.locationLabel ? colors.accent : colors.muted} />
                        </View>
                      )}
                      renderRightButton={() =>
                        local.locationLabel ? (
                          <Pressable
                            style={s.locationRightButton}
                            onPress={() => {
                              placesRef.current?.clear();
                              set('locationLabel', '');
                            }}>
                            <Ionicons name="close" size={16} color={colors.muted} />
                          </Pressable>
                        ) : null
                      }
                      renderRow={(data) => (
                        <View style={s.cityRow}>
                          <Ionicons name="business-outline" size={15} color={colors.accent} />
                          <View style={s.cityTextWrap}>
                            <Text style={s.cityMain} numberOfLines={1}>{data.structured_formatting?.main_text || data.description}</Text>
                            <Text style={s.citySub} numberOfLines={1}>{data.structured_formatting?.secondary_text || 'City'}</Text>
                          </View>
                        </View>
                      )}
                      styles={{
                        container: {flex: 0},
                        textInputContainer: [s.inputShell, locationFocused && s.inputShellFocused],
                        textInput: s.locationInput,
                        listView: s.cityList,
                        row: s.cityRowContainer,
                        separator: s.citySeparator,
                        poweredContainer: {display: 'none'},
                      }}
                      enablePoweredByContainer={false}
                    />
                  </View>

                  <View style={s.section}>
                    <Text style={s.sectionLabel}>Price</Text>
                    <View style={s.chipRow}>
                      {(['any', 'free', 'paid', 'custom'] as const).map(mode => (
                        <Pressable key={mode} style={[s.chip, local.priceMode === mode && s.chipOn]} onPress={() => set('priceMode', mode)}>
                          <Text style={[s.chipText, local.priceMode === mode && s.chipTextOn]}>
                            {mode === 'any' ? 'Any' : mode === 'free' ? 'Free' : mode === 'paid' ? 'Paid' : 'Custom'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    {local.priceMode === 'custom' && (
                      <View style={s.rangeRow}>
                        <TextInput style={s.textInput} placeholder="Min $" keyboardType="decimal-pad" value={local.minPrice} onChangeText={value => set('minPrice', value)} />
                        <TextInput style={s.textInput} placeholder="Max $" keyboardType="decimal-pad" value={local.maxPrice} onChangeText={value => set('maxPrice', value)} />
                      </View>
                    )}
                  </View>

                  <View style={s.section}>
                    <Text style={s.sectionLabel}>Game Type</Text>
                    <TextInput style={s.textInput} placeholder="e.g. Catan, Poker, Chess" value={local.gameType} onChangeText={value => set('gameType', value)} />
                  </View>

                  <View style={s.section}>
                    <Text style={s.sectionLabel}>Visibility</Text>
                    <Pressable style={[s.dropdown, visOpen && s.dropdownOpen]} onPress={() => setVisOpen(open => !open)}>
                      <Text style={s.dropdownText}>{local.visibility === 'all' ? 'All Games' : local.visibility === 'public' ? 'Public' : 'Friends Only'}</Text>
                      <Ionicons name={visOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
                    </Pressable>
                    {visOpen && (
                      <View style={s.dropdownMenu}>
                        {[
                          ['all', 'All Games'],
                          ['public', 'Public'],
                          ['friends_only', 'Friends Only'],
                        ].map(([value, label]) => (
                          <Pressable key={value} style={s.dropdownItem} onPress={() => { set('visibility', value as Filters['visibility']); setVisOpen(false); }}>
                            <Text style={s.dropdownItemText}>{label}</Text>
                            {local.visibility === value && <Ionicons name="checkmark" size={16} color={colors.accent} />}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>

                  <View style={s.section}>
                    <View style={s.toggleRow}>
                      <View>
                        <Text style={s.sectionLabel}>Availability</Text>
                        <Text style={s.helperText}>Only show games with open spots</Text>
                      </View>
                      <Switch value={local.availableOnly} onValueChange={value => set('availableOnly', value)} />
                    </View>
                  </View>

                  <View style={s.section}>
                    <Text style={s.sectionLabel}>Time</Text>
                    <View style={s.chipRow}>
                      {(['earliest', 'latest', 'custom'] as const).map(mode => (
                        <Pressable key={mode} style={[s.chip, local.timeSort === mode && s.chipOn]} onPress={() => set('timeSort', mode)}>
                          <Text style={[s.chipText, local.timeSort === mode && s.chipTextOn]}>
                            {mode === 'earliest' ? 'Earliest' : mode === 'latest' ? 'Latest' : 'Custom'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </>
              }
            />
            {showScrollCue && (
              <View pointerEvents="none" style={s.scrollCue}>
                <Ionicons name="chevron-down" size={18} color={colors.accent} />
              </View>
            )}
          </View>

          <View style={s.footer}>
            <Pressable style={s.applyBtn} onPress={() => onApply(local)}>
              <Text style={s.applyText}>Apply Filters</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, justifyContent: 'flex-end'},
  backdrop: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(30, 28, 24, 0.28)'},
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: SCREEN_HEIGHT * 0.88,
  },
  handleRow: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border},
  titleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12},
  title: {fontSize: 22, fontWeight: '800', color: colors.text},
  resetText: {fontSize: 15, color: colors.accent, fontWeight: '700'},
  scrollArea: {flexShrink: 1, minHeight: 0},
  scrollContent: {paddingHorizontal: 20, paddingBottom: 48},
  scrollCue: {
    position: 'absolute',
    right: 20,
    bottom: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  section: {marginBottom: 20},
  locationSection: {zIndex: 30, elevation: 30},
  sectionLabel: {fontSize: 11, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', marginBottom: 8},
  inputShell: {flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12},
  inputShellFocused: {borderColor: colors.accent, backgroundColor: colors.surface},
  locationLeftButton: {width: 34, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 6},
  locationRightButton: {width: 38, alignItems: 'center', justifyContent: 'center'},
  locationInput: {flex: 1, height: 44, backgroundColor: 'transparent', color: colors.text, paddingHorizontal: 0},
  cityList: {position: 'absolute', top: 48, left: 0, right: 0, zIndex: 100, maxHeight: 220, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden'},
  cityRowContainer: {paddingVertical: 0, paddingHorizontal: 0, backgroundColor: 'transparent'},
  cityRow: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 12},
  cityTextWrap: {flex: 1, minWidth: 0},
  cityMain: {fontSize: 15, fontWeight: '700', color: colors.text},
  citySub: {fontSize: 13, color: colors.muted, marginTop: 1},
  citySeparator: {height: 1, backgroundColor: colors.border, marginHorizontal: 12},
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {borderWidth: 1.5, borderColor: colors.border, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.surface},
  chipOn: {backgroundColor: colors.accentLight, borderColor: colors.accent},
  chipText: {fontSize: 14, color: colors.text2, fontWeight: '700'},
  chipTextOn: {color: colors.accent},
  rangeRow: {flexDirection: 'row', gap: 8, marginTop: 12},
  textInput: {flex: 1, backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, color: colors.text},
  dropdown: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 12},
  dropdownOpen: {borderColor: colors.accent, borderBottomLeftRadius: 0, borderBottomRightRadius: 0},
  dropdownText: {fontSize: 15, color: colors.text, fontWeight: '600'},
  dropdownMenu: {backgroundColor: colors.surface, borderWidth: 1.5, borderTopWidth: 0, borderColor: colors.accent, borderBottomLeftRadius: 12, borderBottomRightRadius: 12, overflow: 'hidden'},
  dropdownItem: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 12},
  dropdownItemText: {fontSize: 15, color: colors.text2},
  toggleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  helperText: {fontSize: 13, color: colors.muted},
  footer: {paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border},
  applyBtn: {backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center'},
  applyText: {color: colors.white, fontWeight: '800', fontSize: 15},
});
