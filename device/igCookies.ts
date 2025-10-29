import * as SecureStore from "expo-secure-store";

export const IG_SECURE_KEY = "ig_session_cookies_v1";
export const IG_UA_KEY = "ig_user_agent_v1";

export type CookieBlob = Record<
  string,
  {
    value: string;
    domain?: string;
    path?: string;
    expires?: string;
    secure?: boolean;
    httpOnly?: boolean;
  }
>;

export async function saveCookieBlob(cookies: CookieBlob): Promise<void> {
  await SecureStore.setItemAsync(IG_SECURE_KEY, JSON.stringify(cookies));
}

export async function loadCookieBlob(): Promise<CookieBlob | null> {
  try {
    const raw = await SecureStore.getItemAsync(IG_SECURE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CookieBlob;
  } catch {
    return null;
  }
}

export async function clearCookieBlob(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(IG_SECURE_KEY);
  } catch {}
}

export function buildCookieHeaderFromBlob(
  cookieBlob: CookieBlob | null,
): string {
  if (!cookieBlob) return "";
  return Object.keys(cookieBlob)
    .map((k) => `${k}=${cookieBlob[k].value}`)
    .join("; ");
}

export async function saveUserAgent(ua: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(IG_UA_KEY, ua);
  } catch {}
}

export async function loadUserAgent(): Promise<string | null> {
  try {
    return (await SecureStore.getItemAsync(IG_UA_KEY)) || null;
  } catch {
    return null;
  }
}
