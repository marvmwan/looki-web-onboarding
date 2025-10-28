# Push Notification Token Registration - Implementation Guide

## Overview

Push notification token registration has been strategically placed in **two locations** to ensure tokens are captured reliably:

1. **Primary: TrackLoadingScreen** - When user grants permissions
2. **Backup: AuthContext** - After authentication if permissions already granted

## Implementation Details

### 1. API Layer (`api/notifications.ts`)

Created a dedicated notifications API module:

```typescript
export const registerForPushNotificationsAsync = async (): Promise<string | undefined>
export const savePushNotificationToken = async (data: { token: string }): Promise<void>
```

**Features:**

- ✅ iOS-specific permission handling (Android handles automatically)
- ✅ Gets Expo push token
- ✅ Saves token to backend at `/notification-token` endpoint
- ✅ Error handling (non-blocking - won't break user flow)
- ✅ Console logging for debugging

### 2. Primary Location: TrackLoadingScreen (`app/track/loading.tsx`)

**When:** After user grants notification permissions in the bottom sheet

**Why here:**

- This is where you explicitly ask for notification permissions
- User has just expressed intent to receive notifications
- Happens during their first target tracking flow
- Natural place to capture the token immediately after permission grant

**Flow:**

```
User clicks "Turn on notifications" →
Permission granted →
Track permission granted event →
Register for push notifications & save token →
Continue with profile fetching
```

**Code location:**

```typescript
const requestNotifications = async () => {
  trackNotificationPermissionRequested();
  try {
    const result = await Notifications.requestPermissionsAsync();
    if (result.status === "granted") {
      trackNotificationPermissionGranted();
      // ✅ Register for push notifications and save token to backend
      registerForPushNotificationsAsync().catch((err) => {
        console.error("Failed to register for push notifications:", err);
      });
    }
    // ... continue flow
  }
};
```

### 3. Backup Location: AuthContext (`contexts/AuthContext.tsx`)

**When:** After successful guest sign-in, if permissions already granted

**Why here:**

- Catches users who already have permissions granted (from previous install, etc.)
- Ensures token is saved after authentication is complete
- Backup in case TrackLoadingScreen registration fails
- Runs on app launch after onboarding for returning users

**Flow:**

```
User completes onboarding →
Guest sign-in happens →
Check if notifications already permitted →
If yes, register token →
Continue to app
```

**Code location:**

```typescript
const signInGuest = useCallback(async () => {
  // ... authentication logic

  // ✅ After successful auth, register push token if permissions already granted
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
  }
}, []);
```

## User Flows Covered

### Flow 1: New User - Grants Permissions in TrackLoadingScreen

1. Complete onboarding
2. Guest sign-in (no token saved yet - no permissions)
3. Navigate to track someone
4. See notification prompt in TrackLoadingScreen
5. Grant permission
6. **✅ Token registered and saved** (TrackLoadingScreen)
7. Continue tracking

### Flow 2: New User - Denies Then Enables Later

1. Complete onboarding
2. Guest sign-in
3. Deny notifications in TrackLoadingScreen
4. Later enable in iOS Settings
5. Next app launch → Guest sign-in
6. **✅ Token registered and saved** (AuthContext backup)

### Flow 3: Returning User - Already Has Permissions

1. App reinstalled but permissions persist
2. Complete onboarding
3. Guest sign-in
4. **✅ Token registered and saved** (AuthContext backup)

### Flow 4: User Enables Permissions Mid-Session

1. User denies initially
2. Changes mind, enables in Settings
3. Tracks another user
4. TrackLoadingScreen checks permissions
5. Already granted, skips prompt
6. **✅ Token registered** (should add to this flow - see "Future Enhancement")

## Error Handling

Both implementations use **non-blocking error handling**:

- Token registration failures are logged but don't break the user flow
- Wrapped in `.catch()` to prevent promise rejections
- Console errors for debugging

```typescript
registerForPushNotificationsAsync().catch((err) => {
  console.error("Failed to register for push notifications:", err);
});
```

## Backend Endpoint

The implementation posts to:

```
POST /notification-token
Body: { token: "<expo-push-token>" }
Headers: Authorization: Bearer <access-token>
```

**Note:** The endpoint expects the access token to be automatically added by the axios instance interceptor.

## Testing Checklist

Test these scenarios:

- [ ] New user grants permissions in TrackLoadingScreen
  - Verify token appears in console: "Expo Push Token: ExponentPushToken[...]"
  - Verify backend call: "Push notification token saved to backend"
- [ ] New user denies permissions
  - Verify no token registration attempt
- [ ] User with existing permissions completes onboarding
  - Check console after guest sign-in for token registration
- [ ] User enables permissions in iOS Settings after denying
  - Restart app, check if token registered on next sign-in
- [ ] Test on both iOS and Android
  - iOS: Should request permissions
  - Android: Should skip permission request, just get token

## Mixpanel Integration

Push notification events are already tracked:

- ✅ `Notification Permission Requested`
- ✅ `Notification Permission Granted`
- ✅ `Notification Permission Denied`

These events fire **before** token registration, so you can track:

- Permission grant rate
- Token registration attempts
- Compare users with/without push enabled

## Future Enhancements

Consider adding token refresh logic for:

1. **Token rotation** - Expo tokens can change, implement periodic refresh
2. **Token removal on sign out** - Call a DELETE endpoint when user signs out
3. **Mid-session enablement** - Add token registration in `TrackLoadingScreen` when permissions already granted but token not yet registered
4. **Token verification** - Ping endpoint to verify token is still valid

Example for mid-session:

```typescript
// In TrackLoadingScreen useEffect
if (perm.status === "granted") {
  // Check if we need to register token (even if already granted)
  registerForPushNotificationsAsync().catch(() => {});
  setShowNotifPrompt(false);
  startFetchingProfile();
}
```

## Platform Differences

### iOS

- Requires explicit permission request
- Permission prompt shown by OS
- Token obtained after permission granted

### Android

- No permission request needed (handled automatically)
- Token obtained immediately
- Will still call the backend endpoint

## Troubleshooting

**Token not appearing in console:**

- Check if running on physical device (required for push notifications)
- Verify Expo configuration includes push notification setup
- Check network connectivity for backend call

**Backend call failing:**

- Verify access token is present and valid
- Check axios instance has authorization interceptor
- Verify `/notification-token` endpoint exists and accepts POST

**Permissions not being requested:**

- Check if Platform.OS detection is working
- Verify running on iOS device (simulator may have issues)
- Check if permissions already granted in Settings

## Summary

**Best placement achieved:**

1. ✅ Primary location captures tokens right after permission grant
2. ✅ Backup location catches edge cases
3. ✅ Non-blocking implementation won't break user flows
4. ✅ Works with existing permission prompt timing
5. ✅ Integrates with Mixpanel tracking
6. ✅ Handles both iOS and Android differences
