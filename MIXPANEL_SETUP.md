# Mixpanel Implementation Guide

## What's Been Implemented

I've added comprehensive Mixpanel analytics tracking throughout your iSpy app. Here's what's been set up:

### 1. Core Analytics Library (`lib/analytics.ts`)

A complete analytics utility with functions for:

- User identification and properties
- Onboarding tracking
- Track/search flow tracking
- Instagram login flow tracking
- Paywall and purchase tracking
- App-level events (screen views, notifications, etc.)
- Error tracking

### 2. Integration Points

#### App Root (`app/_layout.tsx`)

- ✅ Initializes Mixpanel on app start
- ✅ Tracks app opens
- ✅ Identifies users when authenticated

#### Onboarding (`app/onboarding/index.tsx`)

- ✅ Tracks onboarding started
- ✅ Tracks each step viewed
- ✅ Tracks onboarding completed with time spent

#### Track Search (`app/track/index.tsx`)

- ✅ Tracks search screen viewed
- ✅ Tracks when user enters a username

#### Track Loading (`app/track/loading.tsx`)

- ✅ Tracks loading started
- ✅ Tracks profile fetched
- ✅ Tracks loading completed (success/failure)
- ✅ Tracks notification permission flow

#### Instagram Login (`hooks/useIgLoginFlow.ts`)

- ✅ Tracks login started
- ✅ Tracks credentials entered
- ✅ Tracks polling status
- ✅ Tracks 2FA/challenge code required
- ✅ Tracks code submitted
- ✅ Tracks login success/failure

### 3. Events Being Tracked

**Onboarding:**

- `Onboarding Started`
- `Onboarding Step Viewed` (with step number and name)
- `Onboarding Completed` (with total steps and time spent)

**Tracking Flow:**

- `Track Search Started`
- `Track Username Entered`
- `Track Profile Fetched` (with privacy status, follower count)
- `Track Loading Started`
- `Track Loading Completed` (with success status, error codes)
- `Track Detail Viewed`
- `Track Notification Toggled`
- `Target Added`
- `Target Removed`

**Instagram Login:**

- `Instagram Login Started`
- `Instagram Login Credentials Entered`
- `Instagram Login Polling`
- `Instagram Login Code Required`
- `Instagram Login Code Submitted`
- `Instagram Login Success`
- `Instagram Login Failed`
- `Instagram Connect Screen Viewed`

**Paywall & Purchases:**

- `Paywall Viewed`
- `Paywall CTA Clicked`
- `Paywall Dismissed`
- `Purchase Started`
- `Purchase Success`
- `Purchase Failed`
- `Purchase Restored`
- `Subscription Cancelled`

**App Events:**

- `App Opened`
- `Screen Viewed`
- `Settings Opened`
- `Notification Permission Requested`
- `Notification Permission Granted`
- `Notification Permission Denied`

## Setup Required

### 1. Add Your Mixpanel Tokens

Edit `lib/analytics.ts` and replace the placeholder tokens:

```typescript
const MIXPANEL_TOKEN = __DEV__
  ? "YOUR_DEV_TOKEN" // Replace with your development token
  : "YOUR_PROD_TOKEN"; // Replace with your production token
```

Get your tokens from: https://mixpanel.com/settings/project

#### Detail Screens

- ✅ Track detail viewed (gated and non-gated)
- ✅ Screen view tracking

#### Paywall (Superwall Integration)

- ✅ Paywall viewed
- ✅ Paywall CTA clicked
- ✅ Paywall dismissed
- ✅ Purchase success
- ✅ Purchase restored

### 2. Still Need to Add Tracking For:

#### Home Screen (`app/index.tsx`)

Add these for additional tracking:

```typescript
import { trackScreenViewed, trackSettingsOpened, trackNotificationToggled } from "@/lib/analytics";

// In useEffect on mount:
useEffect(() => {
  trackScreenViewed("Home");
}, []);

// In toggleNotifications function (after success):
trackNotificationToggled(username, !isOn);

// When settings icon clicked:
onPress={() => {
  trackSettingsOpened();
  sheetRef.current?.expand();
}}
```

#### Connect Instagram Screen (`app/track/connect-instagram.tsx`)

Add screen view tracking:

```typescript
import {
  trackInstagramConnectScreenViewed,
  trackScreenViewed,
} from "@/lib/analytics";

// In useEffect on mount:
useEffect(() => {
  trackScreenViewed("Instagram Connect");
  trackInstagramConnectScreenViewed(username);
}, [username]);
```

### 3. User Properties

The system automatically sets these user properties:

- `onboarding_completed` (boolean)
- `onboarding_completed_at` (timestamp)
- `instagram_connected` (boolean)
- `instagram_username` (string)
- `instagram_connected_at` (timestamp)
- `is_subscriber` (boolean)
- `subscription_product_id` (string)
- `subscribed_at` (timestamp)
- `notifications_enabled` (boolean)
- `targets_added` (incremented counter)
- `total_purchases` (incremented counter)

### 4. Testing

1. Run your app in development
2. Check console logs for `📊 Tracked: EventName` messages
3. Verify events appear in Mixpanel dashboard (may take a few minutes)
4. Test key flows:
   - Complete onboarding
   - Search and track a user
   - Connect Instagram (if applicable)
   - Toggle notifications
   - View paywall/make purchase

### 5. Additional Tracking Functions Available

You can call these anywhere in your app:

```typescript
import {
  track,
  identifyUser,
  setUserProperties,
  incrementUserProperty,
  trackError,
  resetAnalytics,
} from "@/lib/analytics";

// Custom event
track("Custom Event Name", { property1: "value1" });

// Update user properties
setUserProperties({ plan: "premium", region: "US" });

// Increment a counter
incrementUserProperty("posts_created");

// Track errors
trackError("API Error", "Failed to fetch data", { endpoint: "/api/user" });

// On logout
resetAnalytics();
```

## Architecture

The analytics system uses a centralized approach:

- All tracking functions are in `lib/analytics.ts`
- Functions are imported where needed
- Events are consistently named and structured
- User properties are automatically updated
- Errors are handled gracefully (won't crash app)

## Notes

- Analytics init happens automatically on app launch
- Failed tracking calls won't break your app (catch blocks in place)
- All tracking is async and non-blocking
- Console logs show what's being tracked in dev mode
- User is identified when they authenticate
- Session is reset on logout via `resetAnalytics()`

## Next Steps

1. Add your Mixpanel tokens (required)
2. Test in development
3. Add remaining tracking points listed above
4. Review events in Mixpanel dashboard
5. Create funnels and retention cohorts in Mixpanel
6. Set up alerts for key metrics

## Questions?

The implementation follows Mixpanel best practices:

- Events are named with Title Case
- Properties use snake_case
- Timestamps are ISO format
- User identification happens early
- Super properties could be added if needed
