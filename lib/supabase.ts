import { Message } from '../types';

// These values are public — the anon key is safe to ship.
// Real access control is enforced server-side via Row Level Security.
// Replace with your actual values from: Supabase dashboard → Settings → API
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

interface ChatResponse {
  text?: string;
  error?: string;
}

export async function callChat(messages: Message[]): Promise<string> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase URL or anon key not configured in environment.');
  }

  const url = `${SUPABASE_URL}/functions/v1/chat`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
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
