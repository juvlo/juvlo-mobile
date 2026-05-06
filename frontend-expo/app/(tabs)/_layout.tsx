import {useEffect} from 'react';
import {Tabs, useRouter} from 'expo-router';
import {useAuth} from '../../src/context/AuthContext';
import CustomTabBar from '../../src/components/CustomTabBar';

export default function TabsLayout() {
  const {isAuthenticated, isLoading} = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, isLoading]);

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{headerShown: false}}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="games" />
      <Tabs.Screen name="friends" />
      <Tabs.Screen name="ranks" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
