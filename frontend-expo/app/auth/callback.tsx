import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import {useRouter} from 'expo-router';
import {useAuth} from '../../src/context/AuthContext';

type OAuthProvider = 'google' | 'apple';

const OAUTH_PROVIDER_KEY = 'pending_oauth_provider';
const OAUTH_REDIRECT_KEY = 'pending_oauth_redirect';

const getOAuthParams = (url: string) => {
  const query = url.includes('?') ? url.split('?')[1].split('#')[0] : '';
  const hash = url.includes('#') ? url.split('#')[1] : '';
  return new URLSearchParams([query, hash].filter(Boolean).join('&'));
};

export default function OAuthCallbackScreen() {
  const {login} = useAuth();
  const router = useRouter();
  const [message, setMessage] = useState('Finishing sign in...');
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  useEffect(() => {
    let active = true;

    const completeOAuth = async (url: string) => {
      const params = getOAuthParams(url);
      const error = params.get('error_description') || params.get('error');
      const accessToken = params.get('access_token');
      const storedProvider = await SecureStore.getItemAsync(OAUTH_PROVIDER_KEY);
      const provider: OAuthProvider | null =
        storedProvider === 'google' || storedProvider === 'apple' ? storedProvider : null;

      if (error) {
        throw new Error(error);
      }

      if (!accessToken || !provider) {
        throw new Error('Missing OAuth callback details.');
      }

      const res = await fetch(`${apiUrl}/api/auth/oauth/supabase`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({accessToken, provider}),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Could not complete OAuth sign in.');
      }

      await login(data.token, data.account, data.profile);
      const redirectPath = await SecureStore.getItemAsync(OAUTH_REDIRECT_KEY);
      router.replace((redirectPath || '/(tabs)') as any);
    };

    Linking.getInitialURL()
      .then(url => {
        if (!url) throw new Error('Missing OAuth callback URL.');
        return completeOAuth(url);
      })
      .catch(error => {
        if (active) setMessage(error.message || 'Could not complete sign in.');
      })
      .finally(async () => {
        await SecureStore.deleteItemAsync(OAUTH_PROVIDER_KEY);
        await SecureStore.deleteItemAsync(OAUTH_REDIRECT_KEY);
      });

    return () => {
      active = false;
    };
  }, [apiUrl, login, router]);

  return (
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24}}>
      <ActivityIndicator />
      <Text style={{marginTop: 12, textAlign: 'center'}}>{message}</Text>
    </View>
  );
}
