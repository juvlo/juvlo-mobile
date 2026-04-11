import React, {useState, useEffect, useCallback} from 'react';
import {Text, View, ScrollView, Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAuth} from '../context/AuthContext';
import ActiveSessionCard from '../components/HostScreen/ActiveSessionCard';
import HostGameModal from '../components/HostScreen/HostGameModal';
import LoadingState from '../components/HostScreen/LoadingState';
import ErrorState from '../components/HostScreen/ErrorState';
import EmptyState from '../components/HostScreen/EmptyState';
import {colors} from '../theme';
import {styles} from './styles/HostScreenStyles';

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
    price: number;
    priceDest: 'TO_HOST' | 'TO_VENUE' | null;
    visibility: Visibility;
    host: {id: number; userName: string};
    participants: {profile: {id: number; userName: string}}[];
  };
} | null;

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    console.warn('parseApiResponse: response is not valid JSON', {status: res.status, text});
  }
  return {json, text};
}

export default function HostScreen() {
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [activeSession, setActiveSession] = useState<ActiveSessionData>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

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
      const {json, text} = await parseApiResponse(res);
      console.log('fetchActiveSession response', {status: res.status, ok: res.ok, json, text});
      if (!res.ok) {
        const message = json?.message || `Failed to load: ${text.slice(0, 200)}`;
        throw new Error(message);
      }
      setActiveSession(json?.activeSession ?? null);
    } catch (e: any) {
      setError(e.message || 'Unknown fetch error');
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
      setShowModal(true);
    }
  }, [loading, error, activeSession]);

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

  const handleCancel = () => {
    Alert.alert(
      'Cancel Session',
      'Are you sure you want to cancel this session? This cannot be undone.',
      [
        {text: 'No', style: 'cancel'},
        {
          text: 'Cancel Session',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${activeSession!.session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({status: 'CANCELLED'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert(
                  'Error',
                  json?.message || `Could not cancel session: ${text.slice(0, 200)}`,
                );
                return;
              }
              fetchActiveSession();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleOpenEdit = () => {
    if (!activeSession) return;
    const {session} = activeSession;
    setTitle(session.title);
    setType(session.type);
    setLocation(session.location);
    setSpotsAvailable(String(session.spotsAvailable));
    setStartTime(new Date(session.startTime));
    setPrice(session.price > 0 ? String(session.price) : '');
    setPriceDest(session.priceDest ?? 'TO_HOST');
    setVisibility(session.visibility);
    setIsEditMode(true);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    if (isEditMode) {
      setIsEditMode(false);
      resetForm();
    }
  };

  const handleUpdate = async () => {
    if (!activeSession) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/${activeSession.session.id}`, {
        method: 'PUT',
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
      const {json, text} = await parseApiResponse(res);
      if (!res.ok) {
        Alert.alert('Error', json?.message || `Could not update session: ${text.slice(0, 200)}`);
        return;
      }
      setShowModal(false);
      setIsEditMode(false);
      resetForm();
      Alert.alert('Game Updated', `"${json.session.title}" has been updated.`);
      fetchActiveSession();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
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
      const {json, text} = await parseApiResponse(res);
      console.log('createSession response', {status: res.status, ok: res.ok, json, text});
      if (!res.ok) {
        Alert.alert('Error', json?.message || `Could not create session: ${text.slice(0, 200)}`);
        return;
      }
      setShowModal(false);
      resetForm();
      Alert.alert('Game Created 🎉', `"${json.session.title}" is live! Players can find you.`);
      fetchActiveSession();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Main render ──

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={fetchActiveSession} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {activeSession ? (
        <>
          <View style={styles.header}>
            <Text style={styles.title}>Host</Text>
            <Text style={styles.subtitle}>You have an active session</Text>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            <ActiveSessionCard
              activeSession={activeSession}
              onEdit={handleOpenEdit}
              onCancel={handleCancel}
            />
          </ScrollView>
        </>
      ) : (
        <EmptyState onHostGame={() => setShowModal(true)} />
      )}
      <HostGameModal
        showModal={showModal}
        onClose={handleCloseModal}
        title={title}
        setTitle={setTitle}
        type={type}
        setType={setType}
        location={location}
        setLocation={setLocation}
        spotsAvailable={spotsAvailable}
        setSpotsAvailable={setSpotsAvailable}
        startTime={startTime}
        setStartTime={setStartTime}
        showDatePicker={showDatePicker}
        setShowDatePicker={setShowDatePicker}
        datePickerMode={datePickerMode}
        setDatePickerMode={setDatePickerMode}
        price={price}
        setPrice={setPrice}
        priceDest={priceDest}
        setPriceDest={setPriceDest}
        visibility={visibility}
        setVisibility={setVisibility}
        focusedField={focusedField}
        setFocusedField={setFocusedField}
        canSubmit={canSubmit}
        submitting={submitting}
        handleCreate={handleCreate}
        isEditMode={isEditMode}
        handleUpdate={handleUpdate}
      />
    </SafeAreaView>
  );
}
