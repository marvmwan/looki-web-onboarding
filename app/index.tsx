import { getSubscribed, subscribe, TrackedUser, unsubscribe } from "@/api/ig";
import { registerForPushNotificationsAsync } from "@/api/notifications";
import { Fonts } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { clearCookieBlob, loadCookieBlob } from "@/device/igCookies";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import * as Sentry from "@sentry/react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { Redirect, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
  if (!onboardingComplete) return <Redirect href="/onboarding" />;

  // Show Home UI either way while guest sign-in happens
  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#ffffff"
            />
          }
        >
          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 8,
              alignItems: "center",
              marginBottom: 48,
            }}
          >
            <Image
              source={require("@/assets/images/iSpy.png")}
              style={{ width: 100, height: 36, resizeMode: "contain" }}
            />
            <TouchableOpacity
              onPress={() => sheetRef.current?.expand()}
              style={{ position: "absolute", right: 8, top: 0, padding: 8 }}
            >
              <Ionicons name="settings-outline" size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
            <Text
              style={{
                fontSize: 42,
                color: "white",
                fontFamily: Fonts.rounded,
                fontWeight: "800",
                marginBottom: 16,
              }}
            >
              My Targets
            </Text>
            {tracked.length === 0 ? (
              <View
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 48,
                  height: 350,
                }}
              >
                <Text
                  style={{
                    fontSize: 28,
                    color: "white",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                    marginBottom: 8,
                  }}
                >
                  No targets found 😬
                </Text>
                <Text
                  style={{
                    color: "white",
                    opacity: 0.9,
                    textAlign: "center",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                  }}
                >
                  Start tracking someone by tapping the button below
                </Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {tracked.map((t) => {
                  const notifOn = !!(
                    t.tracking_followers || t.tracking_following
                  );
                  return (
                    <View
                      key={t.username}
                      style={{
                        backgroundColor: "white",
                        borderRadius: 18,
                        padding: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        shadowColor: "#000",
                        shadowOpacity: 0.05,
                        shadowRadius: 8,
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => goToTrack(t.username)}
                        activeOpacity={0.8}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          flex: 1,
                        }}
                      >
                        <Image
                          source={{
                            uri:
                              t.profile_pic_url || "https://i.pravatar.cc/80",
                          }}
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            marginRight: 12,
                          }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontFamily: Fonts.rounded,
                              fontWeight: "700",
                            }}
                          >
                            @{t.username}
                          </Text>
                          <Text
                            style={{
                              fontFamily: Fonts.rounded,
                              color: "#6B7280",
                            }}
                          >
                            {t.follower_count ?? "-"} followers ·{" "}
                            {t.following_count ?? "-"} following
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => toggleNotifications(t.username, notifOn)}
                        activeOpacity={0.7}
                        style={{
                          alignItems: "center",
                          paddingHorizontal: 6,
                          paddingVertical: 4,
                        }}
                      >
                        <Ionicons
                          name={
                            notifOn
                              ? "notifications-outline"
                              : "notifications-off-outline"
                          }
                          size={20}
                          color={notifOn ? "#111827" : "#9CA3AF"}
                        />
                        <Text
                          style={{
                            fontFamily: Fonts.rounded,
                            color: notifOn ? "#111827" : "#9CA3AF",
                            fontSize: 12,
                          }}
                        >
                          {notifOn ? "On" : "Off"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
        {/* Notifications pill */}
        <View style={{ paddingHorizontal: 16, marginTop: 20 }}>
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 20,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 22, marginRight: 10 }}>🛎️</Text>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: Fonts.rounded,
                  fontWeight: "bold",
                  fontSize: 18,
                }}
              >
                Notifications are{" "}
                {notifOn ? "on" : notifOn === false ? "off" : "unknown"}
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.rounded,
                  color: "#6B7280",
                  marginTop: 4,
                }}
              >
                {notifOn ? "You'll be notified" : "You won't be notified"} when
                they follow or unfollow someone.
              </Text>
            </View>
          </View>
        </View>

        {/* CTA */}
        <View style={{ paddingHorizontal: 16, marginVertical: 16 }}>
          <TouchableOpacity
            onPress={() => router.push({ pathname: "/track" })}
            style={{
              backgroundColor: "black",
              borderRadius: 18,
              paddingVertical: 18,
              alignItems: "center",
            }}
            activeOpacity={0.9}
          >
            <Text
              style={{
                color: "white",
                fontFamily: Fonts.rounded,
                fontWeight: "700",
                fontSize: 18,
              }}
            >
              Track someone <Text>＋</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
      {/* Settings bottom sheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={["65%"]}
        enablePanDownToClose
        handleIndicatorStyle={{ backgroundColor: "#D1D5DB" }}
        backgroundStyle={{
          backgroundColor: "#FFF",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
        }}
      >
        <BottomSheetView style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          {/* <View style={{ alignItems: "center", marginBottom: 8 }}>
            <View style={{ width: 40, height: 4, backgroundColor: "#E5E7EB", borderRadius: 2 }} />
          </View> */}
          <Text
            style={{
              fontFamily: Fonts.rounded,
              fontWeight: "800",
              fontSize: 14,
              color: "#6B7280",
              marginBottom: 10,
            }}
          >
            ABOUT
          </Text>
          <View
            style={{
              backgroundColor: "#F3F4F6",
              borderRadius: 16,
              paddingVertical: 6,
              marginBottom: 16,
            }}
          >
            <TouchableOpacity
              onPress={() => Linking.openURL("mailto:team@boring---builds.com")}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={20}
                color="#6B7280"
              />
              <Text style={{ marginLeft: 12, fontFamily: Fonts.rounded }}>
                Talk to us 👋
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => Linking.openURL("itms-apps://itunes.apple.com")}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons name="star-outline" size={20} color="#6B7280" />
              <Text style={{ marginLeft: 12, fontFamily: Fonts.rounded }}>
                Leave a review — help us a lot 🙏
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
              onPress={() => Linking.openURL("https://ispy.framer.website")}
            >
              <Ionicons name="help-circle-outline" size={20} color="#6B7280" />
              <Text style={{ marginLeft: 12, fontFamily: Fonts.rounded }}>
                FAQ
              </Text>
            </TouchableOpacity>
          </View>

          {/* Instagram device session */}
          {/* <Text
            style={{
              fontFamily: Fonts.rounded,
              fontWeight: "800",
              fontSize: 14,
              color: "#6B7280",
              marginBottom: 10,
            }}
          >
            INSTAGRAM DEVICE SESSION
          </Text>
          <View
            style={{
              backgroundColor: "#F3F4F6",
              borderRadius: 16,
              paddingVertical: 10,
              paddingHorizontal: 12,
              marginBottom: 16,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons
                  name={hasIgSession ? "checkmark-circle" : "alert-circle"}
                  size={20}
                  color={hasIgSession ? "#10B981" : "#F59E0B"}
                />
                <Text style={{ marginLeft: 8, fontFamily: Fonts.rounded }}>
                  {hasIgSession ? "Logged in (device)" : "Not logged in"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={clearIgSession}
                disabled={!hasIgSession}
                style={{
                  backgroundColor: hasIgSession ? "#111827" : "#D1D5DB",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Text
                  style={{
                    color: "white",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                  }}
                >
                  Clear
                </Text>
              </TouchableOpacity>
            </View>
            <Text
              style={{
                marginTop: 8,
                fontSize: 12,
                color: "#6B7280",
                fontFamily: Fonts.rounded,
              }}
            >
              We store your Instagram session on this device only. Clearing it
              will stop recent-following checks for private targets until you
              log in again.
            </Text>
          </View> */}

          <Text
            style={{
              fontFamily: Fonts.rounded,
              fontWeight: "800",
              fontSize: 14,
              color: "#6B7280",
              marginBottom: 10,
            }}
          >
            LEGAL STUFF
          </Text>
          <View
            style={{
              backgroundColor: "#F3F4F6",
              borderRadius: 16,
              paddingVertical: 6,
              marginBottom: 16,
            }}
          >
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(
                  "https://ispy.framer.website/legal/privacy-policy",
                )
              }
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
              <Text style={{ marginLeft: 12, fontFamily: Fonts.rounded }}>
                Privacy policy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(
                  "https://ispy.framer.website/legal/terms-of-service",
                )
              }
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons
                name="document-text-outline"
                size={20}
                color="#6B7280"
              />
              <Text style={{ marginLeft: 12, fontFamily: Fonts.rounded }}>
                Terms and conditions
              </Text>
            </TouchableOpacity>
          </View>

          {/* Language selector (visual only) */}
          <View style={{ alignItems: "center", marginVertical: 8 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#F3F4F6",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Text style={{ fontSize: 18, marginRight: 8 }}>🇺🇸</Text>
              <Text style={{ fontFamily: Fonts.rounded, marginRight: 6 }}>
                English
              </Text>
              <Ionicons name="chevron-down" size={18} color="#6B7280" />
            </View>
          </View>

          <View style={{ alignItems: "center", marginTop: 24 }}>
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center" }}
            >
              <Ionicons name="copy-outline" size={18} color="#6B7280" />
              <Text style={{ marginLeft: 8, fontFamily: Fonts.rounded }}>
                Copy your ID
              </Text>
            </TouchableOpacity>
            <Text
              style={{
                marginTop: 16,
                fontFamily: Fonts.rounded,
                color: "#6B7280",
              }}
            >
              Made with ❤️ in NYC 🏙️
            </Text>
            <Text
              style={{
                marginTop: 6,
                fontFamily: Fonts.rounded,
                color: "#9CA3AF",
              }}
            >
              iSpy - 1.3.1
            </Text>
          </View>
        </BottomSheetView>
      </BottomSheet>
    </LinearGradient>
  );
}
