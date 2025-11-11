const variant =
  process.env.APP_VARIANT || process.env.EXPO_PUBLIC_APP_VARIANT || "";
const isDevelopment = variant === "development";
const envApiUrl = process.env.EXPO_PUBLIC_API_URL;

export default {
  expo: {
    name: "iSpy",
    slug: "ispy",
    platforms: ["web"],
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "ispy",
    userInterfaceStyle: "automatic",
    runtimeVersion: "1.0.0",
    newArchEnabled: true,
    splash: {
      image: "./assets/images/splash.png",
      resizeMode: "cover",
      backgroundColor: "#ffffff",
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: "com.boringbuildscompany.ispy",
      buildNumber: isDevelopment ? "1.0.0" : "8",
      infoPlist: {
        UIBackgroundModes: [
          "fetch",
          "remote-notification",
          "fetch",
          "remote-notification",
        ],
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
    },
    web: {
      output: "static",
      favicon: "./assets/images/favicon.png",
      bundler: "metro"
    },
    plugins: [
      "expo-router",
      "expo-notifications",
      "@bacons/apple-targets",
      [
        "expo-build-properties",
        {
          android: {
            minSdkVersion: 26,
          },
          ios: {
            deploymentTarget: "15.1", // or higher
          },
        },
      ],
      "expo-secure-store",
      [
        "@sentry/react-native/expo",
        {
          url: "https://sentry.io/",
          project: "ispy-frontend",
          organization: "boring-builds",
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      router: {},
      eas: {
        projectId: "8b9ece15-3f5f-4c68-80e5-1c55b7c09917",
        build: {
          experimental: {
            ios: {
              appExtensions: [
                {
                  bundleIdentifier:
                    "com.boringbuildscompany.ispy.notification-service",
                  targetName: "notificationservice",
                  entitlements: {},
                },
              ],
            },
          },
        },
      },
      apiUrl:
        envApiUrl ||
        (isDevelopment
          ? "http://192.168.1.37:8000/ispy"
          : "https://useskiniq.com/ispy"),
    },
    owner: "boringbuildscompany",
  },
};
