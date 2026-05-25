import React, {createContext, useContext, useState, useEffect, useCallback, useRef} from 'react';
import {Alert, AppState, AppStateStatus, Linking as RNLinking, Platform} from 'react-native';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import {useAuth} from './AuthContext';

const LOCATION_KEY = 'user_location';

type Coords = {lat: number; lng: number};

type LocationContextType = {
  coords: Coords | null;
  city: string | null;
  permissionGranted: boolean | null;
  requestLocation: () => Promise<void>;
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({children}: {children: React.ReactNode}) {
  const {isAuthenticated, isLoading: authLoading} = useAuth();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);
  const refreshingRef = useRef(false);
  const promptVisibleRef = useRef(false);

  // Restore persisted location on startup
  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(LOCATION_KEY);
        if (stored) {
          const {coords: c, city: ct} = JSON.parse(stored);
          setCoords(c);
          setCity(ct);
        }
      } catch {}
    })();
  }, []);

  const showLocationPrompt = useCallback((message: string, openSettings = false) => {
    if (promptVisibleRef.current) return;
    promptVisibleRef.current = true;
    Alert.alert(
      'Share Your Location',
      message,
      [
        {text: 'Not Now', style: 'cancel', onPress: () => { promptVisibleRef.current = false; }},
        {
          text: openSettings ? 'Open Settings' : 'OK',
          onPress: () => {
            promptVisibleRef.current = false;
            if (openSettings) {
              RNLinking.openSettings();
            }
          },
        },
      ],
      {onDismiss: () => { promptVisibleRef.current = false; }},
    );
  }, []);

  const requestLocation = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setPermissionGranted(false);
        showLocationPrompt(
          Platform.OS === 'ios'
            ? 'Turn on Location Services so we can show games near you.'
            : 'Turn on device location so we can show games near you.',
          true,
        );
        return;
      }

      const existingPermission = await Location.getForegroundPermissionsAsync();
      const permission = existingPermission.granted
        ? existingPermission
        : await Location.requestForegroundPermissionsAsync();
      const granted = permission.status === 'granted';
      setPermissionGranted(granted);

      if (!granted) {
        showLocationPrompt(
          'Allow location access so nearby games and search filters stay accurate.',
          !permission.canAskAgain,
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const newCoords: Coords = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };

      const [place] = await Location.reverseGeocodeAsync({
        latitude: newCoords.lat,
        longitude: newCoords.lng,
      });

      const newCity = place?.city || place?.subregion || place?.region || null;

      setCoords(newCoords);
      setCity(newCity);
      await SecureStore.setItemAsync(
        LOCATION_KEY,
        JSON.stringify({coords: newCoords, city: newCity}),
      );
    } catch {
      showLocationPrompt('We could not update your location. Check location access and try again.');
    } finally {
      refreshingRef.current = false;
    }
  }, [showLocationPrompt]);

  // Cached coords from SecureStore are shown immediately, then refreshed on app open
  // and every time the app returns to the foreground.
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    requestLocation();
  }, [isAuthenticated, authLoading, requestLocation]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasInactive = appState.current.match(/inactive|background/);
      appState.current = nextState;
      if (wasInactive && nextState === 'active' && !authLoading && isAuthenticated) {
        requestLocation();
      }
    });

    return () => subscription.remove();
  }, [authLoading, isAuthenticated, requestLocation]);

  return (
    <LocationContext.Provider value={{coords, city, permissionGranted, requestLocation}}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}
