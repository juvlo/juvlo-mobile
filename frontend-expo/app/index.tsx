import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import WelcomeScreen from '../src/screens/WelcomeScreen';
import AuthScreen from '../src/screens/AuthScreen';

// Module-level flag so the welcome screen doesn't replay after logout
let welcomeShown = false;

export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [showWelcome, setShowWelcome] = useState(!welcomeShown);

  const handleWelcomeFinish = useCallback(() => {
    welcomeShown = true;
    setShowWelcome(false);
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading]);

  if (showWelcome) {
    return <WelcomeScreen onFinish={handleWelcomeFinish} />;
  }

  if (isLoading) return null;

  return <AuthScreen />;
}
