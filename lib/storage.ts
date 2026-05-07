import * as SecureStore from 'expo-secure-store';

const API_KEY_STORE_KEY = 'gemini_api_key';

export async function saveApiKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(API_KEY_STORE_KEY, key);
}

export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(API_KEY_STORE_KEY);
}

// SecureStore has a 2048-char limit per key.
// Supabase sessions can exceed that, so we split them into chunks.
const CHUNK_SIZE = 1900;

async function getItem(key: string): Promise<string | null> {
  const single = await SecureStore.getItemAsync(key);
  if (single !== null) return single;
  const chunks: string[] = [];
  let i = 0;
  while (true) {
    const chunk = await SecureStore.getItemAsync(`${key}_c${i}`);
    if (chunk === null) break;
    chunks.push(chunk);
    i++;
  }
  return chunks.length > 0 ? chunks.join('') : null;
}

async function setItem(key: string, value: string): Promise<void> {
  if (value.length <= CHUNK_SIZE) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  await SecureStore.deleteItemAsync(key).catch(() => null);
  for (let i = 0; i * CHUNK_SIZE < value.length; i++) {
    await SecureStore.setItemAsync(`${key}_c${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
  }
}

async function removeItem(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key).catch(() => null);
  let i = 0;
  while ((await SecureStore.getItemAsync(`${key}_c${i}`)) !== null) {
    await SecureStore.deleteItemAsync(`${key}_c${i}`);
    i++;
  }
}

export const secureStorage = { getItem, setItem, removeItem };
