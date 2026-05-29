import { useState, useCallback, useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import WelcomeScreen from '../src/screens/WelcomeScreen';
import AuthScreen from '../src/screens/AuthScreen';

// Module-level flag so the welcome screen doesn't replay after logout
let welcomeShown = false;

export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const {redirect} = useLocalSearchParams<{redirect?: string}>();
  const nextPath = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/(tabs)';
  const hasRedirect = nextPath !== '/(tabs)';
  const [showWelcome, setShowWelcome] = useState(!welcomeShown && !hasRedirect);

  const handleWelcomeFinish = useCallback(() => {
    welcomeShown = true;
    setShowWelcome(false);
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(nextPath as any);
    }
  }, [isAuthenticated, isLoading, nextPath, router]);

  if (showWelcome) {
    return <WelcomeScreen onFinish={handleWelcomeFinish} />;
  }

  if (isLoading) return null;

  return <AuthScreen />;
}
