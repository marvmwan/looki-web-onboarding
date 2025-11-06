import { Fonts } from "@/constants/theme";
import {
  trackScreenViewed,
  trackSearchStarted,
  trackUsernameEntered,
} from "@/lib/analytics";
import { STORAGE_KEYS } from "@/storage/keys";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { usePathname, useRouter } from "expo-router";
import { useUser } from "expo-superwall";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TrackSearchScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const { subscriptionStatus } = useUser();
  const pathname = usePathname();
  console.log("pathname track search", pathname);
  useEffect(() => {
    trackScreenViewed("Track Search");
    trackSearchStarted();
  }, []);

  const clearOnboarding = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.onboardingComplete);
      Alert.alert("Reset", "onboardingComplete removed from storage");
    } catch (e) {
      Alert.alert("Error", "Failed to remove onboarding flag");
    }
  };

  const onContinue = () => {
    if (!username.trim()) return;
    trackUsernameEntered(username.trim());
    router.push({
      pathname: "/track/loading",
      params: { username: username.trim() },
    });
  };
  console.log("subscriptionStatus", subscriptionStatus);

  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <View
          style={{ paddingHorizontal: 16, paddingTop: 8, alignItems: "center" }}
        >
          <TouchableOpacity
            onPress={() => {
              router.back();
            }}
            style={{ position: "absolute", left: 8, top: 0, padding: 8 }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          {/* <TouchableOpacity
            onPress={clearOnboarding}
            style={{ position: "absolute", right: 8, top: 0, padding: 8 }}
          >
            <Ionicons name="refresh-outline" size={22} color="white" />
          </TouchableOpacity> */}
          <Image
            source={require("@/assets/images/iSpy.png")}
            style={{ width: 100, height: 36, resizeMode: "contain" }}
          />
        </View>

        <View style={{ flex: 1, alignItems: "center", paddingHorizontal: 24 }}>
          <Text
            style={{
              fontSize: 56,
              marginTop: 24,
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            👀
          </Text>
          <Text
            style={{
              fontSize: 40,
              color: "white",
              fontFamily: Fonts.rounded,
              fontWeight: "bold",
              textAlign: "center",
              lineHeight: 46,
              marginBottom: 24,
            }}
          >
            {/* Who do you want to track? */}
            Who do you want to know more about?
          </Text>

          <View
            style={{
              width: "100%",
              backgroundColor: "rgba(255,255,255,0.95)",
              borderRadius: 28,
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <TextInput
              value={username}
              onChangeText={setUsername}
              placeholder="@ mike.cornell"
              placeholderTextColor="#A3A3A3"
              autoCapitalize="none"
              style={{ flex: 1, fontSize: 18, fontFamily: Fonts.rounded }}
              returnKeyType="go"
              onSubmitEditing={onContinue}
            />
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "#ECECEC",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="logo-instagram" size={18} color="#222" />
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              width: "100%",
              alignItems: "center",
              marginTop: 12,
              alignSelf: "flex-start",
            }}
          >
            <Ionicons name="checkmark-circle" size={20} color="white" />
            <Text
              style={{
                color: "white",
                marginLeft: 8,
                fontFamily: Fonts.rounded,
                fontSize: 16,
                fontWeight: "bold",
              }}
            >
              Incognito mode: they won&apos;t get notified
            </Text>
          </View>

          <View style={{ flex: 1 }} />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              width: "100%",
              marginBottom: 16,
            }}
          >
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 28, marginBottom: 6 }}>🙈</Text>
              <Text
                style={{
                  color: "white",
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                }}
              >
                100% private
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 28, marginBottom: 6 }}>🔥</Text>
              <Text
                style={{
                  color: "white",
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                }}
              >
                Realtime data
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 28, marginBottom: 6 }}>😌</Text>
              <Text
                style={{
                  color: "white",
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                }}
              >
                Know the truth
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={onContinue}
            disabled={!username.trim()}
            style={{
              width: "100%",
              backgroundColor: "#000",
              paddingVertical: 18,
              borderRadius: 20,
              marginBottom: 24,
              opacity: username.trim() ? 1 : 0.6,
            }}
          >
            <Text
              style={{
                color: "white",
                fontFamily: Fonts.rounded,
                fontWeight: "bold",
                fontSize: 18,
                textAlign: "center",
              }}
            >
              Continue
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
