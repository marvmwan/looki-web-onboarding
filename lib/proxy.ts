import Constants from "expo-constants";

function getApiBaseUrl(): string | undefined {
  const configApiUrl = (Constants.expoConfig as any)?.extra?.apiUrl;
  const publicApiUrl = (process.env as any)?.EXPO_PUBLIC_API_URL;
  return publicApiUrl || configApiUrl;
}

function shouldProxyHost(hostname: string | null): boolean {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  return (
    h.includes("cdninstagram.com") ||
    h.startsWith("scontent-") ||
    h.endsWith(".fbcdn.net") ||
    h.includes("instagram.com")
  );
}

export function proxyMediaUrl(originalUrl?: string | null): string | undefined {
  if (!originalUrl) return originalUrl ?? undefined;
  try {
    if (!/^https?:\/\//i.test(originalUrl)) return originalUrl;
    const parsed = new URL(originalUrl);
    if (!shouldProxyHost(parsed.hostname)) return originalUrl;
    const base = getApiBaseUrl();
    if (!base) return originalUrl;
    const api = base.replace(/\/$/, "");
    return `${api}/proxy/img?url=${encodeURIComponent(originalUrl)}`;
  } catch {
    return originalUrl;
  }
}


