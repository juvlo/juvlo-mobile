import React, {useState, useCallback} from 'react';
import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import WelcomeScreen from '../src/screens/WelcomeScreen';
import {colors} from '../src/theme';

export default function RootLayout() {
  const [showWelcome, setShowWelcome] = useState(true);

  const handleWelcomeFinish = useCallback(() => {
    setShowWelcome(false);
  }, []);

  if (showWelcome) {
    return (
      <>
        <StatusBar style="dark" />
        <WelcomeScreen onFinish={handleWelcomeFinish} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {backgroundColor: colors.bg},
        }}
      />
    </>
  );
}
