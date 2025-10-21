import type { RecentFollow, UserProfile } from "@/api/ig";
import { Fonts } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TrackDetailScreen() {
  const router = useRouter();
  const {
    username,
    userProfile: userProfileStr,
    recentFollows: recentFollowsStr,
  } = useLocalSearchParams<{
    username: string;
    userProfile?: string;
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
  const recentFollows = useMemo<RecentFollow[]>(() => {
    try {
      return recentFollowsStr
        ? (JSON.parse(recentFollowsStr as string) as RecentFollow[])
        : [];
    } catch {
      return [];
    }
  }, [recentFollowsStr]);
  const [filter, setFilter] = useState<"all" | "girls" | "guys">("all");
  const filtered = useMemo(() => {
    if (filter === "girls")
      return recentFollows.filter((u) => u.gender === "female");
    if (filter === "guys")
      return recentFollows.filter((u) => u.gender === "male");
    return recentFollows;
  }, [filter, recentFollows]);

  console.log("userProfile", userProfileStr);
  console.log("username", username);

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
            <TouchableOpacity
              style={{ position: "absolute", right: 8, top: 0, padding: 8 }}
            >
              <Ionicons name="settings-outline" size={24} color="white" />
            </TouchableOpacity>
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
              </View>
            </View>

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
                {(userProfile?.full_name ?? username)?.toString().toUpperCase()}{" "}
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
                const girls = recentFollows.filter(
                  (u) => u.gender === "female",
                );
                const guys = recentFollows.filter((u) => u.gender === "male");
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
              <Text
                style={{
                  fontFamily: Fonts.rounded,
                  fontWeight: "bold",
                  fontSize: 20,
                  marginBottom: 12,
                }}
              >
                Who {userProfile?.full_name ?? username} recently followed (
                {recentFollows.length})
              </Text>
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
                    <View
                      key={u.id}
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <Image
                        source={{
                          uri: u.profile_pic_url ?? "https://i.pravatar.cc/60",
                        }}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          marginRight: 10,
                        }}
                      />
                      <Text style={{ fontFamily: Fonts.rounded }}>
                        {u.username}
                      </Text>
                    </View>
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
              ✓ Get notified when he follows someone
            </Text>
          </View>
          <TouchableOpacity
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
