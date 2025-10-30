import { guestSignIn } from "@/api/auth";
import { registerForPushNotificationsAsync } from "@/api/notifications";
import { getPersistentDeviceId } from "@/services/deviceId";
import {
  clearTokens,
  loadTokens,
  saveTokens,
  Tokens,
} from "@/services/tokenStore";
import { STORAGE_KEYS } from "@/storage/keys";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Sentry from "@sentry/react-native";
import * as Notifications from "expo-notifications";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AuthContextValue = {
  tokens: Tokens | null;
  isAuthenticated: boolean;
  onboardingComplete: boolean;
  bootstrapping: boolean;
  signInGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  setOnboardingComplete: (v: boolean) => Promise<void>;
  deviceId: string;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [onboardingComplete, setOnboardingCompleteState] =
    useState<boolean>(false);
  const [bootstrapping, setBootstrapping] = useState<boolean>(true);
  const [deviceId, setDeviceId] = useState<string>("");

  useEffect(() => {
    (async () => {
      const savedTokens = await loadTokens();
      setTokens(savedTokens);
      const ob = await AsyncStorage.getItem(STORAGE_KEYS.onboardingComplete);
      setOnboardingCompleteState(ob === "true"); // TODO: remove this
      const deviceId = await getPersistentDeviceId();
      setDeviceId(deviceId);
      setBootstrapping(false);
    })();
  }, []);
  const signInGuest = useCallback(async () => {
    const deviceId = await getPersistentDeviceId();
    console.log("deviceId", deviceId);
    const res = await guestSignIn(deviceId);
    const next: Tokens = { access: res.access, refresh: res.refresh };
    await saveTokens(next);
    setTokens(next);

    // After successful auth, register push token if permissions already granted
    try {
      const { status } = await Notifications.getPermissionsAsync();
      if (status === "granted") {
        registerForPushNotificationsAsync().catch((err) => {
          console.error(
            "Failed to register push token after guest sign in:",
            err,
          );
        });
      }
    } catch (err) {
      console.error("Error checking notification permissions:", err);
      Sentry.captureException(err as any);
    }
  }, []);

  const signOut = useCallback(async () => {
    await clearTokens();
    setTokens(null);
  }, []);

  const setOnboardingComplete = useCallback(async (v: boolean) => {
    setOnboardingCompleteState(v);
    await AsyncStorage.setItem(
      STORAGE_KEYS.onboardingComplete,
      v ? "true" : "false",
    );
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      tokens,
      isAuthenticated: !!tokens?.access,
      onboardingComplete,
      bootstrapping,
      signInGuest,
      signOut,
      setOnboardingComplete,
      deviceId,
    }),
    [
      tokens,
      onboardingComplete,
      bootstrapping,
      signInGuest,
      signOut,
      setOnboardingComplete,
      deviceId,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
