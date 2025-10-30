import { instance } from "@/api/client";
import * as Sentry from "@sentry/react-native";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const registerForPushNotificationsAsync = async (): Promise<
  string | undefined
> => {
  let token;

  // Only ask permissions on iOS; Android handles them automatically
  if (Platform.OS === "ios") {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Push notification permission not granted");
      return;
    }
  }

  // Get token from Expo
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    token = tokenData.data;
    console.log("Expo Push Token:", token);

    // Save token to backend
    await savePushNotificationToken({ token });

    return token;
  } catch (error) {
    console.error("Failed to get push token:", error);
    Sentry.captureException(error as any);
    return;
  }
};

export const savePushNotificationToken = async (data: {
  token: string;
}): Promise<void> => {
  try {
    await instance.post("/notification-token", data);
    console.log("Push notification token saved to backend");
  } catch (error: any) {
    console.error(
      "Failed to save push notification token:",
      error?.response?.data || error?.message,
    );
    Sentry.captureException(error);
    // Don't throw - we don't want to break the flow if this fails
  }
};
