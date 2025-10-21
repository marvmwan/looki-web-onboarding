import { guestSignIn } from "@/api/auth";
import { getPersistentDeviceId } from "@/services/deviceId";
import {
  clearTokens,
  loadTokens,
  saveTokens,
  Tokens,
} from "@/services/tokenStore";
import { STORAGE_KEYS } from "@/storage/keys";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [onboardingComplete, setOnboardingCompleteState] =
    useState<boolean>(false);
  const [bootstrapping, setBootstrapping] = useState<boolean>(true);

  useEffect(() => {
    (async () => {
      const savedTokens = await loadTokens();
      setTokens(savedTokens);
      const ob = await AsyncStorage.getItem(STORAGE_KEYS.onboardingComplete);
      setOnboardingCompleteState(ob === "true"); // TODO: remove this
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
    }),
    [
      tokens,
      onboardingComplete,
      bootstrapping,
      signInGuest,
      signOut,
      setOnboardingComplete,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
