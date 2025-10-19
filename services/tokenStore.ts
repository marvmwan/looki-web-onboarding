import { STORAGE_KEYS } from '@/storage/keys';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Tokens = { access: string; refresh: string };

let inMemoryTokens: Tokens | null = null;

export function getAccess(): string | null {
  return inMemoryTokens?.access ?? null;
}

export async function loadTokens(): Promise<Tokens | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.tokens);
  if (!raw) {
    inMemoryTokens = null;
    return null;
  }
  try {
    inMemoryTokens = JSON.parse(raw) as Tokens;
  } catch {
    inMemoryTokens = null;
  }
  return inMemoryTokens;
}

export async function saveTokens(tokens: Tokens | null): Promise<void> {
  inMemoryTokens = tokens;
  if (!tokens) {
    await AsyncStorage.removeItem(STORAGE_KEYS.tokens);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.tokens, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  inMemoryTokens = null;
  await AsyncStorage.removeItem(STORAGE_KEYS.tokens);
}


