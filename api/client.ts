import { getAccess, loadTokens, saveTokens } from "@/services/tokenStore";
import axios, { AxiosError, AxiosInstance } from "axios";
import Constants from "expo-constants";

// const userTimezone = Localization.timezone;

const configApiUrl = (Constants.expoConfig as any)?.extra?.apiUrl;
const publicApiUrl = (process.env as any)?.EXPO_PUBLIC_API_URL;
// const apiBaseUrl: string | undefined = configApiUrl || publicApiUrl;
console.log("publicApiUrl", publicApiUrl);
console.log("configApiUrl", configApiUrl);
const apiBaseUrl = "http://localhost:8000/ispy";

console.log("apiUrl", apiBaseUrl);

export const instance: AxiosInstance = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
    // Timezone: userTimezone,
  },
});

let isRefreshing = false;
let refreshPromise: Promise<void> | null = null;
let subscribers: (() => void)[] = [];

function subscribeTokenRefreshed(cb: () => void) {
  subscribers.push(cb);
}
function onRefreshed() {
  subscribers.forEach((cb) => cb());
  subscribers = [];
}

instance.interceptors.request.use((config) => {
  const token = getAccess();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const original = error.config as any;
    if (status === 401 && !original?.__isRetry) {
      if (!isRefreshing) {
        isRefreshing = true;
        const doRefresh = async () => {
          try {
            const t = await loadTokens();
            const refreshToken = t?.refresh;
            if (!refreshToken) throw new Error("No refresh token");
            const baseURL = apiBaseUrl;
            const { data } = await axios.post(
              `${baseURL?.replace(/\/$/, "")}/api/jwt/refresh`,
              { token: refreshToken },
              {
                headers: {
                  "Content-Type": "application/json",
                  // Timezone: userTimezone,
                },
              },
            );
            await saveTokens({
              access: data.access,
              refresh: data.refresh ?? refreshToken,
            });
          } finally {
            isRefreshing = false;
          }
        };
        refreshPromise = doRefresh().then(() => onRefreshed());
      }
      return new Promise((resolve, reject) => {
        subscribeTokenRefreshed(() => {
          if (!original) return reject(error);
          original.__isRetry = true;
          resolve(instance(original));
        });
        refreshPromise?.catch(reject);
      });
    }
    return Promise.reject(error);
  },
);
