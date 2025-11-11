import Constants from "expo-constants";
import { Mixpanel } from "mixpanel-react-native";
import { Platform } from "react-native";

const MIXPANEL_TOKEN = "3ea8157cb0152cac5e0019caf8f92833";

let mixpanel: Mixpanel | null = null;

const APP_VARIANT =
  (process.env as any)?.EXPO_PUBLIC_APP_VARIANT ||
  (process.env as any)?.APP_VARIANT ||
  (Constants.expoConfig as any)?.extra?.appVariant ||
  "production";

const SUPER_PROPS = {
  app_platform: Platform.OS, // 'web' on web, 'ios'/'android' on native
  app_client: "web",
  app_variant: APP_VARIANT,
};

export async function initAnalytics() {
  if (mixpanel) return mixpanel;

  try {
    mixpanel = new Mixpanel(MIXPANEL_TOKEN, true);
    await mixpanel.init();
    await mixpanel.registerSuperProperties(SUPER_PROPS);
    try {
      await mixpanel.getPeople().set(SUPER_PROPS);
    } catch {}
    console.log("Mixpanel initialized");
    return mixpanel;
  } catch (e) {
    console.error("Failed to initialize Mixpanel:", e);
    return null;
  }
}

export function getMixpanel() {
  return mixpanel;
}

// User identification
export async function identifyUser(
  userId: string,
  traits?: Record<string, any>,
) {
  const mp = getMixpanel();
  if (!mp) return;

  try {
    await mp.identify(userId);
    if (traits) {
      await mp.getPeople().set(traits);
    }
  } catch (e) {
    console.error("Mixpanel identify error:", e);
  }
}

export async function setUserProperties(properties: Record<string, any>) {
  const mp = getMixpanel();
  if (!mp) return;

  try {
    await mp.getPeople().set(properties);
  } catch (e) {
    console.error("Mixpanel set properties error:", e);
  }
}

export async function incrementUserProperty(property: string, by: number = 1) {
  const mp = getMixpanel();
  if (!mp) return;

  try {
    await mp.getPeople().increment(property, by);
  } catch (e) {
    console.error("Mixpanel increment error:", e);
  }
}

// Event tracking
export async function track(
  eventName: string,
  properties?: Record<string, any>,
) {
  const mp = getMixpanel();
  if (!mp) return;

  try {
    await mp.track(eventName, { ...SUPER_PROPS, ...(properties || {}) });
    console.log(`📊 Tracked: ${eventName}`, properties);
  } catch (e) {
    console.error("Mixpanel track error:", e);
  }
}

// Onboarding events
export const OnboardingEvents = {
  STARTED: "Onboarding Started",
  STEP_VIEWED: "Onboarding Step Viewed",
  STEP_COMPLETED: "Onboarding Step Completed",
  COMPLETED: "Onboarding Completed",
  SKIPPED: "Onboarding Skipped",
};

export async function trackOnboardingStarted() {
  await track(OnboardingEvents.STARTED);
}

export async function trackOnboardingStep(step: number, stepName: string) {
  await track(OnboardingEvents.STEP_VIEWED, { step, step_name: stepName });
}

export async function trackOnboardingCompleted(
  totalSteps: number,
  timeSpent?: number,
) {
  await track(OnboardingEvents.COMPLETED, {
    total_steps: totalSteps,
    time_spent_seconds: timeSpent,
  });
  await setUserProperties({
    onboarding_completed: true,
    onboarding_completed_at: new Date().toISOString(),
  });
}

// Tracking events
export const TrackingEvents = {
  SEARCH_STARTED: "Track Search Started",
  USERNAME_ENTERED: "Track Username Entered",
  PROFILE_FETCHED: "Track Profile Fetched",
  LOADING_STARTED: "Track Loading Started",
  LOADING_COMPLETED: "Track Loading Completed",
  DETAIL_VIEWED: "Track Detail Viewed",
  NOTIFICATION_TOGGLED: "Track Notification Toggled",
  TARGET_ADDED: "Target Added",
  TARGET_REMOVED: "Target Removed",
};

export async function trackSearchStarted() {
  await track(TrackingEvents.SEARCH_STARTED);
}

export async function trackUsernameEntered(username: string) {
  await track(TrackingEvents.USERNAME_ENTERED, { username });
}

export async function trackProfileFetched(
  username: string,
  isPrivate: boolean,
  followerCount?: number,
) {
  await track(TrackingEvents.PROFILE_FETCHED, {
    username,
    is_private: isPrivate,
    follower_count: followerCount,
  });
}

export async function trackLoadingStarted(username: string) {
  await track(TrackingEvents.LOADING_STARTED, { username });
}

export async function trackLoadingCompleted(
  username: string,
  success: boolean,
  errorCode?: string,
) {
  await track(TrackingEvents.LOADING_COMPLETED, {
    username,
    success,
    error_code: errorCode,
  });
}

export async function trackDetailViewed(username: string, isGated: boolean) {
  await track(TrackingEvents.DETAIL_VIEWED, {
    username,
    is_gated: isGated,
  });
}

export async function trackNotificationToggled(
  username: string,
  enabled: boolean,
) {
  await track(TrackingEvents.NOTIFICATION_TOGGLED, {
    username,
    enabled,
  });
}

export async function trackTargetAdded(username: string) {
  await track(TrackingEvents.TARGET_ADDED, { username });
  await incrementUserProperty("targets_added");
}

export async function trackTargetRemoved(username: string) {
  await track(TrackingEvents.TARGET_REMOVED, { username });
}

// Instagram events
export const InstagramEvents = {
  LOGIN_STARTED: "Instagram Login Started",
  LOGIN_CREDENTIALS_ENTERED: "Instagram Login Credentials Entered",
  LOGIN_POLLING: "Instagram Login Polling",
  LOGIN_CODE_REQUIRED: "Instagram Login Code Required",
  LOGIN_CODE_SUBMITTED: "Instagram Login Code Submitted",
  LOGIN_SUCCESS: "Instagram Login Success",
  LOGIN_FAILED: "Instagram Login Failed",
  CONNECT_SCREEN_VIEWED: "Instagram Connect Screen Viewed",
};

export async function trackInstagramLoginStarted() {
  await track(InstagramEvents.LOGIN_STARTED);
}

export async function trackInstagramCredentialsEntered(username: string) {
  await track(InstagramEvents.LOGIN_CREDENTIALS_ENTERED, {
    ig_username: username,
  });
}

export async function trackInstagramLoginPolling(attemptId: string) {
  await track(InstagramEvents.LOGIN_POLLING, { attempt_id: attemptId });
}

export async function trackInstagramCodeRequired(step: string, method: string) {
  await track(InstagramEvents.LOGIN_CODE_REQUIRED, { step, method });
}

export async function trackInstagramCodeSubmitted(
  step: string,
  method: string,
) {
  await track(InstagramEvents.LOGIN_CODE_SUBMITTED, { step, method });
}

export async function trackInstagramLoginSuccess(username: string) {
  await track(InstagramEvents.LOGIN_SUCCESS, { ig_username: username });
  await setUserProperties({
    instagram_connected: true,
    instagram_username: username,
    instagram_connected_at: new Date().toISOString(),
  });
}

export async function trackInstagramLoginFailed(errorMessage?: string) {
  await track(InstagramEvents.LOGIN_FAILED, { error_message: errorMessage });
}

export async function trackInstagramConnectScreenViewed(username?: string) {
  await track(InstagramEvents.CONNECT_SCREEN_VIEWED, {
    target_username: username,
  });
}

// Paywall & Purchase events
export const PaywallEvents = {
  VIEWED: "Paywall Viewed",
  CTA_CLICKED: "Paywall CTA Clicked",
  DISMISSED: "Paywall Dismissed",
  PURCHASE_STARTED: "Purchase Started",
  PURCHASE_SUCCESS: "Purchase Success",
  PURCHASE_FAILED: "Purchase Failed",
  PURCHASE_RESTORED: "Purchase Restored",
  SUBSCRIPTION_CANCELLED: "Subscription Cancelled",
};

export async function trackPaywallViewed(source: string, productId?: string) {
  await track(PaywallEvents.VIEWED, { source, product_id: productId });
}

export async function trackPaywallCTAClicked(
  source: string,
  productId?: string,
) {
  await track(PaywallEvents.CTA_CLICKED, { source, product_id: productId });
}

export async function trackPaywallDismissed(source: string) {
  await track(PaywallEvents.DISMISSED, { source });
}

export async function trackPurchaseStarted(
  productId: string,
  price?: number,
  currency?: string,
) {
  await track(PaywallEvents.PURCHASE_STARTED, {
    product_id: productId,
    price,
    currency,
  });
}

export async function trackPurchaseSuccess(
  productId: string,
  price?: number,
  currency?: string,
  transactionId?: string,
) {
  await track(PaywallEvents.PURCHASE_SUCCESS, {
    product_id: productId,
    price,
    currency,
    transaction_id: transactionId,
  });
  await setUserProperties({
    is_subscriber: true,
    subscription_product_id: productId,
    subscribed_at: new Date().toISOString(),
  });
  await incrementUserProperty("total_purchases");
}

export async function trackPurchaseFailed(
  productId: string,
  errorMessage?: string,
) {
  await track(PaywallEvents.PURCHASE_FAILED, {
    product_id: productId,
    error_message: errorMessage,
  });
}

export async function trackPurchaseRestored(productIds: string[]) {
  await track(PaywallEvents.PURCHASE_RESTORED, {
    product_ids: productIds,
  });
  await setUserProperties({
    is_subscriber: true,
    restored_at: new Date().toISOString(),
  });
}

export async function trackSubscriptionCancelled() {
  await track(PaywallEvents.SUBSCRIPTION_CANCELLED);
  await setUserProperties({
    is_subscriber: false,
    cancelled_at: new Date().toISOString(),
  });
}

// App events
export const AppEvents = {
  APP_OPENED: "App Opened",
  APP_BACKGROUNDED: "App Backgrounded",
  SCREEN_VIEWED: "Screen Viewed",
  SETTINGS_OPENED: "Settings Opened",
  NOTIFICATION_PERMISSION_REQUESTED: "Notification Permission Requested",
  NOTIFICATION_PERMISSION_GRANTED: "Notification Permission Granted",
  NOTIFICATION_PERMISSION_DENIED: "Notification Permission Denied",
};

export async function trackAppOpened() {
  await track(AppEvents.APP_OPENED);
}

export async function trackAppBackgrounded() {
  await track(AppEvents.APP_BACKGROUNDED);
}

export async function trackScreenViewed(
  screenName: string,
  params?: Record<string, any>,
) {
  await track(AppEvents.SCREEN_VIEWED, {
    screen_name: screenName,
    ...params,
  });
}

export async function trackSettingsOpened() {
  await track(AppEvents.SETTINGS_OPENED);
}

export async function trackNotificationPermissionRequested() {
  await track(AppEvents.NOTIFICATION_PERMISSION_REQUESTED);
}

export async function trackNotificationPermissionGranted() {
  await track(AppEvents.NOTIFICATION_PERMISSION_GRANTED);
  await setUserProperties({ notifications_enabled: true });
}

export async function trackNotificationPermissionDenied() {
  await track(AppEvents.NOTIFICATION_PERMISSION_DENIED);
  await setUserProperties({ notifications_enabled: false });
}

// Error tracking
export async function trackError(
  errorName: string,
  errorMessage: string,
  context?: Record<string, any>,
) {
  await track("Error Occurred", {
    error_name: errorName,
    error_message: errorMessage,
    ...context,
  });
}

// Reset (for logout/account deletion)
export async function resetAnalytics() {
  const mp = getMixpanel();
  if (!mp) return;

  try {
    await mp.reset();
  } catch (e) {
    console.error("Mixpanel reset error:", e);
  }
}
