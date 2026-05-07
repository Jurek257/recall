import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { secureStorage } from './storage';
import { Message } from '../types';

// Required on iOS: when the system browser redirects back to the app,
// this call detects it and closes the browser tab automatically.
WebBrowser.maybeCompleteAuthSession();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: secureStorage,    // SecureStore adapter — works in Expo Go, encrypted
    autoRefreshToken: true,    // silently refreshes token before it expires
    persistSession: true,      // saves session to AsyncStorage
    detectSessionInUrl: false, // React Native has no URL bar — we handle redirect manually
  },
});

interface ChatResponse {
  text?: string;
  error?: string;
}

export async function callChat(messages: Message[]): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  // User's access token lets the Edge Function verify identity via Supabase Auth.
  // Falls back to anon key if called unauthenticated (shouldn't happen after login gate).
  const token = session?.access_token ?? SUPABASE_ANON_KEY;

  const url = `${SUPABASE_URL}/functions/v1/chat`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new Error('Network error — check your internet connection.');
  }

  const data: ChatResponse = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error ?? `Server error: ${response.status}`);
  }

  if (!data.text) {
    throw new Error('Empty response from server.');
  }

  return data.text;
}

export async function signInWithGoogle(): Promise<void> {
  // recall:// matches the scheme in app.json.
  // In Expo Go this becomes exp://192.168.x.x:8081/--
  const redirectTo = makeRedirectUri({ scheme: 'recall' });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true, // we open the browser manually below
    },
  });

  if (error) throw error;
  if (!data.url) throw new Error('No OAuth URL returned from Supabase');

  // Open Google sign-in page in the system browser
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type === 'success') {
    // Exchange the auth code Supabase put in the redirect URL for a real session
    await supabase.auth.exchangeCodeForSession(result.url);
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
