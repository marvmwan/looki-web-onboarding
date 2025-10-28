# Paywall & Detail Screen Tracking - Complete ✅

## What Was Just Added

### 1. Gated Detail Screen (`app/track/gated-detail.tsx`)

**✅ Screen View Tracking**

- Tracks when users land on the gated detail screen
- Records username being viewed
- Identifies screen as gated version

**✅ Paywall Events via Superwall `usePlacement`**

The following events are now automatically tracked:

#### `onPresent` - When Paywall Shows

```typescript
trackPaywallViewed("gated_detail", info.identifier || info.name);
```

Captures:

- Source: "gated_detail"
- Paywall identifier/name

#### `handleTriggerPlacement` - When User Clicks Upgrade CTA

```typescript
trackPaywallCTAClicked("gated_detail");
```

Tracks user intent to upgrade

#### `onDismiss` - When Paywall is Dismissed

**If Purchased:**

```typescript
trackPurchaseSuccess(
  result.productId || "unknown",
  undefined,
  undefined,
  undefined,
);
```

Captures:

- Product ID that was purchased
- Automatically sets user properties:
  - `is_subscriber: true`
  - `subscription_product_id: <productId>`
  - `subscribed_at: <timestamp>`
  - Increments `total_purchases`

**If Restored:**

```typescript
trackPurchaseRestored(["unknown"]);
```

Captures:

- Restoration event
- Automatically sets user properties:
  - `is_subscriber: true`
  - `restored_at: <timestamp>`

**If Dismissed (no purchase):**

```typescript
trackPaywallDismissed("gated_detail");
```

Tracks when user closes paywall without purchasing

### 2. Regular Detail Screen (`app/track/detail.tsx`)

**✅ Screen View Tracking**

```typescript
useEffect(() => {
  trackScreenViewed("Track Detail", { username });
  trackDetailViewed(username, false);
}, [username]);
```

Tracks:

- Screen viewed event
- Detail viewed with `is_gated: false`
- Username being viewed

## Events Now Tracked

### Paywall Funnel

1. **User views gated content** → `Screen Viewed: Track Detail (Gated)` + `Track Detail Viewed` (gated=true)
2. **User clicks upgrade button** → `Paywall CTA Clicked` (source: gated_detail)
3. **Superwall shows paywall** → `Paywall Viewed` (source: gated_detail, product info)
4. **User outcome:**
   - **Purchases** → `Purchase Success` (with product ID)
   - **Restores** → `Purchase Restored`
   - **Dismisses** → `Paywall Dismissed`

### Detail Screen (Non-Gated)

1. **User views full detail** → `Screen Viewed: Track Detail` + `Track Detail Viewed` (gated=false)

## User Properties Set Automatically

When a user purchases or restores:

- `is_subscriber: true`
- `subscription_product_id: "<productId>"` (purchases only)
- `subscribed_at: "<ISO timestamp>"` (purchases only)
- `restored_at: "<ISO timestamp>"` (restores only)
- `total_purchases` (incremented by 1 on purchase)

## Mixpanel Funnels You Can Now Create

### Purchase Funnel

1. `Track Detail Viewed` (gated=true)
2. `Paywall CTA Clicked`
3. `Paywall Viewed`
4. `Purchase Success`

### Conversion Analysis

- **Total views of gated content** → `Track Detail Viewed` where `is_gated=true`
- **Paywall show rate** → `Paywall Viewed` / `Paywall CTA Clicked`
- **Purchase rate** → `Purchase Success` / `Paywall Viewed`
- **Overall conversion** → `Purchase Success` / `Track Detail Viewed` (gated)

### User Segments

- **Purchasers** → Users with `is_subscriber=true`
- **Restored users** → Users with `restored_at` set
- **Active subscribers** → Users with `subscription_product_id` set
- **Dismissed paywall** → Users with `Paywall Dismissed` event but no purchase

## Testing Checklist

Test these flows and verify events in Mixpanel:

- [ ] View gated detail screen (should see screen view + detail viewed)
- [ ] Click upgrade button (should see CTA clicked + paywall viewed)
- [ ] Dismiss paywall without purchase (should see paywall dismissed)
- [ ] Complete a purchase (should see purchase success + user properties updated)
- [ ] Restore a purchase (should see purchase restored + user properties updated)
- [ ] View non-gated detail screen (should see screen view + detail viewed with gated=false)

## Integration Notes

- All tracking is integrated with Superwall's `usePlacement` hook callbacks
- No code changes needed when Superwall config changes
- Tracking is non-blocking and error-safe
- Events log to console in dev mode with `📊 Tracked: EventName`

## Next Steps

1. ✅ Paywall tracking is complete
2. Add Home screen tracking (see MIXPANEL_SETUP.md)
3. Add Connect Instagram screen tracking (see MIXPANEL_SETUP.md)
4. Monitor events in Mixpanel dashboard
5. Create funnels and cohorts based on these events
