import { UserProfile } from "@/api/ig";
import { Fonts } from "@/constants/theme";
import { useIgLoginFlow } from "@/hooks/useIgLoginFlow";
import { proxyMediaUrl } from "@/lib/proxy";
import { getPersistentDeviceId } from "@/services/deviceId";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import React, { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ConnectInstagramScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const root = navigation.getParent();
  const sheetRef = React.useRef<BottomSheet>(null);
  const [igUsername, setIgUsername] = React.useState("");
  const [igPassword, setIgPassword] = React.useState("");
  const [selectedMethod, setSelectedMethod] = React.useState<
    string | undefined
  >(undefined);
  const [codeInput, setCodeInput] = React.useState("");
  const { mode, status, errorMessage, codeCtx, startLogin, submitCode, reset } =
    useIgLoginFlow();

  useEffect(() => {
    if (
      mode === "code" &&
      codeCtx &&
      codeCtx.allowedMethods &&
      codeCtx.allowedMethods.length > 1
    ) {
      setSelectedMethod(codeCtx.allowedMethods[0]);
    }
  }, [mode, codeCtx]);
  const { username, userProfile: userProfileStr } = useLocalSearchParams<{
    username: string;
    userProfile: string;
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

  React.useEffect(() => {
    if (mode === "polling" || mode === "success") {
      requestAnimationFrame(() => sheetRef.current?.close());
    } else if (mode === "code" || mode === "error" || mode === "login") {
      // Ensure the sheet is visible for interactive states
      requestAnimationFrame(() => sheetRef.current?.expand());
    } else if (mode === "idle") {
      // leave closed on idle
      requestAnimationFrame(() => sheetRef.current?.close());
    }
  }, [mode]);

  // If the flow errors, drop back to initial hero and alert the user
  React.useEffect(() => {
    if (mode === "error") {
      const msg = errorMessage.includes("Password")
        ? "Make sure your password is correct and try again."
        : "Something went wrong while connecting to Instagram.";

      Alert.alert("Instagram login", msg, [
        {
          text: "Let us know what went wrong :)",
          onPress: async () => {
            const deviceId = await getPersistentDeviceId();
            Linking.openURL(
              `mailto:team@boring---builds.com?subject=Instagram%20Login%20Issue&body=Error:%20${encodeURIComponent(errorMessage)}&deviceId=${deviceId}`,
            );
          },
        },
        {
          text: "Try Again",
          onPress: () => {
            reset();
            requestAnimationFrame(() => sheetRef.current?.close());
          },
        },
      ]);
    }
  }, [mode, errorMessage, reset]);

  console.log("mode", mode);
  console.log("codeCtx", codeCtx);
  console.log("status", status);
  console.log("errorMessage", errorMessage);
  console.log("selectedMethod", selectedMethod);
  console.log("codeInput", codeInput);
  console.log("igUsername", igUsername);
  console.log("igPassword", igPassword);
  console.log("userProfile", userProfile);
  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        {/* Top bar */}
        <View
          style={{ paddingHorizontal: 16, paddingTop: 8, alignItems: "center" }}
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
        </View>

        {/* Content / Overlays */}
        {mode !== "polling" && mode !== "success" && (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 16 }}>
              <Image
                source={require("@/assets/images/instagram-fun-logo.png")}
                style={{ width: 200, height: 150 }}
              />
            </View>
            <View style={{ alignItems: "center", marginBottom: 120 }}>
              <Text
                style={{
                  fontSize: 40,
                  color: "white",
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                  fontWeight: "900",
                }}
              >{`Connect your\nInstagram`}</Text>
              <Text
                style={{
                  color: "white",
                  opacity: 0.9,
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                  marginTop: 16,
                  fontWeight: "bold",
                  fontSize: 16,
                }}
              >{`This profile is private.\nConnect an account who follows ${username ? `@${username}` : "it"}.`}</Text>
            </View>

            <View
              style={{
                position: "absolute",
                bottom: 120,
                width: "100%",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: "white",
                  fontFamily: Fonts.rounded,
                  opacity: 0.9,
                  fontWeight: "bold",
                  fontSize: 16,
                }}
              >
                Safe • Private • 40k+ accounts tracked
              </Text>
            </View>

            {/* CTA */}
            <View
              style={{
                position: "absolute",
                bottom: 40,
                width: "100%",
                paddingHorizontal: 16,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  reset();
                  sheetRef.current?.expand();
                }}
                activeOpacity={0.9}
                style={{
                  backgroundColor: "black",
                  borderRadius: 22,
                  paddingVertical: 18,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "white",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                    fontSize: 18,
                  }}
                >
                  Connect 🔗
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {mode === "polling" && (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 24,
              }}
            >
              <Image
                source={require("@/assets/images/instagram-logo.png")}
                style={{ width: 72, height: 72, borderRadius: 16 }}
              />
              <View style={{ flexDirection: "row", marginHorizontal: 12 }}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <View
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: "rgba(255,255,255,0.85)",
                      marginHorizontal: 4,
                    }}
                  />
                ))}
              </View>
              <Image
                source={require("@/assets/images/iSpy.png")}
                style={{ width: 72, height: 72, resizeMode: "contain" }}
              />
            </View>
            <Text
              style={{
                color: "white",
                fontSize: 44,
                fontWeight: "900",
                fontFamily: Fonts.rounded,
                textAlign: "center",
              }}
            >
              Connecting...
            </Text>
            <Text
              style={{
                color: "white",
                opacity: 0.9,
                textAlign: "center",
                fontFamily: Fonts.rounded,
                marginTop: 12,
              }}
            >{`We're grabbing some info from your account.\nIt might take a short while.`}</Text>
            <View style={{ marginTop: 40, alignItems: "center" }}>
              <Text
                style={{
                  color: "white",
                  fontFamily: Fonts.rounded,
                  fontWeight: "800",
                  fontSize: 18,
                }}
              >
                Fetching Profile ✅
              </Text>
              <View style={{ flexDirection: "row", marginTop: 10 }}>
                <View style={{}}>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.55)",
                      fontFamily: Fonts.rounded,
                      fontWeight: "800",
                      fontSize: 18,
                      marginTop: 0,
                    }}
                  >
                    Syncing with Instagram
                  </Text>
                </View>
                <View
                  style={{ alignItems: "center", justifyContent: "center" }}
                >
                  <ActivityIndicator
                    size="small"
                    color="white"
                    style={{ marginLeft: 8 }}
                  />
                </View>
              </View>
              <Text
                style={{
                  color: "rgba(255,255,255,0.55)",
                  fontFamily: Fonts.rounded,
                  fontWeight: "800",
                  fontSize: 18,
                  marginTop: 10,
                }}
              >
                Analyzing Followers
              </Text>
            </View>
          </View>
        )}

        {mode === "success" && (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <Image
                source={require("@/assets/images/iSpy.png")}
                style={{ width: 72, height: 72, resizeMode: "contain" }}
              />
              <View style={{ width: 8 }} />
              <View
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  borderWidth: 3,
                  borderColor: "white",
                  overflow: "hidden",
                }}
              >
                <Image
                  source={{ uri: proxyMediaUrl(userProfile?.profile_pic_url) }}
                  style={{ width: 54, height: 54 }}
                />
              </View>
            </View>
            {igUsername ? (
              <Text
                style={{
                  color: "white",
                  opacity: 0.95,
                  fontFamily: Fonts.rounded,
                  marginBottom: 6,
                  fontWeight: "bold",
                }}
              >
                @{igUsername} is now
              </Text>
            ) : null}
            <Text
              style={{
                color: "white",
                fontSize: 40,
                fontWeight: "900",
                fontFamily: Fonts.rounded,
                textAlign: "center",
              }}
            >{`Successfully\nConnected!`}</Text>
            <View style={{ width: "100%", marginTop: 24 }}>
              <TouchableOpacity
                onPress={() =>
                  router.replace({
                    pathname: "/track/loading",
                    params: { username },
                  })
                }
                activeOpacity={0.9}
                style={{
                  backgroundColor: "black",
                  borderRadius: 22,
                  paddingVertical: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "white",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                    fontSize: 18,
                  }}
                >
                  Continue
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
      {/* Faux web login sheet (recreated UI) */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={["90%"]}
        enablePanDownToClose
        handleIndicatorStyle={{ backgroundColor: "#D1D5DB" }}
        backgroundStyle={{
          backgroundColor: "#FFF",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
        }}
      >
        <BottomSheetView
          style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8 }}
        >
          {mode === "idle" || mode === "login" ? (
            <>
              <View style={{ alignItems: "center", marginVertical: 12 }}>
                <Text style={{ color: "#6B7280" }}>
                  English <Text>▾</Text>
                </Text>
              </View>
              <View style={{ alignItems: "center", marginBottom: 16 }}>
                <Image
                  source={require("@/assets/images/instagram-logo-cursive.png")}
                  style={{ width: "50%", height: 100, resizeMode: "contain" }}
                />
              </View>
              <View>
                <TextInput
                  value={igUsername}
                  onChangeText={setIgUsername}
                  placeholder="Username"
                  placeholderTextColor="#9CA3AF"
                  style={{
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    marginBottom: 12,
                  }}
                />
                <TextInput
                  value={igPassword}
                  onChangeText={setIgPassword}
                  placeholder="Password"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry
                  style={{
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                  }}
                />
                <TouchableOpacity
                  style={{ alignSelf: "flex-end", marginTop: 8 }}
                >
                  <Text style={{ color: "#3B82F6", fontWeight: "600" }}>
                    Forgot password?
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => startLogin(igUsername, igPassword)}
                  disabled={!igUsername || !igPassword}
                  style={{
                    backgroundColor: "#818CF8",
                    borderRadius: 10,
                    paddingVertical: 14,
                    alignItems: "center",
                    marginTop: 16,
                    opacity: !igUsername || !igPassword ? 0.6 : 1,
                  }}
                >
                  <Text style={{ color: "white", fontWeight: "700" }}>
                    Log in
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={{ alignItems: "center", marginTop: 16 }}>
                <Text>
                  Don&apos;t have an account?{" "}
                  <Text style={{ color: "#3B82F6", fontWeight: "700" }}>
                    Sign up
                  </Text>
                </Text>
              </View>
            </>
          ) : null}

          {mode === "polling" ? (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.rounded,
                  fontWeight: "700",
                  fontSize: 18,
                }}
              >
                Connecting to Instagram…
              </Text>
              <Text style={{ marginTop: 8, color: "#6B7280" }}>
                Status: {status}
              </Text>
            </View>
          ) : null}

          {mode === "code" && codeCtx ? (
            <View style={{ flex: 1 }}>
              {/* Header to mirror Instagram style */}
              <View style={{ alignItems: "center", marginVertical: 12 }}>
                <Text style={{ color: "#6B7280" }}>
                  English <Text>▾</Text>
                </Text>
              </View>
              <View style={{ alignItems: "center", marginBottom: 16 }}>
                <Image
                  source={require("@/assets/images/instagram-logo-cursive.png")}
                  style={{ width: "50%", height: 80, resizeMode: "contain" }}
                />
              </View>

              {/* Title */}
              <Text
                style={{
                  fontWeight: "600",
                  fontSize: 18,
                  marginBottom: 12,
                  textAlign: "center",
                }}
              >
                {codeCtx.step === "two_factor"
                  ? codeCtx.method === "app"
                    ? "Enter the code from your authenticator app"
                    : "Enter the 6‑digit code"
                  : "Enter the code sent to your email / SMS"}
              </Text>

              {/* Method picker */}
              {/* {codeCtx.allowedMethods && codeCtx.allowedMethods.length > 1 ? (
                <View style={{ flexDirection: 'row', marginBottom: 12, justifyContent: 'center' }}>
                  {codeCtx.allowedMethods.map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setSelectedMethod(m)}
                      style={{ backgroundColor: (selectedMethod || codeCtx.method) === m ? '#EEF2FF' : '#F3F4F6', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginHorizontal: 4 }}
                    >
                      <Text style={{ fontFamily: Fonts.rounded }}>{m.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null} */}

              {/* Code input */}
              <TextInput
                value={codeInput}
                onChangeText={setCodeInput}
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                placeholderTextColor="#9CA3AF"
                style={{
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  marginBottom: 12,
                  textAlign: "center",
                  fontSize: 18,
                  letterSpacing: 4,
                }}
              />

              {/* Forgot/Resend helper */}
              {/* <TouchableOpacity style={{ alignSelf: 'flex-end', marginBottom: 12 }}>
                <Text style={{ color: '#3B82F6', fontWeight: '600' }}>Resend code</Text>
              </TouchableOpacity> */}

              {/* Submit */}
              <TouchableOpacity
                onPress={() =>
                  submitCode(codeInput, selectedMethod || codeCtx.method)
                }
                disabled={codeInput.length < 4}
                style={{
                  backgroundColor: "#818CF8",
                  borderRadius: 10,
                  paddingVertical: 14,
                  alignItems: "center",
                  opacity: codeInput.length < 4 ? 0.6 : 1,
                }}
              >
                <Text style={{ color: "white", fontWeight: "700" }}>
                  Submit
                </Text>
              </TouchableOpacity>

              {/* Footer link visual parity */}
              {/* <View style={{ alignItems: 'center', marginTop: 16 }}>
                <Text>
                  Didn&apos;t get a code? <Text style={{ color: '#3B82F6', fontWeight: '700' }}>Try a different method</Text>
                </Text>
              </View> */}
            </View>
          ) : null}

          {mode === "success" ? (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Ionicons name="checkmark-circle" size={64} color="#10B981" />
              <Text
                style={{
                  marginTop: 12,
                  fontFamily: Fonts.rounded,
                  fontWeight: "700",
                }}
              >
                Successfully connected!
              </Text>
              <TouchableOpacity
                onPress={() => {
                  sheetRef.current?.close();
                  router.back();
                }}
                style={{
                  marginTop: 16,
                  backgroundColor: "#111827",
                  borderRadius: 10,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                }}
              >
                <Text style={{ color: "white" }}>Continue</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {mode === "error" ? (
            <View style={{ flex: 1 }}>
              <View style={{ alignItems: "center", marginBottom: 16 }}>
                <Image
                  source={require("@/assets/images/instagram-logo-cursive.png")}
                  style={{ width: "50%", height: 90, resizeMode: "contain" }}
                />
              </View>
              <View
                style={{
                  backgroundColor: "#F3F4F6",
                  borderRadius: 12,
                  padding: 12,
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <Ionicons name="alert-circle" size={28} color="#EF4444" />
              </View>
              <Text
                style={{
                  fontFamily: Fonts.rounded,
                  fontWeight: "800",
                  fontSize: 20,
                  textAlign: "center",
                  marginBottom: 8,
                }}
              >
                Login failed
              </Text>
              <Text
                style={{
                  marginTop: 2,
                  color: "#6B7280",
                  textAlign: "center",
                  fontFamily: Fonts.rounded,
                }}
              >
                {errorMessage ||
                  "Something went wrong while connecting to Instagram."}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  reset();
                }}
                style={{
                  marginTop: 20,
                  backgroundColor: "#111827",
                  borderRadius: 10,
                  paddingVertical: 14,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "white",
                    fontFamily: Fonts.rounded,
                    fontWeight: "700",
                  }}
                >
                  Try again
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => sheetRef.current?.close()}
                style={{ marginTop: 12, alignItems: "center" }}
              >
                <Text style={{ color: "#6B7280", fontFamily: Fonts.rounded }}>
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </BottomSheetView>
      </BottomSheet>
    </LinearGradient>
  );
}
