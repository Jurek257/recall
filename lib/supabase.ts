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

export async function callChat(messages: Message[], memories: string[] = []): Promise<string> {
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
      body: JSON.stringify({ messages, memories }),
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
  const redirectTo = makeRedirectUri({ scheme: 'recall' });
  console.log('[OAuth] redirectTo:', redirectTo);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data.url) throw new Error('No OAuth URL returned from Supabase');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  console.log('[OAuth] result.type:', result.type);
  if (result.type === 'success') {
    console.log('[OAuth] result.url:', result.url);
  }

  if (result.type === 'success') {
    const url = result.url;
    if (url.includes('access_token=')) {
      // Implicit flow: tokens are in the URL hash fragment
      const hash = url.split('#')[1] ?? '';
      const params = new URLSearchParams(hash);
      const access_token = params.get('access_token') ?? '';
      const refresh_token = params.get('refresh_token') ?? '';
      const { error: sessionError } = await supabase.auth.setSession({ access_token, refresh_token });
      if (sessionError) console.error('[OAuth] setSession error:', sessionError.message);
    } else {
      // PKCE flow: exchange auth code for session
      const { error: sessionError } = await supabase.auth.exchangeCodeForSession(url);
      if (sessionError) console.error('[OAuth] exchangeCodeForSession error:', sessionError.message);
    }
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
