import React, {useRef, useEffect, useState, useMemo} from 'react';
import {
  Text,
  View,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  Modal,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {BlurView} from 'expo-blur';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {Ionicons} from '@expo/vector-icons';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';
import {useLocation} from '../../context/LocationContext';
import * as Location from 'expo-location';
import {useColorScheme} from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;

type Visibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';

interface HostGameModalProps {
  showModal: boolean;
  onClose: () => void;
  title: string;
  setTitle: (title: string) => void;
  type: string;
  setType: (type: string) => void;
  location: string;
  onLocationSelect: (address: string, lat: number, lng: number) => void;
  onLocationClear: () => void;
  spotsAvailable: string;
  setSpotsAvailable: (spots: string) => void;
  startTime: Date | null;
  setStartTime: (time: Date | null) => void;
  showDatePicker: boolean;
  setShowDatePicker: (show: boolean) => void;
  datePickerMode: 'date' | 'time';
  setDatePickerMode: (mode: 'date' | 'time') => void;
  price: string;
  setPrice: (price: string) => void;
  visibility: Visibility;
  setVisibility: (vis: Visibility) => void;
  focusedField: string | null;
  setFocusedField: (field: string | null) => void;
  canSubmit: boolean;
  submitting: boolean;
  handleCreate: () => void;
  isEditMode?: boolean;
  handleUpdate?: () => void;
}

export default function HostGameModal({
  showModal,
  onClose,
  title,
  setTitle,
  type,
  setType,
  location,
  onLocationSelect,
  onLocationClear,
  spotsAvailable,
  setSpotsAvailable,
  startTime,
  setStartTime,
  showDatePicker,
  setShowDatePicker,
  datePickerMode,
  setDatePickerMode,
  price,
  setPrice,
  visibility,
  setVisibility,
  focusedField,
  setFocusedField,
  canSubmit,
  submitting,
  handleCreate,
  isEditMode = false,
  handleUpdate,
}: HostGameModalProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
  const confirmedRef = useRef(false);
  const {coords} = useLocation();
  const [placesError, setPlacesError] = useState<string | null>(null);

  useEffect(() => {
    if (showModal && location) {
      placesRef.current?.setAddressText(location);
    }
    if (!showModal) {
      placesRef.current?.clear();
      setPlacesError(null);
    }
  }, [showModal, location]);

  useEffect(() => {
    if (showModal) openModal();
  }, [showModal]);

  const openModal = () => {
    slideAnim.setValue(SCREEN_HEIGHT);
    overlayAnim.setValue(0);
    Animated.parallel([
      Animated.spring(slideAnim, {toValue: 0, useNativeDriver: true, damping: 25, stiffness: 200}),
      Animated.timing(overlayAnim, {toValue: 1, duration: 250, useNativeDriver: true}),
    ]).start();
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true}),
      Animated.timing(overlayAnim, {toValue: 0, duration: 200, useNativeDriver: true}),
    ]).start(() => onClose());
  };

  return (
    <Modal visible={showModal} transparent animationType="none" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        {/* Blurred overlay */}
        <Animated.View style={[styles.overlay, {opacity: overlayAnim}]}>
          <Pressable style={styles.overlayPress} onPress={closeModal}>
            <BlurView intensity={24} tint={isDark ? 'dark' : 'light'} style={styles.blur} />
          </Pressable>
        </Animated.View>

        {/* Sliding sheet */}
        <Animated.View style={[styles.sheet, {transform: [{translateY: slideAnim}]}]}>
          <View style={styles.handleRow}>
            <View style={styles.handle} />
          </View>

          <FlatList
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetScroll}
            bounces={false}
            data={[]}
            renderItem={null}
            ListHeaderComponent={
              <>
                <Text style={styles.sheetTitle}>
                  {isEditMode ? 'Edit Game' : 'Host a Game'}
                </Text>
                <Text style={styles.sheetSub}>
                  {isEditMode ? 'Update your session details' : 'Fill in the details and go live'}
                </Text>

                {/* Title */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Game Title</Text>
                  <TextInput
                    style={[styles.textInput, focusedField === 'title' && styles.textInputFocused]}
                    placeholder="e.g. Friday Catan Night"
                    placeholderTextColor={c.muted}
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
                      style={[styles.textInput, focusedField === 'type' && styles.textInputFocused]}
                      placeholder="Catan, Poker…"
                      placeholderTextColor={c.muted}
                      value={type}
                      onChangeText={setType}
                      onFocus={() => setFocusedField('type')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.inputLabel}>Max Players</Text>
                    <TextInput
                      style={[styles.textInput, focusedField === 'spots' && styles.textInputFocused]}
                      placeholder="2–20"
                      placeholderTextColor={c.muted}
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
                  <View style={styles.locationLabelRow}>
                    <Text style={styles.inputLabel}>Location</Text>
                    {coords && (
                      <Pressable
                        onPress={async () => {
                          try {
                            const [place] = await Location.reverseGeocodeAsync({
                              latitude: coords.lat,
                              longitude: coords.lng,
                            });
                            const address = [place.name, place.street, place.city]
                              .filter(Boolean)
                              .join(', ');
                            onLocationSelect(address, coords.lat, coords.lng);
                          } catch {}
                        }}>
                        <Text style={styles.useCurrentLocation}>
                          <Ionicons name="locate" size={12} /> Use current location
                        </Text>
                      </Pressable>
                    )}
                  </View>
                  <GooglePlacesAutocomplete
                    ref={placesRef}
                    placeholder="Search address or venue"
                    fetchDetails
                    onPress={(data, details) => {
                      if (!details) return;
                      confirmedRef.current = true;
                      setPlacesError(null);
                      const {lat, lng} = details.geometry.location;
                      onLocationSelect(data.description, lat, lng);
                      placesRef.current?.setAddressText(data.structured_formatting.main_text);
                    }}
                    onFail={() =>
                      setPlacesError('Could not load suggestions. Check your connection.')
                    }
                    query={{
                      key: process.env.EXPO_PUBLIC_GOOGLE_API_KEY,
                      language: 'en',
                    }}
                    textInputProps={{
                      placeholderTextColor: c.muted,
                      onFocus: () => setFocusedField('location'),
                      onBlur: () => {
                        setFocusedField(null);
                        setTimeout(() => {
                          if (!confirmedRef.current) {
                            placesRef.current?.clear();
                            onLocationClear();
                          }
                          confirmedRef.current = false;
                        }, 200);
                      },
                      onChangeText: () => {
                        confirmedRef.current = false;
                        setPlacesError(null);
                        onLocationClear();
                      },
                    }}
                    renderRow={(data) => (
                      <View style={styles.dropdownRow}>
                        <View style={styles.dropdownIconWrap}>
                          <Ionicons name="location" size={16} color={c.accent} />
                        </View>
                        <View style={styles.dropdownTextWrap}>
                          <Text style={styles.dropdownMain} numberOfLines={1}>
                            {data.structured_formatting.main_text}
                          </Text>
                          <Text style={styles.dropdownSub} numberOfLines={1}>
                            {data.structured_formatting.secondary_text}
                          </Text>
                        </View>
                      </View>
                    )}
                    styles={{
                      textInput: [
                        styles.textInput,
                        focusedField === 'location' && styles.textInputFocused,
                        {marginBottom: 0},
                      ],
                      textInputContainer: {backgroundColor: 'transparent'},
                      listView: styles.dropdownList,
                      row: styles.dropdownRowContainer,
                      separator: styles.dropdownSeparator,
                      poweredContainer: {display: 'none'},
                    }}
                    enablePoweredByContainer={false}
                    keyboardShouldPersistTaps="handled"
                  />
                  {placesError && (
                    <Text style={styles.locationError}>{placesError}</Text>
                  )}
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
                      color={startTime ? c.accent : c.muted}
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
                      <Pressable hitSlop={8} onPress={() => setStartTime(null)}>
                        <Ionicons name="close-circle" size={18} color={c.muted} />
                      </Pressable>
                    )}
                  </Pressable>

                  {showDatePicker && (
                    <View style={styles.datePickerWrap}>
                      <DateTimePicker
                        value={startTime || new Date()}
                        mode={datePickerMode}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        themeVariant={isDark ? 'dark' : 'light'}
                        minimumDate={new Date()}
                        maximumDate={new Date(Date.now() + 28 * 24 * 60 * 60 * 1000)}
                        onChange={(event: DateTimePickerEvent, date?: Date) => {
                          if (event.type === 'dismissed') {
                            setShowDatePicker(false);
                            return;
                          }
                          if (date) {
                            if (datePickerMode === 'date') {
                              const merged = new Date(date);
                              if (startTime) {
                                merged.setHours(startTime.getHours(), startTime.getMinutes());
                              }
                              setStartTime(merged);
                              if (Platform.OS === 'android') setDatePickerMode('time');
                            } else {
                              const merged = new Date(startTime || date);
                              merged.setHours(date.getHours(), date.getMinutes());
                              setStartTime(merged);
                              if (Platform.OS === 'android') setShowDatePicker(false);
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
                              color={c.accent}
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
                    style={[styles.textInput, focusedField === 'price' && styles.textInputFocused]}
                    placeholder="0 for free"
                    placeholderTextColor={c.muted}
                    keyboardType="decimal-pad"
                    value={price}
                    onChangeText={setPrice}
                    onFocus={() => setFocusedField('price')}
                    onBlur={() => setFocusedField(null)}
                  />
                  {price.length > 0 && parseFloat(price) > 10 && (
                    <Text style={{color: c.red, fontSize: 12, marginTop: 4}}>
                      Max entry fee is $10
                    </Text>
                  )}
                </View>

                {/* Visibility */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Visibility</Text>
                  <View style={styles.visibilityRow}>
                    {(['PUBLIC', 'FRIENDS_ONLY', 'INVITE_ONLY'] as Visibility[]).map((v) => (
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
                    ))}
                  </View>
                </View>

                {/* Submit */}
                <Pressable
                  style={({pressed}) => [
                    styles.submitBtn,
                    (!canSubmit || submitting) && styles.submitBtnDisabled,
                    pressed && canSubmit && !submitting && styles.submitBtnPressed,
                  ]}
                  disabled={!canSubmit || submitting}
                  onPress={isEditMode ? handleUpdate : handleCreate}>
                  {submitting ? (
                    <ActivityIndicator color={c.white} size="small" />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      {isEditMode ? 'Save Changes' : 'Post Game 🎲'}
                    </Text>
                  )}
                </Pressable>

                <Pressable style={styles.cancelBtn} onPress={closeModal}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
              </>
            }
          />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
