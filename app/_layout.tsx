import { registerForPushNotificationsAsync } from '@/lib/pushNotifications';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  initialRouteName: 'index',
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
  const { bootstrapping, onboardingComplete, isAuthenticated } = useAuth();

  useEffect(() => {
    registerForPushNotificationsAsync()
      .then((expoPushToken) => {
        // Send expoPushToken to your backend and store per-user
        console.log('Expo Push Token:', expoPushToken);
      })
      .catch(console.error);

    const sub1 = Notifications.addNotificationReceivedListener((n) => {
      console.log('Foreground received:', n);
    });
    const sub2 = Notifications.addNotificationResponseReceivedListener((resp) => {
      console.log('Tapped notification:', resp);
    });

    return () => {
      sub1.remove();
      sub2.remove();
    };
  }, []);

  console.log('bootstrapping', bootstrapping);
  console.log('onboardingComplete', onboardingComplete);
  console.log('isAuthenticated', isAuthenticated);

  if (bootstrapping) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: true, title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
