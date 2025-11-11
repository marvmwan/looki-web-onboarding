import { getSubscribed, subscribe, TrackedUser, unsubscribe } from "@/api/ig";
import { registerForPushNotificationsAsync } from "@/api/notifications";
import { useAuth } from "@/contexts/AuthContext";
import { clearCookieBlob, loadCookieBlob } from "@/device/igCookies";
import BottomSheet from "@gorhom/bottom-sheet";
import * as Sentry from "@sentry/react-native";
import * as Notifications from "expo-notifications";
import { Redirect, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";

export default function Index() {
  const { bootstrapping, onboardingComplete, isAuthenticated, signInGuest } =
    useAuth();
  const [notifOn, setNotifOn] = useState<boolean | null>(null);
  const attemptedRef = useRef(false);
  const router = useRouter();
  const sheetRef = useRef<BottomSheet>(null);
  const [tracked, setTracked] = useState<TrackedUser[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [hasIgSession, setHasIgSession] = useState<boolean>(false);
  const goToTrack = (username: string) => {
    router.push({ pathname: "/track/loading", params: { username } });
  };

  console.log("onboardingComplete", onboardingComplete);
  const toggleNotifications = async (username: string, isOn: boolean) => {
    try {
      if (isOn) {
        console.log("unsubscribing", username);
        await unsubscribe(username);
      } else {
        await subscribe(username);
      }
      const list = await getSubscribed();
      setTracked(list || []);
    } catch (e: any) {
      Sentry.captureException(e);
      const msg =
        e?.response?.data?.error ||
        e?.message ||
        "Failed to update notifications";
      alert(msg);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const perm = await Notifications.getPermissionsAsync();
        setNotifOn(perm.status === "granted");
      } catch (e) {
        Sentry.captureException(e);
        setNotifOn(null);
      }
    })();
  }, []);

  // check device IG cookies on mount
  useEffect(() => {
    (async () => {
      try {
        const blob = await loadCookieBlob();
        setHasIgSession(!!blob && Object.keys(blob).length > 0);
      } catch (e) {
        Sentry.captureException(e);
        setHasIgSession(false);
      }
    })();
  }, []);

  const clearIgSession = async () => {
    Alert.alert(
      "Clear Instagram session?",
      "This will remove your local Instagram cookies. We will no longer be able to fetch recent followings for private targets until you log in again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await clearCookieBlob();
              setHasIgSession(false);
              Alert.alert("Cleared", "Instagram session was removed.");
            } catch (e) {
              Sentry.captureException(e);
              Alert.alert("Error", "Failed to clear Instagram session.");
            }
          },
        },
      ],
    );
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await getSubscribed();
        if (mounted) setTracked(list || []);
      } catch (e) {
        Sentry.captureException(e);
        if (mounted) setTracked([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      const list = await getSubscribed();
      setTracked(list || []);
    } catch (e) {
      Sentry.captureException(e);
      // ignore errors on pull-to-refresh
    } finally {
      setRefreshing(false);
    }
  };

  // New behavior: if onboarding is complete but not authed, sign in as guest here
  useEffect(() => {
    if (onboardingComplete && !isAuthenticated && !attemptedRef.current) {
      attemptedRef.current = true;
      console.log("signing in guest");
      signInGuest().catch((err) => {
        Sentry.captureException(err);
      });
    }
  }, [onboardingComplete, isAuthenticated, signInGuest]);

  useEffect(() => {
    (async () => {
      try {
        const perm = await Notifications.getPermissionsAsync();
        if (perm.status === "granted") {
          registerForPushNotificationsAsync().catch((err) => {
            console.error("Failed to register for push notifications:", err);
            Sentry.captureException(err);
          });
        }
      } catch (e) {
        Sentry.captureException(e);
        // ignore errors
      }
    })();
  }, []);

  // Keep existing gating
  if (bootstrapping) return null;
  if (!onboardingComplete || true) return <Redirect href="/onboarding" />;
}
