import type {
  AnalyzedFollowersAndFollowing,
  RecentFollow,
  UserProfile,
} from "@/api/ig";
import { Fonts } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { usePlacement } from "expo-superwall";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  trackDetailViewed,
  trackPaywallCTAClicked,
  trackPaywallDismissed,
  trackPaywallViewed,
  trackPurchaseRestored,
  trackPurchaseSuccess,
  trackScreenViewed,
} from "@/lib/analytics";
import { SafeAreaView } from "react-native-safe-area-context";

const INTEREST_EMOJI: Record<string, string> = {
  Fitness: "💪",
  Running: "🏃",
  Cycling: "🚴",
  Swimming: "🏊",
  "Yoga & Pilates": "🧘",
  "Outdoor & Hiking": "🥾",
  "Sports (General)": "🏅",
  Fashion: "👗",
  "Beauty & Skincare": "💄",
  "Hair & Makeup": "💇",
  "Food & Cooking": "🍳",
  Restaurants: "🍽️",
  "Coffee & Cafes": "☕",
  Travel: "✈️",
  Photography: "📷",
  "Art & Design": "🎨",
  Music: "🎵",
  "Movies & TV": "🎬",
  Gaming: "🎮",
  Technology: "💻",
  "Science & Education": "🔬",
  "Business & Entrepreneurship": "💼",
  "Finance & Investing": "📈",
  "Crypto & Web3": "🪙",
  "Health & Wellness": "🩺",
  "Mindfulness & Meditation": "🧘‍♂️",
  "Parenting & Family": "👨‍👩‍👧",
  "Pets & Animals": "🐾",
  "Home & Garden": "🏡",
  "DIY & Crafts": "🧰",
  Automotive: "🚗",
  "News & Politics": "🗞️",
  "Books & Writing": "📚",
};
export default function GatedTrackDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  // Toggle device IG login similar to loading.tsx
  const USE_DEVICE_IG = true;
  const {
    username,
    userProfile: userProfileStr,
    analyzed: analyzedStr,
    recentFollows: legacyRecentFollowsStr,
  } = useLocalSearchParams<{
    username: string;
    userProfile?: string;
    analyzed?: string;
    // legacy support
    recentFollows?: string;
  }>();

  const root = navigation.getParent();

  // useEffect(() => {
  //   const state = root?.getState()
  //   console.log('Navigator state:', JSON.stringify(state, null, 2))

  //   if (state?.routeNames) {
  //     console.log('All route names in this navigator:', state.routeNames)
  //   } else {
  //     console.log('No routeNames found—might be a leaf navigator.')
  //   }
  // }, [navigation])

  const { registerPlacement } = usePlacement({
    onError: (err) => {
      console.error("Placement Error:", err);
      alert("Something went wrong. Please try again.");
    },
    onPresent: (info) => {
      console.log("Paywall Presented:", info);
      trackPaywallViewed("gated_detail", info.identifier || info.name);
    },
    onDismiss: (info, result) => {
      console.log("Paywall Dismissed:", info, "Result:", result);
      if (result.type === "purchased") {
        trackPurchaseSuccess(
          result.productId || "unknown",
          undefined,
          undefined,
          undefined,
        );
        resetAndRouteToCorrectScreen();
      } else if (result.type === "restored") {
        trackPurchaseRestored(["unknown"]);
        resetAndRouteToCorrectScreen();
      } else {
        trackPaywallDismissed("gated_detail");
      }
    },
    onSkip: (reason) => {
      console.log("Paywall Skipped:", reason.type);
      resetAndRouteToCorrectScreen();
    },
  });

  const handleTriggerPlacement = async () => {
    trackPaywallCTAClicked("gated_detail");
    await registerPlacement({
      placement: "campaign_trigger",
    });
  };

  const userProfile = useMemo<UserProfile | undefined>(() => {
    try {
      return userProfileStr
        ? (JSON.parse(userProfileStr as string) as UserProfile)
        : undefined;
    } catch {
      return undefined;
    }
  }, [userProfileStr]);
  const analyzed = useMemo<AnalyzedFollowersAndFollowing>(() => {
    try {
      if (analyzedStr) {
        return JSON.parse(
          analyzedStr as string,
        ) as AnalyzedFollowersAndFollowing;
      }
    } catch {}
    try {
      const legacy = legacyRecentFollowsStr
        ? (JSON.parse(legacyRecentFollowsStr as string) as RecentFollow[])
        : [];
      return {
        followers: [],
        following: legacy,
        interests: null,
      } as AnalyzedFollowersAndFollowing;
    } catch {
      return {
        followers: [],
        following: [],
        interests: null,
      } as AnalyzedFollowersAndFollowing;
    }
  }, [analyzedStr, legacyRecentFollowsStr]);
  const [tab, setTab] = useState<"following" | "followers">("following");
  const [filter, setFilter] = useState<"all" | "girls" | "guys">("all");
  const currentList =
    tab === "following" ? analyzed.following : analyzed.followers;
  const filtered = useMemo(() => {
    if (filter === "girls")
      return currentList.filter((u) => u.gender === "female");
    if (filter === "guys")
      return currentList.filter((u) => u.gender === "male");
    return currentList;
  }, [filter, currentList]);

  // Track screen view on mount
  useEffect(() => {
    trackScreenViewed("Track Detail (Gated)", { username });
    trackDetailViewed(username, true);
  }, [username]);

  const resetAndRouteToConnectInstagram = () => {
    root?.reset({
      index: 1,
      routes: [
        { name: "index" },
        {
          name: "track",
          state: {
            index: 0,
            routes: [
              {
                name: "connect-instagram",
                params: {
                  username,
                  userProfile: JSON.stringify(userProfile),
                },
              },
            ],
          },
        },
      ],
    });
  };

  const resetAndRouteToConnectInstagramWebView = () => {
    root?.reset({
      index: 1,
      routes: [
        { name: "index" },
        {
          name: "track",
          state: {
            index: 0,
            routes: [
              {
                name: "loading",
                params: {
                  username,
                  // userProfile: JSON.stringify(userProfile),
                },
              },
            ],
          },
        },
      ],
    });
  };

  const resetAndRouteToDetail = () => {
    root?.reset({
      index: 1,
      routes: [
        { name: "index" },
        {
          name: "track",
          state: {
            index: 0,
            routes: [
              {
                name: "detail",
                params: {
                  username,
                  userProfile: JSON.stringify(userProfile),
                  analyzed: analyzedStr || JSON.stringify(analyzed),
                },
              },
            ],
          },
        },
      ],
    });
  };

  const resetAndRouteToCorrectScreen = useCallback(() => {
    if (userProfile?.is_private) {
      if (USE_DEVICE_IG) {
        resetAndRouteToConnectInstagramWebView();
      } else {
        resetAndRouteToConnectInstagram();
      }
    } else {
      resetAndRouteToDetail();
    }
  }, [userProfile]);

  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ height: 100 }}
        // bounces
        // overScrollMode="always"
        // onScrollEndDrag={(e) => { /* snap back */ (e.target as any)?.scrollTo?.({ y: 0, animated: true }); }}
        showsVerticalScrollIndicator={false}
        // contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      >
        <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 8,
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ position: "absolute", left: 8, top: 0, padding: 8 }}
            >
              <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <Image
              source={require("@/assets/images/iSpy.png")}
              style={{ width: 100, height: 36, resizeMode: "contain" }}
            />
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            <View
              style={{
                alignSelf: "stretch",
                backgroundColor: "rgba(255,255,255,0.95)",
                borderRadius: 28,
                padding: 12,
                marginTop: 12,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Image
                source={{
                  uri:
                    userProfile?.profile_pic_url ?? "https://i.pravatar.cc/80",
                }}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  marginRight: 10,
                }}
              />
              <View>
                <Text style={{ fontFamily: Fonts.rounded, fontWeight: "bold" }}>
                  {(userProfile?.full_name ?? username)
                    ?.toString()
                    .toUpperCase()}{" "}
                  @{username}
                </Text>
                <Text style={{ fontFamily: Fonts.rounded, opacity: 0.8 }}>
                  {userProfile?.follower_count ?? "-"} followers ·{" "}
                  {userProfile?.following_count ?? "-"} following
                </Text>
                {userProfile?.is_private && (
                  <View
                    style={{
                      backgroundColor: "red",
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 12,
                      marginTop: 4,
                      alignSelf: "flex-start",
                    }}
                  >
                    <Text
                      style={{
                        color: "white",
                        fontFamily: Fonts.rounded,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      Private Account 🤫
                    </Text>
                  </View>
                )}
              </View>
            </View>
            {/* Interests Card */}
            {analyzed?.interests && analyzed.interests.length > 0 ? (
              <View
                style={{
                  marginTop: 16,
                  backgroundColor: "white",
                  borderRadius: 24,
                  padding: 16,
                }}
              >
                <Text
                  style={{
                    fontSize: 18,
                    fontWeight: "800",
                    fontFamily: Fonts.rounded,
                    marginBottom: 10,
                    textAlign: "center",
                  }}
                >
                  Top interests
                </Text>

                <View style={{ gap: 10 }}>
                  {analyzed.interests
                    .slice()
                    .sort((a, b) => (b.score || 0) - (a.score || 0))
                    .slice(0, 8)
                    .map((it, idx) => {
                      console.log(it);
                      const pctRaw =
                        typeof it.score === "number" ? it.score : 0;
                      const pct = Math.max(
                        0,
                        Math.min(
                          100,
                          pctRaw > 1 ? pctRaw : Math.round(pctRaw * 100),
                        ),
                      );
                      return (
                        <View key={`${it.name}-${idx}`} style={{ padding: 8 }}>
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              marginBottom: 6,
                            }}
                          >
                            <Text style={{ fontSize: 18, marginRight: 8 }}>
                              {INTEREST_EMOJI[it.name] || "✨"}
                            </Text>
                            <Text
                              style={{
                                fontFamily: Fonts.rounded,
                                fontWeight: "700",
                                flex: 1,
                              }}
                            >
                              {it.name}
                            </Text>
                            <Text
                              style={{
                                fontFamily: Fonts.rounded,
                                color: "#6B7280",
                              }}
                            >
                              {pct}%
                            </Text>
                          </View>
                          <View
                            style={{
                              height: 10,
                              borderRadius: 6,
                              backgroundColor: "#E5E7EB",
                              overflow: "hidden",
                            }}
                          >
                            <LinearGradient
                              colors={["#0073E6", "#00CCC5"]}
                              start={{ x: 0, y: 0.5 }}
                              end={{ x: 1, y: 0.5 }}
                              style={{ width: `${pct}%`, height: "100%" }}
                            />
                          </View>
                          <BlurView
                            intensity={14}
                            style={{ ...StyleSheet.absoluteFillObject }}
                          ></BlurView>
                        </View>
                      );
                    })}
                </View>
              </View>
            ) : null}

            <View
              style={{
                marginTop: 20,
                backgroundColor: "white",
                borderRadius: 24,
                padding: 16,
              }}
            >
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "800",
                  fontFamily: Fonts.rounded,
                  textAlign: "center",
                  marginBottom: 6,
                }}
              >
                Things to know about{" "}
                {(userProfile?.full_name || `@${username}`)
                  ?.toString()
                  .toUpperCase()}{" "}
                👀
              </Text>
              <Text
                style={{
                  textAlign: "center",
                  opacity: 0.7,
                  fontFamily: Fonts.rounded,
                  marginBottom: 14,
                }}
              >
                he recently followed
              </Text>
              {(() => {
                const girls = analyzed.following.filter(
                  (u) => u.gender === "female",
                );
                const guys = analyzed.following.filter(
                  (u) => u.gender === "male",
                );
                const Bar = ({
                  title,
                  count,
                  colorFrom,
                  colorTo,
                  avatars,
                }: {
                  title: string;
                  count: number;
                  colorFrom: string;
                  colorTo: string;
                  avatars: string[];
                }) => (
                  <View style={{ marginBottom: 14 }}>
                    <LinearGradient
                      colors={[colorFrom, colorTo]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{
                        borderRadius: 22,
                        padding: 12,
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      {avatars.slice(0, 3).map((a, i) => (
                        <Image
                          key={i}
                          source={{ uri: a }}
                          blurRadius={14}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            marginRight: -10,
                            borderWidth: 2,
                            borderColor: "white",
                          }}
                        />
                      ))}
                      <Text
                        style={{
                          color: "white",
                          fontSize: 22,
                          fontFamily: Fonts.rounded,
                          marginLeft: 16,
                          fontWeight: "bold",
                        }}
                      >
                        {count} {title}
                      </Text>
                      <View
                        style={{
                          marginLeft: "auto",
                          backgroundColor: "white",
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 18,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: Fonts.rounded,
                            fontWeight: "700",
                          }}
                        >
                          +{Math.max(0, count - 3)}
                        </Text>
                      </View>
                    </LinearGradient>
                  </View>
                );
                return (
                  <>
                    <Bar
                      title="girls"
                      count={girls.length}
                      colorFrom="#EC49B2"
                      colorTo="#A569FF"
                      avatars={girls.map(
                        (g) => g.profile_pic_url ?? "https://i.pravatar.cc/60",
                      )}
                    />
                    <Bar
                      title="guys"
                      count={guys.length}
                      colorFrom="#4D7CFE"
                      colorTo="#9EDCFF"
                      avatars={guys.map(
                        (g) => g.profile_pic_url ?? "https://i.pravatar.cc/60",
                      )}
                    />
                  </>
                );
              })()}
            </View>

            <View
              style={{
                marginTop: 16,
                backgroundColor: "rgba(255,255,255,0.95)",
                borderRadius: 24,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                  height: 70,
                }}
              >
                <View style={{ width: "60%" }}>
                  <Text
                    style={{
                      fontFamily: Fonts.rounded,
                      fontWeight: "600",
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  >
                    Who{" "}
                    {(userProfile?.full_name || `@${username}`)
                      ?.toString()
                      .toUpperCase()}{" "}
                    {tab === "following"
                      ? `recently followed (${analyzed.following.length})`
                      : `recently got followed by (${analyzed.followers.length})`}
                  </Text>
                </View>

                {/* Following/Followers toggle */}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "flex-end",
                    marginBottom: 10,
                  }}
                >
                  <TouchableOpacity
                    onPress={() =>
                      setTab(tab === "following" ? "followers" : "following")
                    }
                    style={{
                      backgroundColor: "#EAEFFF",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 14,
                    }}
                  >
                    <View
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <Text
                        style={{
                          fontFamily: Fonts.rounded,
                          fontWeight: "700",
                          color: "#111827",
                        }}
                      >
                        {tab === "following" ? "Following" : "Followers"}
                      </Text>
                      <Ionicons
                        name="chevron-expand"
                        size={20}
                        color="#999"
                        style={{ marginLeft: 4 }}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Filter row */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <TouchableOpacity
                  onPress={() => setFilter("girls")}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: filter === "girls" ? "#EC49B2" : "#FFF",
                    borderRadius: 18,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    marginRight: 8,
                    elevation: filter === "girls" ? 4 : 0,
                  }}
                >
                  <Text style={{ fontSize: 22, marginRight: 6 }}>👱‍♀️</Text>
                  <Text
                    style={{
                      fontFamily: Fonts.rounded,
                      fontWeight: "700",
                      color: filter === "girls" ? "#FFF" : "#000",
                    }}
                  >
                    Girls
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setFilter("guys")}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: filter === "guys" ? "#34A7FB" : "#FFF",
                    borderRadius: 18,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    marginRight: 8,
                    elevation: filter === "guys" ? 4 : 0,
                  }}
                >
                  <Text style={{ fontSize: 22, marginRight: 6 }}>👨‍🦱</Text>
                  <Text
                    style={{
                      fontFamily: Fonts.rounded,
                      fontWeight: "700",
                      color: filter === "guys" ? "#FFF" : "#000",
                    }}
                  >
                    Guys
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setFilter("all")}
                  style={{
                    marginLeft: "auto",
                    backgroundColor: filter === "all" ? "#FF8A8A" : "#EFEFEF",
                    borderRadius: 18,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    elevation: filter === "all" ? 4 : 0,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: Fonts.rounded,
                      fontWeight: "700",
                      color: filter === "all" ? "white" : "#111",
                    }}
                  >
                    All Follows
                  </Text>
                </TouchableOpacity>
              </View>

              {filtered.length === 0 ? (
                <Text style={{ fontFamily: Fonts.rounded, opacity: 0.8 }}>
                  No recent follows yet.
                </Text>
              ) : (
                <View style={{ gap: 12 }}>
                  {filtered.slice(0, 10).map((u) => (
                    <TouchableOpacity
                      key={u.id}
                      activeOpacity={0.8}
                      onPress={() =>
                        Linking.openURL(`https://instagram.com/${u.username}`)
                      }
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: "#FFF",
                        borderRadius: 14,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                      }}
                    >
                      <Image
                        source={{
                          uri: u.profile_pic_url ?? "https://i.pravatar.cc/60",
                        }}
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          marginRight: 12,
                        }}
                        // blur avatar so user cannot identify
                        blurRadius={6}
                      />

                      <View style={{ flex: 1, flexDirection: "column" }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "baseline",
                          }}
                        >
                          {u.full_name ? (
                            <>
                              <Text
                                style={{
                                  fontFamily: Fonts.rounded,
                                  fontWeight: "bold",
                                }}
                              >
                                {u.full_name}
                              </Text>
                              <BlurView
                                intensity={10}
                                style={{ ...StyleSheet.absoluteFillObject }}
                              />
                            </>
                          ) : null}
                        </View>
                        <View>
                          <BlurView
                            intensity={10}
                            style={{ ...StyleSheet.absoluteFillObject }}
                          >
                            <Text
                              style={{
                                fontFamily: Fonts.rounded,
                                color: "#888",
                                marginTop: 2,
                              }}
                            >
                              <Text
                                style={{
                                  fontFamily: Fonts.rounded,
                                  fontWeight: "700",
                                  marginRight: 6,
                                }}
                              >
                                @{u.username}
                              </Text>
                            </Text>
                          </BlurView>
                        </View>
                        {/* <BlurView intensity={10}  style={{  ...StyleSheet.absoluteFillObject}}/> */}
                      </View>

                      <Ionicons name="chevron-forward" size={20} color="#999" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
      <BottomSheet
        index={0}
        snapPoints={["30%"]}
        enablePanDownToClose={false}
        handleStyle={{ display: "none" as any }}
        backgroundStyle={{
          backgroundColor: "white",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
        }}
      >
        <BottomSheetView
          style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 }}
        >
          <View style={{ gap: 10, marginTop: 8, marginBottom: 16 }}>
            <Text
              style={{
                fontSize: 18,
                fontFamily: Fonts.rounded,
                fontWeight: "600",
              }}
            >
              ✓ Discover the truth in seconds
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontFamily: Fonts.rounded,
                fontWeight: "600",
              }}
            >
              ✓ Cancel anytime, no commitment
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontFamily: Fonts.rounded,
                fontWeight: "600",
              }}
            >
              {/* ✓ Get notified when they follow someone */}✓ Get notified when
              their interests change
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleTriggerPlacement}
            style={{
              marginTop: 16,
              backgroundColor: "black",
              paddingVertical: 22,
              borderRadius: 18,
              alignItems: "center",
              marginBottom: 16,
            }}
            activeOpacity={0.9}
          >
            <Text
              style={{
                color: "white",
                fontFamily: Fonts.rounded,
                fontWeight: "700",
                fontSize: 22,
              }}
            >
              Unlock Now 🔒
            </Text>
          </TouchableOpacity>
        </BottomSheetView>
      </BottomSheet>
    </LinearGradient>
  );
}
