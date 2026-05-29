import React, {useState, useEffect, useCallback} from 'react';
import {Text, View, ScrollView, Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {useAuth} from '../context/AuthContext';
import ActiveSessionCard from '../components/HostScreen/ActiveSessionCard';
import HostGameModal from '../components/HostScreen/HostGameModal';
import LoadingState from '../components/HostScreen/LoadingState';
import ErrorState from '../components/HostScreen/ErrorState';
import EmptyState from '../components/HostScreen/EmptyState';
import {colors} from '../theme';
import {styles} from './styles/HostScreenStyles';

const MIN_SKELETON_LOADING_MS = 1500;

type Visibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';

type ActiveSessionData = {
  role: 'host' | 'player';
  session: {
    id: number;
    title: string;
    type: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    status: 'OPEN' | 'INPROGRESS';
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
    price: number;
    visibility: Visibility;
    host: {id: number; userName: string};
    participants: {id: number; profile: {id: number; userName: string}}[];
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
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [spotsAvailable, setSpotsAvailable] = useState('');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time'>('date');
  const [price, setPrice] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('PUBLIC');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const canSubmit =
    title.trim().length > 0 &&
    type.trim().length > 0 &&
    location.trim().length > 0 &&
    latitude !== null &&
    longitude !== null &&
    parseInt(spotsAvailable) >= 2 &&
    startTime !== null &&
    (price === '' || parseFloat(price) <= 10);

  const fetchActiveSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    const fetchStart = Date.now();
    try {
      const res = await fetch(`${apiUrl}/api/sessions/active`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      const {json, text} = await parseApiResponse(res);
      if (!res.ok) {
        const message = json?.message || `Failed to load: ${text.slice(0, 200)}`;
        throw new Error(message);
      }
      setActiveSession(json?.activeSession ?? null);
    } catch (e: any) {
      setError(e.message || 'Unknown fetch error');
    } finally {
      const elapsed = Date.now() - fetchStart;
      const remaining = Math.max(0, MIN_SKELETON_LOADING_MS - elapsed);
      setTimeout(() => setLoading(false), remaining);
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
    setLatitude(null);
    setLongitude(null);
    setSpotsAvailable('');
    setStartTime(null);
    setShowDatePicker(false);
    setPrice('');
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
    setLatitude(session.latitude ?? null);
    setLongitude(session.longitude ?? null);
    setSpotsAvailable(String(session.spotsAvailable));
    setStartTime(new Date(session.startTime));
    setPrice(session.price > 0 ? String(session.price) : '');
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
          latitude,
          longitude,
          spotsAvailable: parseInt(spotsAvailable),
          startTime: startTime!.toISOString(),
          price: price ? parseFloat(price) : 0,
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
          latitude,
          longitude,
          spotsAvailable: parseInt(spotsAvailable),
          startTime: startTime!.toISOString(),
          price: price ? parseFloat(price) : 0,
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
      const createdSessionId = json.session?.id;
      if (visibility === 'INVITE_ONLY' && createdSessionId) {
        resetForm();
        fetchActiveSession();
        router.push(`/invite-users?sessionId=${createdSessionId}`);
        return;
      }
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
        onLocationSelect={(address, lat, lng) => {
          setLocation(address);
          setLatitude(lat);
          setLongitude(lng);
        }}
        onLocationClear={() => {
          setLocation('');
          setLatitude(null);
          setLongitude(null);
        }}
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
