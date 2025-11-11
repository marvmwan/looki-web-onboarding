// import { UserProfile } from "@/api/ig";
// import { Fonts } from "@/constants/theme";
// import { fetchRecentFollowingsForIGUserId } from "@/device/igApi";
// import { clearCookieBlob, saveCookieBlob } from "@/device/igCookies";
// import { getPersistentDeviceId } from "@/services/deviceId";
// // server flow hook not used in device flow
// import { Ionicons } from "@expo/vector-icons";
// import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
// import CookieManager from "@react-native-cookies/cookies";
// import * as Sentry from "@sentry/react-native";
// import { LinearGradient } from "expo-linear-gradient";
// import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
// import React, { useEffect, useMemo, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   Linking,
//   Text,
//   TouchableOpacity,
//   useWindowDimensions,
//   View,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { WebView } from "react-native-webview";

// export default function ConnectInstagramWebViewScreen() {
//   const { height } = useWindowDimensions();
//   const router = useRouter();
//   const navigation = useNavigation();
//   const root = navigation.getParent();
//   const sheetRef = React.useRef<BottomSheet>(null);
//   const webRef = useRef<WebView>(null);
//   const [webKey, setWebKey] = useState(0);
//   const handledRef = useRef(false);
//   const jsCookiesRef = useRef<any>(null); // Store cookies captured from JS context
//   const [stage, setStage] = useState<"idle" | "polling" | "success" | "error">(
//     "idle",
//   );
//   const [errorMessage, setErrorMessage] = useState("");

//   // no-op (legacy server flow removed)
//   const { username, userProfile: userProfileStr } = useLocalSearchParams<{
//     username: string;
//     userProfile: string;
//   }>();

//   const userProfile = useMemo<UserProfile | undefined>(() => {
//     try {
//       return userProfileStr
//         ? (JSON.parse(userProfileStr as string) as UserProfile)
//         : undefined;
//     } catch {
//       return undefined;
//     }
//   }, [userProfileStr]);

//   useEffect(() => {
//     if (stage === "polling") {
//       setTimeout(() => {
//         setStage("success");
//       }, 3000);
//     }
//   }, [stage]);

//   // open/close handled by CTA and cookie capture

//   // If the flow errors, drop back to initial hero and alert the user
//   // helper to show error state
//   function setError(msg: string) {
//     setErrorMessage(msg);
//     setStage("error");
//     Alert.alert("Instagram login", msg, [
//       {
//         text: "Let us know what went wrong :)",
//         onPress: async () => {
//           const deviceId = await getPersistentDeviceId();
//           Linking.openURL(
//             `mailto:team@boring---builds.com?subject=Instagram%20Login%20Issue&body=Error:%20${encodeURIComponent(errorMessage)}&deviceId=${deviceId}`,
//           );
//         },
//       },
//       {
//         text: "Try Again",
//         onPress: () => {
//           // TODO: reset the webview
//           // await wipeWebSession();
//           setStage("idle");
//           requestAnimationFrame(() => sheetRef.current?.expand());
//         },
//       },
//     ]);
//   }

//   console.log("stage", stage);
//   console.log("errorMessage", errorMessage);
//   console.log("userProfile", userProfile);
//   async function handleNavChange(nav: any) {
//     if (handledRef.current) return; // prevent re-entry after capture
//     const url: string = nav?.url || "";
//     if (
//       url.startsWith("https://www.instagram.com/") ||
//       url.includes("/direct/inbox") ||
//       url.includes("/accounts/onetap/")
//     ) {
//       console.log("--------------------------------");
//       console.log("handleNavChange", { url });

//       try {
//         // APPROACH 2: Also try native cookie manager as backup
//         const cookies = await CookieManager.get("https://www.instagram.com");
//         console.log(
//           "CookieManager.get('https://www.instagram.com')",
//           JSON.stringify(cookies, null, 2),
//         );

//         // Try getAll if available (iOS)
//         // let cookiesAll = {};
//         // if (CookieManager.getAll) {
//         //   try {
//         //     cookiesAll = await CookieManager.getAll();
//         //     console.log(
//         //       "CookieManager.getAll()",
//         //       JSON.stringify(cookiesAll, null, 2),
//         //     );
//         //   } catch (err) {
//         //     console.log("CookieManager.getAll error", err);
//         //   }
//         // }

//         console.log("--------------------------------");
//         console.log("FINAL COOKIE SELECTION:");

//         console.log("Final cookies to save:", JSON.stringify(cookies, null, 2));
//         console.log("--------------------------------");

//         if (cookies && Object.keys(cookies).length >= 8 && cookies.sessionid) {
//           handledRef.current = true; // lock immediately
//           try {
//             webRef.current?.stopLoading();
//           } catch {}
//           await saveCookieBlob(cookies as any);
//           // Move to polling then run device fetch
//           setStage("polling");
//           requestAnimationFrame(() => sheetRef.current?.close());
//           try {
//             // small human-like delay before making GraphQL request
//             await new Promise((r) => setTimeout(r, 3000));
//             const follows = await fetchRecentFollowingsForIGUserId(
//               userProfile?.ig_user_id || "",
//             );

//             console.log(
//               "follows from GraphQL SUCCESS",
//               follows.length > 0 ? "✅" : "❌",
//             );
//             console.log("--------------------------------");
//           } catch (e) {
//             console.error("error fetching recent follows", e);
//             Sentry.captureException(e);
//             setError("Something went wrong. Please log in again.");
//           }
//         } else {
//           console.log("⚠️ No sufficient cookies found from any source");
//         }

//         console.log("--------------------------------");
//       } catch (e) {
//         Sentry.captureException(e);
//         Sentry.captureMessage(
//           "Something went wrong with IG cookie capture",
//           "fatal",
//         );
//         setError("Something went wrong. Please try again.");
//       }
//     }
//   }

//   async function wipeWebSession() {
//     try {
//       await CookieManager.clearAll(true);
//     } catch {}
//     try {
//       await clearCookieBlob();
//     } catch {}
//     handledRef.current = false;
//     jsCookiesRef.current = null; // Clear JS cookies too
//     setWebKey((k) => k + 1); // remount WebView to ensure fresh context
//   }

//   return (
//     <LinearGradient
//       colors={["#0073E6", "#00CCC5"]}
//       start={{ x: 0.5, y: 0 }}
//       end={{ x: 0.5, y: 1 }}
//       style={{ flex: 1 }}
//     >
//       <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
//         {/* Top bar */}
//         <View
//           style={{ paddingHorizontal: 16, paddingTop: 8, alignItems: "center" }}
//         >
//           <TouchableOpacity
//             onPress={() => router.back()}
//             style={{ position: "absolute", left: 8, top: 0, padding: 8 }}
//           >
//             <Ionicons name="arrow-back" size={24} color="white" />
//           </TouchableOpacity>
//           <TouchableOpacity
//             onPress={() =>
//               root?.reset({ index: 0, routes: [{ name: "index" }] })
//             }
//             style={{ position: "absolute", right: 8, top: 0, padding: 8 }}
//           >
//             <Ionicons name="home-outline" size={24} color="white" />
//           </TouchableOpacity>
//         </View>

//         {/* Content / Overlays */}
//         {stage === "idle" && (
//           <View
//             style={{
//               flex: 1,
//               alignItems: "center",
//               justifyContent: "center",
//               paddingHorizontal: 24,
//               marginTop: -140,
//             }}
//           >
//             {/* <View style={{ alignItems: "center", marginBottom: 16 }}>
//               <Image
//                 source={require("@/assets/images/instagram-fun-logo.png")}
//                 style={{ width: 200, height: 150 }}
//               />
//             </View> */}
//             <View style={{ alignItems: "center", marginBottom: 24 }}>
//               {/* <Text
//                 style={{
//                   fontSize: 40,
//                   color: "white",
//                   textAlign: "center",
//                   fontFamily: Fonts.rounded,
//                   fontWeight: "900",
//                 }}
//               >{`Connect your\nInstagram`}</Text> */}
//               <Text
//                 style={{
//                   fontSize: 40,
//                   color: "white",
//                   textAlign: "center",
//                   fontFamily: Fonts.rounded,
//                   fontWeight: "900",
//                 }}
//               >{`Connect your\naccount`}</Text>
//               <Text
//                 style={{
//                   color: "white",
//                   opacity: 0.9,
//                   textAlign: "center",
//                   fontFamily: Fonts.rounded,
//                   marginTop: 16,
//                   fontWeight: "bold",
//                   fontSize: 16,
//                 }}
//               >{`This profile is private.\nConnect an account who follows ${username ? `@${username}` : "it"}.`}</Text>
//             </View>
//             {/* Callout: Tell user to "Save info" and reassure privacy */}
//             <View
//               style={{
//                 // position: "absolute",
//                 // bottom: 150,
//                 width: "100%",
//                 alignItems: "center",
//                 paddingHorizontal: 18,
//               }}
//             >
//               <View
//                 style={{
//                   width: "100%",
//                   backgroundColor: "rgba(255,255,255,0.95)",
//                   borderRadius: 18,
//                   paddingVertical: 12,
//                   paddingHorizontal: 14,
//                   marginBottom: 12,
//                   borderWidth: 1,
//                   borderColor: "#E5E7EB",
//                   shadowColor: "#000",
//                   shadowOpacity: 0.08,
//                   shadowRadius: 10,
//                   shadowOffset: { width: 0, height: 4 },
//                   flexDirection: "row",
//                   alignItems: "center",
//                 }}
//               >
//                 <View
//                   style={{
//                     width: 32,
//                     height: 32,
//                     borderRadius: 16,
//                     backgroundColor: "#FFF1B2",
//                     alignItems: "center",
//                     justifyContent: "center",
//                     marginRight: 12,
//                   }}
//                 >
//                   <Text style={{ fontSize: 18 }}>💡</Text>
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text
//                     style={{
//                       color: "#111827",
//                       fontFamily: Fonts.rounded,
//                       fontWeight: "600",
//                       fontSize: 14,
//                       marginBottom: 2,
//                     }}
//                   >
//                     Make sure to tap{" "}
//                     <Text style={{ textDecorationLine: "underline" }}>
//                       &quot;Save info&quot;
//                     </Text>{" "}
//                     after logging in below!
//                   </Text>
//                 </View>
//               </View>
//             </View>
//             <View
//               style={{
//                 // position: "absolute",
//                 // bottom: 150,
//                 width: "100%",
//                 alignItems: "center",
//                 paddingHorizontal: 18,
//               }}
//             >
//               <View
//                 style={{
//                   width: "100%",
//                   backgroundColor: "rgba(255,255,255,0.95)",
//                   borderRadius: 18,
//                   paddingVertical: 12,
//                   paddingHorizontal: 14,
//                   marginBottom: 12,
//                   borderWidth: 1,
//                   borderColor: "#E5E7EB",
//                   shadowColor: "#000",
//                   shadowOpacity: 0.08,
//                   shadowRadius: 10,
//                   shadowOffset: { width: 0, height: 4 },
//                   flexDirection: "row",
//                   alignItems: "center",
//                 }}
//               >
//                 <View
//                   style={{
//                     width: 32,
//                     height: 32,
//                     borderRadius: 16,
//                     backgroundColor: "#FFF1B2",
//                     alignItems: "center",
//                     justifyContent: "center",
//                     marginRight: 12,
//                   }}
//                 >
//                   <Text style={{ fontSize: 18 }}>🔐</Text>
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text
//                     style={{
//                       color: "#111827",
//                       fontFamily: Fonts.rounded,
//                       fontWeight: "600",
//                       fontSize: 14,
//                       marginBottom: 2,
//                     }}
//                   >
//                     We{" "}
//                     <Text style={{ textDecorationLine: "underline" }}>
//                       never
//                     </Text>{" "}
//                     see or store your password or any private info.
//                   </Text>
//                 </View>
//               </View>
//             </View>

//             <View
//               style={{
//                 position: "absolute",
//                 bottom: 120,
//                 width: "100%",
//                 alignItems: "center",
//               }}
//             >
//               <Text
//                 style={{
//                   color: "white",
//                   fontFamily: Fonts.rounded,
//                   opacity: 0.9,
//                   fontWeight: "bold",
//                   fontSize: 16,
//                 }}
//               >
//                 Safe • Private • 40k+ accounts tracked
//               </Text>
//             </View>

//             {/* CTA */}
//             <View
//               style={{
//                 position: "absolute",
//                 bottom: 40,
//                 width: "100%",
//                 paddingHorizontal: 16,
//               }}
//             >
//               <TouchableOpacity
//                 onPress={async () => {
//                   await wipeWebSession();
//                   sheetRef.current?.expand();
//                 }}
//                 activeOpacity={0.9}
//                 style={{
//                   backgroundColor: "black",
//                   borderRadius: 22,
//                   paddingVertical: 24,
//                   alignItems: "center",
//                 }}
//               >
//                 <Text
//                   style={{
//                     color: "white",
//                     fontFamily: Fonts.rounded,
//                     fontWeight: "700",
//                     fontSize: 18,
//                   }}
//                 >
//                   Connect 🔗
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         )}

//         {stage === "polling" && (
//           <View
//             style={{
//               flex: 1,
//               alignItems: "center",
//               justifyContent: "center",
//               paddingHorizontal: 24,
//             }}
//           >
//             <View
//               style={{
//                 flexDirection: "row",
//                 alignItems: "center",
//                 marginBottom: 24,
//               }}
//             >
//               <Image
//                 source={require("@/assets/images/instagram-logo.png")}
//                 style={{ width: 72, height: 72, borderRadius: 16 }}
//               />
//               <View style={{ flexDirection: "row", marginHorizontal: 12 }}>
//                 {Array.from({ length: 8 }).map((_, i) => (
//                   <View
//                     key={i}
//                     style={{
//                       width: 6,
//                       height: 6,
//                       borderRadius: 3,
//                       backgroundColor: "rgba(255,255,255,0.85)",
//                       marginHorizontal: 4,
//                     }}
//                   />
//                 ))}
//               </View>
//               <Image
//                 source={require("@/assets/images/iSpy.png")}
//                 style={{ width: 72, height: 72, resizeMode: "contain" }}
//               />
//             </View>
//             <Text
//               style={{
//                 color: "white",
//                 fontSize: 44,
//                 fontWeight: "900",
//                 fontFamily: Fonts.rounded,
//                 textAlign: "center",
//               }}
//             >
//               Connecting...
//             </Text>
//             <Text
//               style={{
//                 color: "white",
//                 opacity: 0.9,
//                 textAlign: "center",
//                 fontFamily: Fonts.rounded,
//                 marginTop: 12,
//               }}
//             >{`We're grabbing some info from your account.\nIt might take a short while.`}</Text>
//             <View style={{ marginTop: 40, alignItems: "center" }}>
//               <Text
//                 style={{
//                   color: "white",
//                   fontFamily: Fonts.rounded,
//                   fontWeight: "800",
//                   fontSize: 18,
//                 }}
//               >
//                 Fetching Profile ✅
//               </Text>
//               <View style={{ flexDirection: "row", marginTop: 10 }}>
//                 <View style={{}}>
//                   <Text
//                     style={{
//                       color: "rgba(255,255,255,0.55)",
//                       fontFamily: Fonts.rounded,
//                       fontWeight: "800",
//                       fontSize: 18,
//                       marginTop: 0,
//                     }}
//                   >
//                     Syncing with Instagram
//                   </Text>
//                 </View>
//                 <View
//                   style={{ alignItems: "center", justifyContent: "center" }}
//                 >
//                   <ActivityIndicator
//                     size="small"
//                     color="white"
//                     style={{ marginLeft: 8 }}
//                   />
//                 </View>
//               </View>
//               <Text
//                 style={{
//                   color: "rgba(255,255,255,0.55)",
//                   fontFamily: Fonts.rounded,
//                   fontWeight: "800",
//                   fontSize: 18,
//                   marginTop: 10,
//                 }}
//               >
//                 Analyzing Followers
//               </Text>
//             </View>
//           </View>
//         )}

//         {stage === "success" && (
//           <View
//             style={{
//               flex: 1,
//               alignItems: "center",
//               justifyContent: "center",
//               paddingHorizontal: 24,
//             }}
//           >
//             <View
//               style={{
//                 flexDirection: "row",
//                 alignItems: "center",
//                 marginBottom: 18,
//               }}
//             >
//               <Image
//                 source={require("@/assets/images/iSpy.png")}
//                 style={{ width: 72, height: 72, resizeMode: "contain" }}
//               />
//               <View style={{ width: 8 }} />
//               <View
//                 style={{
//                   width: 54,
//                   height: 54,
//                   borderRadius: 27,
//                   borderWidth: 3,
//                   borderColor: "white",
//                   overflow: "hidden",
//                 }}
//               >
//                 <Image
//                   source={{ uri: userProfile?.profile_pic_url }}
//                   style={{ width: 54, height: 54 }}
//                 />
//               </View>
//             </View>
//             {username ? (
//               <Text
//                 style={{
//                   color: "white",
//                   opacity: 0.95,
//                   fontFamily: Fonts.rounded,
//                   marginBottom: 6,
//                   fontWeight: "bold",
//                 }}
//               >
//                 @{username} is now
//               </Text>
//             ) : null}
//             <Text
//               style={{
//                 color: "white",
//                 fontSize: 40,
//                 fontWeight: "900",
//                 fontFamily: Fonts.rounded,
//                 textAlign: "center",
//               }}
//             >{`Successfully\nConnected!`}</Text>
//             <View style={{ width: "100%", marginTop: 24 }}>
//               <TouchableOpacity
//                 onPress={() =>
//                   router.replace({
//                     pathname: "/track/loading",
//                     params: { username },
//                   })
//                 }
//                 activeOpacity={0.9}
//                 style={{
//                   backgroundColor: "black",
//                   borderRadius: 22,
//                   paddingVertical: 16,
//                   alignItems: "center",
//                 }}
//               >
//                 <Text
//                   style={{
//                     color: "white",
//                     fontFamily: Fonts.rounded,
//                     fontWeight: "700",
//                     fontSize: 18,
//                   }}
//                 >
//                   Continue
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         )}
//       </SafeAreaView>
//       {/* Faux web login sheet (recreated UI) */}
//       <BottomSheet
//         ref={sheetRef}
//         index={-1}
//         snapPoints={["90%"]}
//         enablePanDownToClose
//         handleIndicatorStyle={{ backgroundColor: "#D1D5DB" }}
//         backgroundStyle={{
//           backgroundColor: "#FFF",
//           borderTopLeftRadius: 24,
//           borderTopRightRadius: 24,
//         }}
//       >
//         <BottomSheetView
//           style={{ flex: 1, paddingHorizontal: 0, paddingTop: 0 }}
//         >
//           <View style={{ flex: 1, borderRadius: 12, overflow: "hidden" }}>
//             <WebView
//               key={webKey}
//               ref={webRef}
//               style={{ flex: 1, width: "100%", height: height - 100 }}
//               source={{
//                 uri: "https://www.instagram.com/accounts/login/?hl=en&theme=light",
//               }}
//               onNavigationStateChange={handleNavChange}
//               injectedJavaScript={
//                 "window.localStorage && localStorage.clear && localStorage.clear(); window.sessionStorage && sessionStorage.clear && sessionStorage.clear(); window.ReactNativeWebView.postMessage(navigator.userAgent); true;"
//               }
//               injectedJavaScriptBeforeContentLoaded={
//                 "try{window.localStorage && localStorage.clear && localStorage.clear(); window.sessionStorage && sessionStorage.clear && sessionStorage.clear();}catch(e){}; true;"
//               }
//               cacheEnabled={true}
//               sharedCookiesEnabled={true}
//               incognito={false}
//               javaScriptEnabled
//               domStorageEnabled
//               startInLoadingState
//               onShouldStartLoadWithRequest={(req) => {
//                 // Block any further navigations once we've captured cookies
//                 if (handledRef.current) return false;
//                 return true;
//               }}
//               renderLoading={() => (
//                 <View
//                   style={{
//                     position: "absolute",
//                     top: 0,
//                     left: 0,
//                     right: 0,
//                     bottom: 0,
//                     alignItems: "center",
//                     justifyContent: "center",
//                     backgroundColor: "#FFF",
//                   }}
//                 >
//                   <ActivityIndicator size="large" color="#0073E6" />
//                 </View>
//               )}
//             />
//           </View>
//         </BottomSheetView>
//       </BottomSheet>
//     </LinearGradient>
//   );
// }
