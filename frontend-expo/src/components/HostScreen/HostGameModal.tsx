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
  Keyboard,
  LayoutAnimation,
  Platform,
  StatusBar,
  useColorScheme,
} from 'react-native';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {Ionicons} from '@expo/vector-icons';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SCREEN_WIDTH = Dimensions.get('window').width;
const DATE_PICKER_ESTIMATED_HEIGHT = Platform.OS === 'ios' ? 330 : 260;
const GAME_STEPS = ['Basics', 'Time & Place', 'Details'] as const;

type Visibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
type Bounds = {x: number; y: number; width: number; height: number};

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
  const insets = useSafeAreaInsets();

  const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
  const datePickerAnchorRef = useRef<View>(null);
  const datePickerWrapRef = useRef<View>(null);
  const pageTranslateX = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const confirmedRef = useRef(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [scrollAreaHeight, setScrollAreaHeight] = useState(0);
  const [scrollContentHeight, setScrollContentHeight] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [locationSearchText, setLocationSearchText] = useState('');
  const [datePickerPlacement, setDatePickerPlacement] = useState<'above' | 'below'>('below');
  const [datePickerAnchorBounds, setDatePickerAnchorBounds] = useState<Bounds | null>(null);
  const [datePickerBounds, setDatePickerBounds] = useState<Bounds | null>(null);

  const sheetContentScrollable = scrollContentHeight > scrollAreaHeight + 8;

  const basicStepComplete =
    title.trim().length > 0 &&
    type.trim().length > 0 &&
    Number.parseInt(spotsAvailable, 10) > 0;
  const timePlaceStepComplete = location.trim().length > 0 && !!startTime;
  const stepCanContinue = currentStep === 0 ? basicStepComplete : timePlaceStepComplete;

  useEffect(() => {
    if (showModal && location) {
      placesRef.current?.setAddressText(location);
      setLocationSearchText(location);
    }
    if (!showModal) {
      placesRef.current?.clear();
      setLocationSearchText('');
      setPlacesError(null);
      setShowDatePicker(false);
    }
  }, [showModal, location, setShowDatePicker]);

  useEffect(() => {
    if (showModal) {
      setCurrentStep(0);
      pageTranslateX.setValue(SCREEN_WIDTH);
      Animated.timing(pageTranslateX, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }).start();
    }
  }, [pageTranslateX, showModal]);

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

  const closeModal = () => {
    Keyboard.dismiss();
    setShowDatePicker(false);
    Animated.timing(pageTranslateX, {
      toValue: SCREEN_WIDTH,
      duration: 220,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const closeDatePickerFocus = () => {
    setShowDatePicker(false);
    setDatePickerBounds(null);
    setDatePickerAnchorBounds(null);
  };

  const handleFieldFocus = (field: string) => {
    closeDatePickerFocus();
    setFocusedField(field);
  };

  const resetTransientUi = () => {
    Keyboard.dismiss();
    closeDatePickerFocus();
    setFocusedField(null);
  };

  const handleNextStep = () => {
    resetTransientUi();
    setCurrentStep((step) => Math.min(step + 1, GAME_STEPS.length - 1));
  };

  const handlePreviousStep = () => {
    resetTransientUi();
    setCurrentStep((step) => Math.max(step - 1, 0));
  };

  const visibilityLabel = (value: Visibility) => {
    if (value === 'PUBLIC') return 'Public';
    if (value === 'FRIENDS_ONLY') return 'Friends';
    return 'Invite';
  };

  const openDateTimePicker = () => {
    Keyboard.dismiss();
    setFocusedField('startTime');
    if (!startTime) {
      setStartTime(new Date());
    }
    datePickerAnchorRef.current?.measureInWindow((_x, y, _width, height) => {
      const spaceBelow = SCREEN_HEIGHT - (y + height);
      const spaceAbove = y;
      setDatePickerAnchorBounds({x: _x, y, width: _width, height});
      setDatePickerPlacement(
        spaceBelow < DATE_PICKER_ESTIMATED_HEIGHT && spaceAbove > spaceBelow
          ? 'above'
          : 'below',
      );
    });
    setDatePickerMode('date');
    setShowDatePicker(true);
  };

  const pointInBounds = (x: number, y: number, bounds: Bounds | null) => {
    if (!bounds) return false;
    return (
      x >= bounds.x &&
      x <= bounds.x + bounds.width &&
      y >= bounds.y &&
      y <= bounds.y + bounds.height
    );
  };

  const handlePageTouchStart = (event: any) => {
    if (!showDatePicker) return false;

    const {pageX, pageY} = event.nativeEvent;
    const tappedDateField = pointInBounds(pageX, pageY, datePickerAnchorBounds);
    const tappedPicker = pointInBounds(pageX, pageY, datePickerBounds);

    if (!tappedDateField && !tappedPicker) {
      closeDatePickerFocus();
      setFocusedField(null);
    }

    return false;
  };

  const renderStepProgress = () => (
    <View style={styles.stepperRow}>
      {GAME_STEPS.map((step, index) => {
        const isActive = index === currentStep;
        const isComplete = index < currentStep;
        return (
          <React.Fragment key={step}>
            <View style={styles.stepperItem}>
              <View
                style={[
                  styles.stepperDot,
                  isActive && styles.stepperDotActive,
                  isComplete && styles.stepperDotComplete,
                ]}>
                <Text
                  style={[
                    styles.stepperDotText,
                    (isActive || isComplete) && styles.stepperDotTextActive,
                  ]}>
                  {isComplete ? <Ionicons name="checkmark" size={14} color={c.white} /> : index + 1}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.stepperLabel,
                  isActive && styles.stepperLabelActive,
                ]}>
                {step}
              </Text>
            </View>
            {index < GAME_STEPS.length - 1 && (
              <View
                style={[
                  styles.stepperConnector,
                  index < currentStep && styles.stepperConnectorComplete,
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );

  const renderBasicsStep = () => (
    <>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Game Title</Text>
        <TextInput
          style={[styles.textInput, focusedField === 'title' && styles.textInputFocused]}
          placeholder="e.g. Friday Catan Night"
          placeholderTextColor={c.muted}
          value={title}
          onChangeText={setTitle}
          onFocus={() => handleFieldFocus('title')}
          onBlur={() => setFocusedField(null)}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Game Type</Text>
        <TextInput
          style={[styles.textInput, focusedField === 'type' && styles.textInputFocused]}
          placeholder="Catan, Poker..."
          placeholderTextColor={c.muted}
          value={type}
          onChangeText={setType}
          onFocus={() => handleFieldFocus('type')}
          onBlur={() => setFocusedField(null)}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Max Players</Text>
        <TextInput
          style={[styles.textInput, focusedField === 'spots' && styles.textInputFocused]}
          placeholder="2-20"
          placeholderTextColor={c.muted}
          keyboardType="number-pad"
          value={spotsAvailable}
          onChangeText={setSpotsAvailable}
          onFocus={() => handleFieldFocus('spots')}
          onBlur={() => setFocusedField(null)}
        />
      </View>
    </>
  );

  const renderTimePlaceStep = () => (
    <>
      <View style={[styles.inputGroup, styles.locationInputGroup]}>
        <View style={styles.locationLabelRow}>
          <Text style={styles.inputLabel}>Location</Text>
        </View>
        <View style={styles.locationSearchWrap}>
          <Ionicons
            name="location-outline"
            size={18}
            color={focusedField === 'location' ? c.accent : c.muted}
            style={styles.locationSearchIcon}
          />
          <GooglePlacesAutocomplete
            ref={placesRef}
            placeholder="Search address or venue"
            onPress={(data, details) => {
              if (!details) return;
              confirmedRef.current = true;
              setPlacesError(null);
              const {lat, lng} = details.geometry.location;
              onLocationSelect(data.description, lat, lng);
              setLocationSearchText(data.description);
              placesRef.current?.setAddressText(data.description);
            }}
            onFail={() =>
              setPlacesError('Could not load suggestions. Check your connection.')
            }
            onNotFound={() => {
              setPlacesError('No matching locations found.');
            }}
            query={{
              key: process.env.EXPO_PUBLIC_GOOGLE_API_KEY,
              language: 'en',
            }}
            fetchDetails
            minLength={2}
            debounce={250}
            listViewDisplayed="auto"
            predefinedPlaces={[]}
            textInputProps={{
              placeholderTextColor: c.muted,
              onFocus: () => {
                handleFieldFocus('location');
                setPlacesError(null);
              },
              onBlur: () => {
                setFocusedField(null);
                setTimeout(() => {
                  if (!confirmedRef.current) {
                    placesRef.current?.clear();
                    onLocationClear();
                    if (locationSearchText.trim().length > 0) {
                      setPlacesError('Select a location from the dropdown.');
                    }
                  }
                  confirmedRef.current = false;
                }, 200);
              },
              onChangeText: (text) => {
                setLocationSearchText(text);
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
                styles.locationTextInput,
                focusedField === 'location' && styles.textInputFocused,
                {marginBottom: 0},
              ],
              textInputContainer: {backgroundColor: 'transparent'},
              listView: styles.dropdownList,
              row: styles.dropdownRowContainer,
              separator: styles.dropdownSeparator,
              poweredContainer: {display: 'none'},
            }}
            keyboardShouldPersistTaps="handled"
            enablePoweredByContainer={false}
          />
        </View>
        {placesError && (
          <Text style={styles.locationError}>{placesError}</Text>
        )}
      </View>

      <View style={[styles.inputGroup, showDatePicker && styles.datePickerInputGroupOpen]}>
        <Text style={styles.inputLabel}>Date & Time</Text>
        <View ref={datePickerAnchorRef}>
          <Pressable
            style={[styles.datePickerBtn, startTime && styles.datePickerBtnSelected]}
            onPress={openDateTimePicker}>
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
        </View>

        {showDatePicker && (
          <View
            ref={datePickerWrapRef}
            onLayout={() => {
              datePickerWrapRef.current?.measureInWindow((x, y, width, height) => {
                setDatePickerBounds({x, y, width, height});
              });
            }}
            style={[
              styles.datePickerWrap,
              datePickerPlacement === 'above'
                ? styles.datePickerWrapAbove
                : styles.datePickerWrapBelow,
            ]}>
            <View style={styles.datePickerModeTabs}>
              {(['date', 'time'] as const).map((mode) => (
                <Pressable
                  key={mode}
                  style={[
                    styles.datePickerModeTab,
                    datePickerMode === mode && styles.datePickerModeTabActive,
                  ]}
                  onPress={() => setDatePickerMode(mode)}>
                  <Ionicons
                    name={mode === 'date' ? 'calendar-outline' : 'time-outline'}
                    size={15}
                    color={datePickerMode === mode ? c.accent : c.muted}
                  />
                  <Text
                    style={[
                      styles.datePickerModeTabText,
                      datePickerMode === mode && styles.datePickerModeTabTextActive,
                    ]}>
                    {mode === 'date' ? 'Edit Date' : 'Edit Time'}
                  </Text>
                </Pressable>
              ))}
            </View>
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
                <Text style={styles.datePickerModeHint}>
                  {datePickerMode === 'date' ? 'Editing date' : 'Editing time'}
                </Text>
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
    </>
  );

  const renderDetailsStep = () => (
    <>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Entry Fee ($)</Text>
        <TextInput
          style={[styles.textInput, focusedField === 'price' && styles.textInputFocused]}
          placeholder="0 for free"
          placeholderTextColor={c.muted}
          keyboardType="decimal-pad"
          value={price}
          onChangeText={setPrice}
          onFocus={() => handleFieldFocus('price')}
          onBlur={() => setFocusedField(null)}
        />
        {price.length > 0 && parseFloat(price) > 10 && (
          <Text style={{color: c.red, fontSize: 12, marginTop: 4}}>
            Max entry fee is $10
          </Text>
        )}
      </View>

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
                {visibilityLabel(v)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.reviewBox}>
        <Text style={styles.reviewTitle}>Ready to post</Text>
        <Text style={styles.reviewLine} numberOfLines={1}>
          {title || 'Untitled game'} | {type || 'Game type'}
        </Text>
        <Text style={styles.reviewLine} numberOfLines={1}>
          {location || 'Location not selected'}
        </Text>
        <Text style={styles.reviewLine} numberOfLines={1}>
          {startTime
            ? startTime.toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            : 'Date and time not selected'}
          {' | '}
          {spotsAvailable || '0'} players
        </Text>
      </View>
    </>
  );

  const renderStepContent = () => {
    if (currentStep === 0) return renderBasicsStep();
    if (currentStep === 1) return renderTimePlaceStep();
    return renderDetailsStep();
  };

  const renderStepActions = () => {
    const isLastStep = currentStep === GAME_STEPS.length - 1;

    if (isLastStep) {
      return (
        <>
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
                {isEditMode ? 'Save Changes' : 'Post Game'}
              </Text>
            )}
          </Pressable>

          <View style={styles.stepActionRow}>
            <Pressable style={styles.secondaryStepBtn} onPress={handlePreviousStep}>
              <Ionicons name="chevron-back" size={18} color={c.text} />
              <Text style={styles.secondaryStepBtnText}>Back</Text>
            </Pressable>
            <Pressable style={styles.cancelStepBtn} onPress={closeModal}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>
        </>
      );
    }

    return (
      <>
        <Pressable
          style={({pressed}) => [
            styles.submitBtn,
            !stepCanContinue && styles.submitBtnDisabled,
            pressed && stepCanContinue && styles.submitBtnPressed,
          ]}
          disabled={!stepCanContinue}
          onPress={handleNextStep}>
          <Text style={styles.submitBtnText}>Next</Text>
        </Pressable>

        <View style={styles.stepActionRow}>
          {currentStep > 0 ? (
            <>
            <Pressable style={styles.secondaryStepBtn} onPress={handlePreviousStep}>
              <Ionicons name="chevron-back" size={18} color={c.text} />
              <Text style={styles.secondaryStepBtnText}>Back</Text>
            </Pressable>
              <Pressable style={styles.cancelStepBtn} onPress={closeModal}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            </>
          ) : (
            <Pressable style={styles.cancelStepBtnFull} onPress={closeModal}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          )}
        </View>
      </>
    );
  };

  return (
    <Modal
      visible={showModal}
      animationType="none"
      presentationStyle="overFullScreen"
      transparent
      statusBarTranslucent={false}>
      <View style={styles.pageModalBackdrop}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={c.surface}
        />
        <Animated.View
          style={[
            styles.modalContainer,
            {transform: [{translateX: pageTranslateX}]},
          ]}>
          <SafeAreaView
            style={[
              styles.pageSafeArea,
              {paddingTop: Math.max(insets.top, 24)},
            ]}
            edges={['bottom']}
            onStartShouldSetResponderCapture={handlePageTouchStart}>
            <View
              style={styles.sheetScrollArea}
              onLayout={(event) => setScrollAreaHeight(event.nativeEvent.layout.height)}>
              <FlatList
                showsVerticalScrollIndicator={sheetContentScrollable}
                persistentScrollbar={sheetContentScrollable}
                scrollEnabled={sheetContentScrollable}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                removeClippedSubviews={false}
                contentContainerStyle={styles.sheetScroll}
                bounces
                decelerationRate="normal"
                scrollEventThrottle={16}
                onScrollBeginDrag={() => {
                  if (showDatePicker) {
                    closeDatePickerFocus();
                    setFocusedField(null);
                  }
                }}
                onContentSizeChange={(_, height) => setScrollContentHeight(height)}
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
                    {renderStepProgress()}
                    {renderStepContent()}
                  </>
                }
              />
            </View>

            <View style={styles.pageFooter}>
              {renderStepActions()}
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}
