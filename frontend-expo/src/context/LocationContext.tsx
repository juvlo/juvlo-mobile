import React, {createContext, useContext, useState, useEffect, useCallback, useRef} from 'react';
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
  const hasRequested = useRef(false);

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

  const requestLocation = useCallback(async () => {
    const {status} = await Location.requestForegroundPermissionsAsync();
    const granted = status === 'granted';
    setPermissionGranted(granted);

    if (!granted) return;

    try {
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
    } catch {}
  }, []);

  // Re-fetch location every time the user is authenticated (i.e. every app open)
  // Cached coords from SecureStore are shown immediately while the fresh fetch runs
  useEffect(() => {
    if (authLoading || !isAuthenticated || hasRequested.current) return;
    hasRequested.current = true;
    requestLocation();
  }, [isAuthenticated, authLoading, requestLocation]);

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
