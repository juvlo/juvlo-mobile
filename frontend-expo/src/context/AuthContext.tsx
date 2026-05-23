import React, {createContext, useContext, useState, useCallback, useEffect} from 'react';
import * as SecureStore from 'expo-secure-store';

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
};

type AuthState = {
  token: string | null;
  account: Account | null;
  profile: Profile | null;
};

type AuthContextType = AuthState & {
  login: (token: string, account: Account, profile: Profile | null) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
};

const AUTH_TOKEN_KEY = 'auth_token';
const AUTH_SESSION_KEY = 'auth_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [auth, setAuth] = useState<AuthState>({
    token: null,
    account: null,
    profile: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
        const session = await SecureStore.getItemAsync(AUTH_SESSION_KEY);
        if (token && session) {
          const {account, profile} = JSON.parse(session);
          setAuth({token, account, profile});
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
      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
      await SecureStore.setItemAsync(AUTH_SESSION_KEY, JSON.stringify({account, profile}));
      setAuth({token, account, profile});
    },
    [],
  );

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(AUTH_SESSION_KEY);
    setAuth({token: null, account: null, profile: null});
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...auth,
        login,
        logout,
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
