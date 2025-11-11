import type {
  AnalyzedFollowersAndFollowing,
  RecentFollow,
  UserProfile,
} from "@/api/ig";
import { Fonts } from "@/constants/theme";
import { trackDetailViewed, trackScreenViewed } from "@/lib/analytics";
import { proxyMediaUrl } from "@/lib/proxy";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

export default function TrackDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const root = navigation.getParent();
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
    // fallback to legacy param so older links don't break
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
    trackScreenViewed("Track Detail", { username });
    trackDetailViewed(username, false);
  }, [username]);

  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <ScrollView
        // contentContainerStyle={{ height: 100 }}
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
            <TouchableOpacity
              onPress={() =>
                root?.reset({ index: 0, routes: [{ name: "index" }] })
              }
              style={{ position: "absolute", right: 8, top: 0, padding: 8 }}
            >
              <Ionicons name="home-outline" size={24} color="white" />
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
                    proxyMediaUrl(userProfile?.profile_pic_url) ??
                    "https://i.pravatar.cc/80",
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
                        <View key={`${it.name}-${idx}`}>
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
                const Card = ({
                  title,
                  count,
                  from,
                  to,
                  avatars,
                  tilt,
                }: {
                  title: string;
                  count: number;
                  from: string;
                  to: string;
                  avatars: string[];
                  tilt: "left" | "right";
                }) => (
                  <View
                    style={{
                      flex: 1,
                      transform: [
                        { rotate: tilt === "left" ? "-8deg" : "8deg" },
                      ],
                      shadowColor: "#000",
                      shadowOpacity: 0.15,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 4 },
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: "white",
                        borderRadius: 28,
                        padding: 6,
                      }}
                    >
                      <LinearGradient
                        colors={[from, to]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={{
                          borderRadius: 22,
                          padding: 16,
                          height: 180,
                          justifyContent: "space-between",
                        }}
                      >
                        <View>
                          <Text
                            style={{
                              color: "white",
                              fontSize: 44,
                              fontWeight: "900",
                              fontFamily: Fonts.rounded,
                            }}
                          >
                            {count}
                          </Text>
                          <Text
                            style={{
                              color: "white",
                              fontSize: 18,
                              fontFamily: Fonts.rounded,
                            }}
                          >
                            {title}
                          </Text>
                        </View>
                        <View
                          style={{ flexDirection: "row", alignItems: "center" }}
                        >
                          {avatars.slice(0, 4).map((a, i) => (
                            <Image
                              key={i}
                              source={{ uri: a }}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 16,
                                borderWidth: 2,
                                borderColor: "white",
                                marginRight: -14,
                              }}
                            />
                          ))}
                          {avatars.length > 4 ? (
                            <View
                              style={{
                                marginLeft: 2,
                                backgroundColor: "white",
                                borderRadius: 14,
                                paddingHorizontal: 10,
                                paddingVertical: 4,
                              }}
                            >
                              <Text
                                style={{
                                  fontWeight: "700",
                                  fontFamily: Fonts.rounded,
                                }}
                              >
                                +{avatars.length - 4}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </LinearGradient>
                    </View>
                  </View>
                );
                const girlsAvatars = girls.map(
                  (g) =>
                    proxyMediaUrl(g.profile_pic_url) ??
                    "https://i.pravatar.cc/60",
                );
                const guysAvatars = guys.map(
                  (g) =>
                    proxyMediaUrl(g.profile_pic_url) ??
                    "https://i.pravatar.cc/60",
                );
                const others = Math.max(
                  0,
                  analyzed.following.length - girls.length - guys.length,
                );
                return (
                  <>
                    <View style={{ flexDirection: "row", gap: 12 }}>
                      <Card
                        title="girls"
                        count={girls.length}
                        from="#FF6BC1"
                        to="#FFB3A7"
                        avatars={girlsAvatars}
                        tilt="left"
                      />
                      <Card
                        title="guys"
                        count={guys.length}
                        from="#6AA8FF"
                        to="#B6E1FF"
                        avatars={guysAvatars}
                        tilt="right"
                      />
                    </View>
                    <Text
                      style={{
                        textAlign: "center",
                        marginTop: 8,
                        opacity: 0.7,
                        fontFamily: Fonts.rounded,
                      }}
                    >
                      And {others} others
                    </Text>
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
                  marginBottom: 12,
                }}
              >
                <View style={{ flex: 1 }}>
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
                  <View
                    style={{
                      backgroundColor: "#F3F4F6",
                      borderRadius: 18,
                      padding: 4,
                      flexDirection: "row",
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
                  {filtered.map((u) => (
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
                          uri:
                            proxyMediaUrl(u.profile_pic_url) ??
                            "https://i.pravatar.cc/60",
                        }}
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          marginRight: 12,
                        }}
                      />
                      <View style={{ flex: 1 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "baseline",
                          }}
                        >
                          {u.full_name ? (
                            <Text
                              style={{
                                fontFamily: Fonts.rounded,
                                fontWeight: "bold",
                              }}
                            >
                              {u.full_name}
                            </Text>
                          ) : null}
                        </View>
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
    </LinearGradient>
  );
}
