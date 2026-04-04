import React, {useState, useCallback} from 'react';
import {ActivityIndicator, View} from 'react-native';
import {Stack, Redirect, useSegments} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import WelcomeScreen from '../src/screens/WelcomeScreen';
import {colors} from '../src/theme';
import {AuthProvider, useAuth} from '../src/context/AuthContext';

function RootNavigator() {
  const {isAuthenticated, isLoading} = useAuth();
  const segments = useSegments();

  if (isLoading) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg}}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  // The auth screen lives at the root index. The (tabs) group is protected.
  const inTabsGroup = segments[0] === '(tabs)';

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {backgroundColor: colors.bg},
        }}
      />
      {isAuthenticated && !inTabsGroup && <Redirect href="/(tabs)" />}
      {!isAuthenticated && inTabsGroup && <Redirect href="/" />}
    </>
  );
}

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
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}
