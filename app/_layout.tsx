import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SuperwallProvider } from "expo-superwall";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { TrackingProvider } from "@/contexts/TrackingContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { identifyUser, initAnalytics, trackAppOpened } from "@/lib/analytics";
import * as Sentry from "@sentry/react-native";

Sentry.init({
  dsn: "https://0e6f90cb98494ab5ce09a6d86a6e7ebd@o4507918298120192.ingest.us.sentry.io/4510273531543552",

  // Adds more context data to events (IP address, cookies, user, etc.)
  // For more information, visit: https://docs.sentry.io/platforms/react-native/data-management/data-collected/
  sendDefaultPii: true,

  // Enable Logs
  enableLogs: true,

  // Configure Session Replay
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1,
  integrations: [
    Sentry.mobileReplayIntegration({
      maskAllText: false,
      maskAllImages: false,
      maskAllVectors: false,
    }),
  ],

  // uncomment the line below to enable Spotlight (https://spotlightjs.com)
  // spotlight: __DEV__,
});

export const unstable_settings = {
  initialRouteName: "index",
};

// Show alerts for foreground notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { bootstrapping, onboardingComplete, isAuthenticated, deviceId } =
    useAuth();

  // Initialize Mixpanel
  useEffect(() => {
    initAnalytics().then(() => {
      trackAppOpened();
    });
  }, []);

  // Identify user when authenticated
  useEffect(() => {
    if (deviceId) {
      identifyUser(deviceId, {
        onboarding_complete: onboardingComplete,
        is_authenticated: isAuthenticated,
      });
    }
  }, [deviceId, onboardingComplete]);

  useEffect(() => {
    const sub1 = Notifications.addNotificationReceivedListener((n) => {
      console.log("Foreground received:", n);
    });
    const sub2 = Notifications.addNotificationResponseReceivedListener(
      (resp) => {
        console.log("Tapped notification:", resp);
      },
    );

    return () => {
      sub1.remove();
      sub2.remove();
    };
  }, []);

  console.log("bootstrapping", bootstrapping);
  console.log("onboardingComplete", onboardingComplete);
  console.log("isAuthenticated", isAuthenticated);

  if (bootstrapping) return null;

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="track" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default Sentry.wrap(function RootLayout() {
  return (
    <GestureHandlerRootView>
      <SuperwallProvider
        apiKeys={{ ios: "pk_IOeSmRPXYFuz-LYVjLXdQ" /* android: API_KEY */ }}
      >
        <AuthProvider>
          <TrackingProvider>
            <RootLayoutNav />
          </TrackingProvider>
        </AuthProvider>
      </SuperwallProvider>
    </GestureHandlerRootView>
  );
});
