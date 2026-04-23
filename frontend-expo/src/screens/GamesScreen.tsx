import React, {useState} from 'react';
import {Text, View, ScrollView, Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, router} from 'expo-router';
import {useCallback} from 'react';
import {useAuth} from '../context/AuthContext';
import {useActiveSession} from '../context/ActiveSessionContext';
import ActiveSessionCard from '../components/HostScreen/ActiveSessionCard';
import HostGameModal from '../components/HostScreen/HostGameModal';
import LoadingState from '../components/HostScreen/LoadingState';
import ErrorState from '../components/HostScreen/ErrorState';
import EmptyState from '../components/HostScreen/EmptyState';
import {styles} from './styles/HostScreenStyles';

type Visibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return {json, text};
}

export default function GamesScreen() {
  const {token} = useAuth();
  const {activeSession, loading, refresh} = useActiveSession();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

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

  // Refresh the active session every time the tab comes into focus
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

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

  // ── Host actions ────────────────────────────────────────────────────────────

  const handleEndGame = () => {
    Alert.alert(
      'End Game',
      'Are you sure you want to end the game? You will then pick the winner.',
      [
        {text: 'Not yet', style: 'cancel'},
        {
          text: 'End Game',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${activeSession!.session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'CLOSED'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not end game: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
              router.push('/log-result');
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleCardPress = () => {
    const s = activeSession;
    if (!s) return;
    if (s.session.status === 'CLOSED' && s.role === 'host') {
      router.push(s.session.gameResult ? '/result-status' : '/log-result');
    } else if (s.session.status === 'CLOSED' && s.role === 'player') {
      router.push(s.session.gameResult ? '/confirm-result' : '/game-detail');
    } else {
      router.push('/game-detail');
    }
  };

  const handleStartGame = () => {
    Alert.alert('Start Game', 'This will lock the session and begin the game. Ready?', [
      {text: 'Not yet', style: 'cancel'},
      {
        text: 'Start Game',
        onPress: async () => {
          try {
            const res = await fetch(
              `${apiUrl}/api/sessions/${activeSession!.session.id}/status`,
              {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                body: JSON.stringify({status: 'INPROGRESS'}),
              },
            );
            const {json, text} = await parseApiResponse(res);
            if (!res.ok) {
              Alert.alert('Error', json?.message || `Could not start game: ${text.slice(0, 200)}`);
              return;
            }
            refresh();
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Game',
      'Are you sure you want to cancel this game? This cannot be undone.',
      [
        {text: 'No', style: 'cancel'},
        {
          text: 'Cancel Game',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${activeSession!.session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'CANCELLED'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not cancel: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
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
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({
          title: title.trim(), type: type.trim(), location: location.trim(),
          latitude, longitude, spotsAvailable: parseInt(spotsAvailable),
          startTime: startTime!.toISOString(), price: price ? parseFloat(price) : 0, visibility,
        }),
      });
      const {json, text} = await parseApiResponse(res);
      if (!res.ok) {
        Alert.alert('Error', json?.message || `Could not update: ${text.slice(0, 200)}`);
        return;
      }
      setShowModal(false);
      setIsEditMode(false);
      resetForm();
      Alert.alert('Game Updated', `"${json.session.title}" has been updated.`);
      refresh();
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
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({
          title: title.trim(), type: type.trim(), location: location.trim(),
          latitude, longitude, spotsAvailable: parseInt(spotsAvailable),
          startTime: startTime!.toISOString(), price: price ? parseFloat(price) : 0, visibility,
        }),
      });
      const {json, text} = await parseApiResponse(res);
      if (!res.ok) {
        Alert.alert('Error', json?.message || `Could not create: ${text.slice(0, 200)}`);
        return;
      }
      setShowModal(false);
      resetForm();
      Alert.alert('Game Created 🎉', `"${json.session.title}" is live!`);
      refresh();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) return <LoadingState />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {activeSession ? (
        <>
          <View style={styles.header}>
            <Text style={styles.title}>Games</Text>
            <Text style={styles.subtitle}>
              {activeSession.role === 'host' ? 'You are hosting a game' : 'You are in a game'}
            </Text>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <ActiveSessionCard
              activeSession={activeSession}
              onPress={handleCardPress}
              onEdit={activeSession.role === 'host' ? handleOpenEdit : undefined}
              onCancel={activeSession.role === 'host' ? handleCancel : undefined}
              onStartGame={activeSession.role === 'host' ? handleStartGame : undefined}
              onEndGame={activeSession.role === 'host' ? handleEndGame : undefined}
            />
          </ScrollView>
        </>
      ) : (
        // No active game — show empty state with Host a Game button
        <EmptyState onHostGame={() => setShowModal(true)} />
      )}

      <HostGameModal
        showModal={showModal}
        onClose={handleCloseModal}
        title={title} setTitle={setTitle}
        type={type} setType={setType}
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
        spotsAvailable={spotsAvailable} setSpotsAvailable={setSpotsAvailable}
        startTime={startTime} setStartTime={setStartTime}
        showDatePicker={showDatePicker} setShowDatePicker={setShowDatePicker}
        datePickerMode={datePickerMode} setDatePickerMode={setDatePickerMode}
        price={price} setPrice={setPrice}
        visibility={visibility} setVisibility={setVisibility}
        focusedField={focusedField} setFocusedField={setFocusedField}
        canSubmit={canSubmit} submitting={submitting}
        handleCreate={handleCreate}
        isEditMode={isEditMode} handleUpdate={handleUpdate}
      />
    </SafeAreaView>
  );
}
