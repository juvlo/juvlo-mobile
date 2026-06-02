import React, {createContext, useContext, useState, useCallback, useEffect} from 'react';
import * as SecureStore from 'expo-secure-store';

const PROFILE_CACHE_TTL_MS = 5 * 60 * 1000;

type Account = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

type Profile = {
  id: number;
  userName: string;
  wins: number;
  gamesPlayed: number;
  winRate: number;
  bestStreak: number;
  currentStreak: number;
  createdAt: string;
};

type AuthState = {
  token: string | null;
  account: Account | null;
  profile: Profile | null;
};

type AuthContextType = AuthState & {
  login: (token: string, account: Account, profile: Profile | null) => void;
  logout: () => Promise<void>;
  refreshProfile: (options?: {force?: boolean}) => Promise<void>;
  profileFetchedAt: number | null;
  profileCacheExpiresAt: number | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

const AUTH_TOKEN_KEY = 'auth_token';
const AUTH_SESSION_KEY = 'auth_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const [auth, setAuth] = useState<AuthState>({
    token: null,
    account: null,
    profile: null,
  });
  const [profileFetchedAt, setProfileFetchedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
        const session = await SecureStore.getItemAsync(AUTH_SESSION_KEY);
        if (token && session) {
          const {account, profile, profileFetchedAt: cachedProfileFetchedAt} = JSON.parse(session);
          setAuth({token, account, profile});
          setProfileFetchedAt(
            typeof cachedProfileFetchedAt === 'number' ? cachedProfileFetchedAt : null,
          );
        }
      } catch (e) {
        console.error('Failed to restore auth session:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(
    async (token: string, account: Account, profile: Profile | null) => {
      const fetchedAt = Date.now();
      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
      await SecureStore.setItemAsync(
        AUTH_SESSION_KEY,
        JSON.stringify({account, profile, profileFetchedAt: fetchedAt}),
      );
      setAuth({token, account, profile});
      setProfileFetchedAt(fetchedAt);
    },
    [],
  );

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(AUTH_SESSION_KEY);
    setAuth({token: null, account: null, profile: null});
    setProfileFetchedAt(null);
  }, []);

  const refreshProfile = useCallback(
    async (options?: {force?: boolean}) => {
      if (!auth.token || !apiUrl) return;

      const now = Date.now();
      if (
        !options?.force &&
        profileFetchedAt !== null &&
        now - profileFetchedAt < PROFILE_CACHE_TTL_MS
      ) {
        return;
      }

      const res = await fetch(`${apiUrl}/api/auth/me`, {
        headers: {Authorization: `Bearer ${auth.token}`},
      });

      if (!res.ok) {
        throw new Error('Failed to refresh profile');
      }

      const data = await res.json();
      const fetchedAt = Date.now();
      await SecureStore.setItemAsync(
        AUTH_SESSION_KEY,
        JSON.stringify({
          account: data.account,
          profile: data.profile,
          profileFetchedAt: fetchedAt,
        }),
      );
      setAuth((prev) => ({
        token: prev.token,
        account: data.account,
        profile: data.profile,
      }));
      setProfileFetchedAt(fetchedAt);
    },
    [apiUrl, auth.token, profileFetchedAt],
  );

  return (
    <AuthContext.Provider
      value={{
        ...auth,
        login,
        logout,
        refreshProfile,
        profileFetchedAt,
        profileCacheExpiresAt: profileFetchedAt !== null
          ? profileFetchedAt + PROFILE_CACHE_TTL_MS
          : null,
        isAuthenticated: !!auth.token,
        isLoading,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
