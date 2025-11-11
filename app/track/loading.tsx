import {
  Interest,
  RecentFollow,
  UserProfile
} from "@/api/ig";
import { registerForPushNotificationsAsync } from "@/api/notifications";
import { Fonts } from "@/constants/theme";
import { useTracking } from "@/contexts/TrackingContext";
import {
  trackLoadingCompleted,
  trackLoadingStarted,
  trackNotificationPermissionDenied,
  trackNotificationPermissionGranted,
  trackNotificationPermissionRequested,
  trackProfileFetched,
  trackScreenViewed,
} from "@/lib/analytics";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import * as Sentry from "@sentry/react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { useLocalSearchParams, useRouter } from "expo-router";
// import { useUser } from "expo-superwall";
import { proxyMediaUrl } from "@/lib/proxy";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function TrackLoadingScreen() {
  // Device IG toggle for local debugging / A/B tests
  const USE_DEVICE_IG = true;
  // const { subscriptionStatus } = useUser();
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [recentFollows, setRecentFollows] = useState<RecentFollow[]>([]);
  const [recentFollowers, setRecentFollowers] = useState<RecentFollow[]>([]);
  const [interests, setInterests] = useState<Interest[] | null>(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [showLongLoadingMessage, setShowLongLoadingMessage] = useState(false);
  const sheetRef = useRef<BottomSheet>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { fetchUserProfile, fetchRecentFollows } = useTracking();

  useEffect(() => {
    setTimeout(() => {
      setShowLongLoadingMessage(true);
    }, 4000);
  }, [step]);

  useEffect(() => {
    trackScreenViewed("Track Loading", { username });
    trackLoadingStarted(username);
  }, [username]);

  useEffect(() => {
    if (userProfile && step >= 2 && recentFollowers && recentFollows) {
      const analyzed = {
        followers: recentFollowers,
        following: recentFollows,
        interests: interests,
      };
      // if (subscriptionStatus.status === "ACTIVE") {
      //   router.replace({
      //     pathname: "/track/detail",
      //     params: {
      //       username,
      //       userProfile: JSON.stringify(userProfile),
      //       analyzed: JSON.stringify(analyzed),
      //     },
      //   });
      // } else {
        router.replace({
          pathname: "/track/gated-detail",
          params: {
            username,
            userProfile: JSON.stringify(userProfile),
            analyzed: JSON.stringify(analyzed),
          },
        });
      // }
    }
  }, [
    userProfile,
    step,
    recentFollows,
    recentFollowers,
    router,
    username,
    interests,
  ]);

  const startSyncingWithInstagram = async (
    profile: UserProfile,
    is_subscribed: boolean,
  ) => {
    try {
      // if (USE_DEVICE_IG && profile.is_private && is_subscribed) {
      //   const cookies = await loadCookieBlob();
      //   if (!cookies) {
      //     router.replace({
      //       pathname: "/track/connect-instagram-webview",
      //       params: { username, userProfile: JSON.stringify(profile || {}) },
      //     });
      //     return;
      //   }
      //   try {
      //     console.log(
      //       "WE IN DISSSSSSSS. BIHHHHHH. fetching recent follows with device IG",
      //     );
      //     const recentFollowings = await fetchRecentFollowingsForIGUserId(
      //       profile?.ig_user_id,
      //     );
      //     await new Promise((r) => setTimeout(r, 3000)); // small delay to avoid rate limiting
      //     const recentFollowedBy = await fetchRecentFollowedByForIGUserId(
      //       profile?.ig_user_id,
      //     );

      //     await getAnalyzedFollowersAndFollowing(
      //       recentFollowedBy,
      //       recentFollowings,
      //     ).then((analyzed) => {
      //       setRecentFollowers(analyzed.followers);
      //       setRecentFollows(analyzed.following);
      //       setInterests(analyzed.interests);
      //       setStep(2);
      //       trackLoadingCompleted(username, true);
      //     });

      //     return;
      //   } catch (e) {
      //     Sentry.captureException(e);
      //     console.error("Error analyzing followers and following", e);
      //     router.replace({
      //       pathname: "/track/connect-instagram-webview",
      //       params: { username, userProfile: JSON.stringify(profile || {}) },
      //     });
      //     return;
      //   }
      // }

      const follows = await fetchRecentFollows(
        username,
        profile.is_private,
        is_subscribed,
      );
      // server now returns analyzed followers/following
      setRecentFollows(follows.following || []);
      setRecentFollowers(follows.followers || []);
      setInterests(follows.interests || []);
      setStep(2);
      trackLoadingCompleted(username, true);
    } catch (err: any) {
      console.log("err", err);
      Sentry.captureException(err);
      const code = err?.response?.data?.code || err?.code;
      const message =
        err?.response?.data?.error || "Failed to get recent follows";
      console.error("Error fetching recent follows", err);
      trackLoadingCompleted(username, false, code);
      if (
        code === "no_session" ||
        code === "invalid_session" ||
        code === "private_account"
      ) {
        Alert.alert(
          "Instagram needed",
          message || "Please connect Instagram to continue.",
          [
            {
              text: "OK",
              onPress: () =>
                router.replace({
                  pathname: "/track/connect-instagram",
                  params: {
                    username,
                    userProfile: JSON.stringify(profile),
                  },
                }),
            },
          ],
        );
      } else {
        Alert.alert(
          "Error",
          "Something went wrong. Please verify the username and try again.",
        );
        router.back();
      }
    }
  };

  const startFetchingProfile = async () => {
    await fetchUserProfile(username)
      .then((profile) => {
        setUserProfile(profile);
        setStep(1);
        trackProfileFetched(username, profile.is_private);
        startSyncingWithInstagram(
          profile,
          false, //subscriptionStatus.status === "ACTIVE",
        );
      })
      .catch((error) => {
        console.error("Error fetching user profile", error);
        Sentry.captureException(error);
        trackLoadingCompleted(username, false, "profile_fetch_failed");
        Alert.alert(
          "Failed to fetch user profile",
          "Please make sure the username is correct and try again.",
        );
        router.back();
      });
  };

  useEffect(() => {
    const t1 = setTimeout(async () => {
      // setStep(1);
      // After step 1, check notifications permission
      try {
        const perm = await Notifications.getPermissionsAsync();
        if (perm.status !== "granted") {
          setShowNotifPrompt(true);
          // open sheet next frame
          requestAnimationFrame(() => sheetRef.current?.expand());
          return; // wait for user action
        }
        startFetchingProfile();
      } catch (e) {
        Sentry.captureException(e);
        startFetchingProfile();
      }
    }, 800);
    timersRef.current.push(t1);
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, [router, username]);

  const requestNotifications = async () => {
    trackNotificationPermissionRequested();
    try {
      const result = await Notifications.requestPermissionsAsync();
      if (result.status === "granted") {
        trackNotificationPermissionGranted();
        // Register for push notifications and save token to backend
        registerForPushNotificationsAsync().catch((err) => {
          console.error("Failed to register for push notifications:", err);
          Sentry.captureException(err);
        });
      } else {
        trackNotificationPermissionDenied();
      }
      setShowNotifPrompt(false);
      // proceed regardless; if granted, great; if denied, still continue
      startFetchingProfile();
    } catch (e) {
      Sentry.captureException(e);
      trackNotificationPermissionDenied();
      setShowNotifPrompt(false);
      startFetchingProfile();
    }
  };

  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Text
          style={{
            fontSize: 48,
            color: "white",
            fontFamily: Fonts.rounded,
            fontWeight: "bold",
            marginBottom: 24,
          }}
        >
          Tracking
        </Text>
        <View
          style={{
            alignSelf: "center",
            backgroundColor: "rgba(255,255,255,0.95)",
            borderRadius: 28,
            padding: 12,
            marginTop: 16,
            marginBottom: 48,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {userProfile?.profile_pic_url ? (
            <Image
              source={{ uri: proxyMediaUrl(userProfile?.profile_pic_url) }}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                marginRight: 10,
              }}
            />
          ) : (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                marginRight: 10,
                backgroundColor: "#D3D3D3",
              }}
            />
          )}
          <View>
            <Text style={{ fontFamily: Fonts.rounded, fontWeight: "bold" }}>
              {userProfile?.full_name ?? (
                <View
                  style={{
                    width: 100,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: "#D3D3D3",
                  }}
                />
              )}{" "}
              @{username}
            </Text>
            <Text style={{ fontFamily: Fonts.rounded, opacity: 0.8 }}>
              {userProfile?.follower_count ?? (
                <View
                  style={{
                    width: 30,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: "#D3D3D3",
                  }}
                />
              )}{" "}
              followers ·{" "}
              {userProfile?.following_count ?? (
                <View
                  style={{
                    width: 30,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: "#D3D3D3",
                  }}
                />
              )}{" "}
              following
            </Text>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            marginBottom: 8,
          }}
        >
          <View>
            <Text
              style={{
                fontSize: 20,
                color: "white",
                fontFamily: Fonts.rounded,
                marginBottom: 8,
              }}
            >
              {step > 0 ? "Fetching Profile ✅" : "Fetching Profile"}
            </Text>
          </View>
          <View>
            {step <= 0 && (
              <ActivityIndicator
                size="small"
                color="white"
                style={{ marginLeft: 8, padding: 4 }}
              />
            )}
          </View>
        </View>

        <View style={{ flexDirection: "row", marginBottom: 8 }}>
          <View>
            <Text
              style={{
                fontSize: 20,
                color: "white",
                fontFamily: Fonts.rounded,
                opacity: step >= 1 ? 1 : 0.5,
              }}
            >
              {/* {step >= 1
                ? "Syncing with Instagram ✅"
                : "Syncing with Instagram"} */}
              {step >= 1 ? "Syncing data ✅" : "Syncing data"}
            </Text>
          </View>

          <View>
            {step < 1 && (
              <ActivityIndicator
                size="small"
                color="white"
                style={{ marginLeft: 8, padding: 4 }}
              />
            )}
          </View>
        </View>
        <View style={{ flexDirection: "row", marginBottom: 8 }}>
          <View>
            <Text
              style={{
                fontSize: 20,
                color: "white",
                fontFamily: Fonts.rounded,
                opacity: step >= 2 ? 1 : 0.5,
              }}
            >
              {step >= 2 ? "Analyzing Followers ✅" : "Analyzing Followers"}
            </Text>
          </View>
          <View>
            {step < 2 && (
              <ActivityIndicator
                size="small"
                color="white"
                style={{ marginLeft: 8, padding: 4 }}
              />
            )}
          </View>
        </View>
        {showLongLoadingMessage && (
          <Text
            style={{
              fontFamily: Fonts.rounded,
              opacity: 1,
              textAlign: "center",
              marginTop: 16,
              fontWeight: "bold",
              color: "white",
              fontSize: 18,
            }}
          >
            Almost done...hang tight! 🙏
          </Text>
        )}
      </View>
      {showNotifPrompt ? (
        <BottomSheet
          ref={sheetRef}
          index={0}
          snapPoints={["80%"]}
          enablePanDownToClose
          onClose={() => {
            setShowNotifPrompt(false);
            startFetchingProfile();
          }}
          backdropComponent={(props) => (
            <BottomSheetBackdrop
              {...props}
              appearsOnIndex={0}
              disappearsOnIndex={-1}
              pressBehavior="close"
            />
          )}
        >
          <BottomSheetView
            style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 }}
          >
            <View style={{ alignItems: "center", marginTop: 8 }}>
              <Text style={{ fontSize: 54 }}>🛎️</Text>
            </View>
            <Text
              style={{
                fontSize: 24,
                fontWeight: "800",
                textAlign: "center",
                marginTop: 8,
                marginBottom: 16,
                fontFamily: Fonts.rounded,
              }}
            >
              Get notified when {String(username ?? "").toUpperCase()} follows
              or gets followed by someone
            </Text>
            <View style={{ gap: 12 }}>
              {[
                {
                  message: "Your crush just followed a girl (she's hot) 💀",
                  image: "https://randomuser.me/api/portraits/women/1.jpg",
                },
                {
                  message: 'High school "bff" just unfollowed you 😊',
                  image: "https://randomuser.me/api/portraits/women/2.jpg",
                },
                {
                  message: "That girl from work just followed your bf 😱",
                  image: "https://randomuser.me/api/portraits/women/3.jpg",
                },
              ].map((item, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F2F2F2",
                    padding: 12,
                    borderRadius: 18,
                  }}
                >
                  <Image
                    source={{ uri: item.image }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      marginRight: 10,
                    }}
                  />
                  <Text style={{ flex: 1, fontFamily: Fonts.rounded }}>
                    {item.message}
                  </Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              onPress={requestNotifications}
              style={{
                backgroundColor: "#000",
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: "center",
                marginTop: 20,
              }}
            >
              <Text
                style={{
                  color: "#fff",
                  fontSize: 18,
                  fontFamily: Fonts.rounded,
                  fontWeight: "bold",
                }}
              >
                Turn on notifications
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                sheetRef.current?.close();
              }}
              style={{ alignItems: "center", marginTop: 12 }}
            >
              <Text style={{ fontSize: 16, fontFamily: Fonts.rounded }}>
                Not right now
              </Text>
            </TouchableOpacity>
          </BottomSheetView>
        </BottomSheet>
      ) : null}
    </LinearGradient>
  );
}
