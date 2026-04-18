import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/context/AuthContext';
import { LocationProvider } from '../src/context/LocationContext';
import { ActiveSessionProvider } from '../src/context/ActiveSessionContext';
import { SocketProvider } from '../src/context/SocketContext';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      {/* SocketProvider needs the token from AuthProvider */}
      <SocketProvider>
        {/* ActiveSessionProvider lives inside AuthProvider so it can read the token */}
        <ActiveSessionProvider>
          <LocationProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
              }}
            />
          </LocationProvider>
        </ActiveSessionProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
