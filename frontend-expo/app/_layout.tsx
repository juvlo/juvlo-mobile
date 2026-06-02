import {Stack} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, useColorScheme } from 'react-native';
import { useFonts, FredokaOne_400Regular } from '@expo-google-fonts/fredoka-one';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { LocationProvider } from '../src/context/LocationContext';
import { ActiveSessionProvider } from '../src/context/ActiveSessionContext';
import { SocketProvider } from '../src/context/SocketContext';
import { colors, darkColors, useColors } from '../src/theme';

function RootStack() {
  const {isAuthenticated, isLoading} = useAuth();
  const isDark = useColorScheme() === 'dark';
  const c = useColors();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={c.bg} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
        }}>
        <Stack.Screen name="invite/[token]" />

        <Stack.Protected guard={!isLoading && !isAuthenticated}>
          <Stack.Screen name="index" />
        </Stack.Protected>

        <Stack.Protected guard={!isLoading && isAuthenticated}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="confirm-result" />
          <Stack.Screen name="friend-profile" />
          <Stack.Screen name="game-detail" />
          <Stack.Screen name="game-over" />
          <Stack.Screen name="invite-users" />
          <Stack.Screen name="log-result" />
          <Stack.Screen name="result-status" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ FredokaOne_400Regular });
  const isDark = useColorScheme() === 'dark';

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: isDark ? darkColors.bg : colors.bg }} />;
  }

  return (
    <AuthProvider>
      <SocketProvider>
        <ActiveSessionProvider>
          <LocationProvider>
            <RootStack />
          </LocationProvider>
        </ActiveSessionProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
