import {
  AnalyzedFollowersAndFollowing,
  IgLoginStartResponse,
  IgLoginStatusResponse,
  IgSession,
  TrackedUser,
  UserProfile,
  getRecentFollows,
  getSubscribed,
  getUserProfile,
  igLoginStart,
  igLoginStatus,
  igLoginSubmitCode,
  subscribe,
  unsubscribe,
} from "@/api/ig";
import { useAuth } from "@/contexts/AuthContext";
import * as Sentry from "@sentry/react-native";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type TrackingContextValue = {
  bootstrapping: boolean;

  // IG session state
  ig: IgSession | null;
  igLinking: boolean;

  // IG login flow
  startIgLogin: (
    ig_username: string,
    ig_password: string,
  ) => Promise<IgLoginStartResponse>;
  checkIgLoginStatus: (attempt_id: string) => Promise<IgLoginStatusResponse>;
  submitIgCode: (
    attempt_id: string,
    code: string,
    method?: string,
  ) => Promise<IgLoginStatusResponse>;
  completeIgLogin: (username: string) => void;

  // Subscriptions (tracked accounts)
  tracked: TrackedUser[];
  refreshTracked: () => Promise<void>;
  addToTracked: (username: string) => Promise<void>;
  removeFromTracked: (username: string) => Promise<void>;

  // Data fetchers
  fetchRecentFollows: (
    username: string,
    is_private: boolean,
    is_subscribed: boolean,
  ) => Promise<AnalyzedFollowersAndFollowing>;
  fetchUserProfile: (username: string) => Promise<UserProfile>;
};

const TrackingContext = createContext<TrackingContextValue | undefined>(
  undefined,
);

export function TrackingProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [bootstrapping, setBootstrapping] = useState(true);
  const [ig, setIg] = useState<IgSession | null>(null);
  const [igLinking, setIgLinking] = useState(false);
  const [tracked, setTracked] = useState<TrackedUser[]>([]);

  const bootstrap = useCallback(async () => {
    if (!isAuthenticated) {
      setIg(null);
      setTracked([]);
      setBootstrapping(false);
      return;
    }
    try {
      // Check if user has IG linked and fetch tracked list
      const list = await getSubscribed();
      setTracked(list);
      // For now assume if we have subscriptions, IG is linked
      // You can add a separate endpoint to check IG session if needed
      setIg({ linked: list.length > 0 || false });
    } catch (e) {
      Sentry.captureException(e as any);
      setIg(null);
      setTracked([]);
    } finally {
      setBootstrapping(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    setBootstrapping(true);
    bootstrap();
  }, [bootstrap]);

  const startIgLogin = useCallback(
    async (ig_username: string, ig_password: string) => {
      setIgLinking(true);
      try {
        const res = await igLoginStart(ig_username, ig_password);
        return res;
      } finally {
        setIgLinking(false);
      }
    },
    [],
  );

  const checkIgLoginStatus = useCallback(async (attempt_id: string) => {
    return await igLoginStatus(attempt_id);
  }, []);

  const submitIgCode = useCallback(
    async (attempt_id: string, code: string, method?: string) => {
      return await igLoginSubmitCode(attempt_id, code, method);
    },
    [],
  );

  const completeIgLogin = useCallback((username: string) => {
    setIg({ linked: true, username });
  }, []);

  const refreshTracked = useCallback(async () => {
    const list = await getSubscribed();
    setTracked(list);
  }, []);

  const addToTracked = useCallback(async (username: string) => {
    await subscribe(username);
    const list = await getSubscribed();
    setTracked(list);
  }, []);

  const removeFromTracked = useCallback(async (username: string) => {
    await unsubscribe(username);
    setTracked((prev) => prev.filter((t) => t.username !== username));
  }, []);

  const fetchRecentFollows = useCallback(
    async (
      username: string,
      is_private: boolean = false,
      is_subscribed: boolean = false,
    ) => {
      return await getRecentFollows(username, is_private, is_subscribed);
    },
    [],
  );

  const fetchUserProfile = useCallback(async (username: string) => {
    return await getUserProfile(username);
  }, []);

  const value = useMemo(
    () => ({
      bootstrapping,
      ig,
      igLinking,
      startIgLogin,
      checkIgLoginStatus,
      submitIgCode,
      completeIgLogin,
      tracked,
      refreshTracked,
      addToTracked,
      removeFromTracked,
      fetchRecentFollows,
      fetchUserProfile,
    }),
    [
      bootstrapping,
      ig,
      igLinking,
      tracked,
      startIgLogin,
      checkIgLoginStatus,
      submitIgCode,
      completeIgLogin,
      refreshTracked,
      addToTracked,
      removeFromTracked,
      fetchRecentFollows,
      fetchUserProfile,
    ],
  );

  return (
    <TrackingContext.Provider value={value}>
      {children}
    </TrackingContext.Provider>
  );
}

export function useTracking(): TrackingContextValue {
  const ctx = useContext(TrackingContext);
  if (!ctx) throw new Error("useTracking must be used within TrackingProvider");
  return ctx;
}
