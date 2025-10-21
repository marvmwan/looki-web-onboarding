import { Fonts } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as StoreReview from "expo-store-review";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  ImageSourcePropType,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
  Layout as RLayout,
  useSharedValue,
} from "react-native-reanimated";
import Carousel, {
  ICarouselInstance,
  Pagination,
} from "react-native-reanimated-carousel";
import { SafeAreaView } from "react-native-safe-area-context";

type Slide =
  | { key: string; type: "testimonials" }
  | { key: string; type: "review"; title: string; subtitle: string }
  | {
      key: string;
      type: "image";
      title: string;
      subtitle?: string;
      image: ImageSourcePropType;
    }
  | { key: string; type: "notify" };

const phoneImage = require("@/assets/images/phone-follows-inspect copy.png");
const phoneImageRecentlyFollowed = require("@/assets/images/phone-recently-followed.png");
const logoImage = require("@/assets/images/iSpy.png");
const numberOneIcon = require("@/assets/images/number-one-app-icon.png");
const phoneImageNotify = require("@/assets/images/phone-blank.png");
const phoneTrack = require("@/assets/images/phone-track.png");

type Review = {
  title: string;
  body: string;
  meta: string;
  stars: number;
  badge?: string;
};

const REVIEWS: Review[] = [
  {
    title: "At least I'm not played anymore",
    body: "He said it was just a chill vacation w the boys... then the app showed 3 new girl follows before the 2nd night 🤌",
    meta: "Alyssa M. • June 2025",
    stars: 5,
  },
  {
    title: "Tinder ain't safe",
    body: "She looked good on our first date, but then I saw she just followed 7 guys the next week. Not for me fellas.",
    meta: "Mike J. • May 2025",
    stars: 5,
  },
  {
    title: "F*CK KATCH",
    body: "My gf found this app and now she knows about the girls I followed. What's wrong with you? You like breaking relationships??",
    meta: "Chad B. • July 2025",
    stars: 1,
    badge: "Particularly proud of this one 😂",
  },

  {
    title: "false alarm but iconic 💍",
    body: "thought my bff was tryna steal my man after katch showed a sus follow... turns out it was for a proposal surprise 😭",
    meta: "Chloe L. • Feb 2025",
    stars: 5,
  },
  {
    title: "Not me checking daily",
    body: "Did i download this for my bf? yes. Do i also use it to stalk my ex's new girl? absolutely. Will I admit it? 🤫",
    meta: "Kayla P. • Jan 2025",
    stars: 5,
  },
  {
    title: "Came for spying, stayed for the tea",
    body: "at first i downloaded it to spy on my bf 😅 but now i mostly use it to keep up with celeb follow drama lol",
    meta: "Lisa H. • May 2025",
    stars: 5,
    badge: "celeb follow is the best drama 👀",
  },
  {
    title: "not the main character 💔",
    body: "was crushing HARD and thought we had a vibe... but the app exposed he was out here following every girl with a pulse. glad i found out early tbh",
    meta: "Jenna S. • July 2025",
    stars: 4,
    badge: "sorry not sorry 🤝",
  },
  {
    title: "girls night my ass",
    body: 'she told me "no guys, just vibes" then katch hit me w 5 follows at 2am. this app really be showing the truth lol',
    meta: "Tyler P. • June 2025",
    stars: 5,
  },
  {
    title: "sorry but this app is ESSENTIAL",
    body: "I'm not playing games and I'm not going to be played. This app is a must have for dating in 2025.",
    meta: "Mia H. • May 2025",
    stars: 5,
  },
];

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function Header({
  showBack,
  onBack,
}: {
  showBack: boolean;
  onBack: () => void;
}) {
  return (
    <View style={{ paddingTop: 24, alignItems: "center" }}>
      {showBack ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onBack}
          style={{
            position: "absolute",
            left: 8,
            top: 16,
            padding: 8,
            marginLeft: 10,
          }}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
      ) : null}
      <Image
        source={logoImage}
        style={{ width: 120, height: 40, resizeMode: "contain" }}
      />
    </View>
  );
}

function Footer({
  total,
  index,
  onNext,
  disabled,
}: {
  total: number;
  index: number;
  onNext: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={{ paddingHorizontal: 24, paddingBottom: 0 }}>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onNext}
        disabled={!!disabled}
        style={{
          backgroundColor: "#000",
          paddingVertical: 20,
          alignItems: "center",
          borderRadius: 16,
          opacity: disabled ? 0.6 : 1,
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
          Continue
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function Stars({ value }: { value: number }) {
  const full = "★★★★★".slice(0, Math.min(5, Math.max(0, value)));
  const empty = "☆☆☆☆☆".slice(0, 5 - Math.min(5, Math.max(0, value)));
  return (
    <Text style={{ fontSize: 18, color: "#FF8A00", fontFamily: Fonts.rounded }}>
      {full}
      <Text style={{ color: "#E0E0E0" }}>{empty}</Text>
    </Text>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <View
      style={{
        backgroundColor: "#fff",
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        position: "relative",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Text
          style={{ fontSize: 14, fontWeight: "700", fontFamily: Fonts.rounded }}
        >
          {review.title}
        </Text>
        <Stars value={review.stars} />
      </View>
      <Text
        style={{ opacity: 0.8, marginBottom: 12, fontFamily: Fonts.rounded }}
      >
        {review.body}
      </Text>
      <Text style={{ opacity: 0.6, fontFamily: Fonts.rounded, fontSize: 12 }}>
        {review.meta}
      </Text>
      {review.badge ? (
        <View
          style={{
            alignSelf: "flex-end",
            backgroundColor: "#7B61FF",
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            position: "absolute",
            right: 12,
            bottom: -12,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
          }}
        >
          <Text style={{ color: "#fff", fontFamily: Fonts.rounded }}>
            {review.badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
function NotifyBubble({ text, imageUrl }: { text: string; imageUrl: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.95)",
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
      }}
    >
      <Image
        source={{ uri: imageUrl }}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          marginRight: 10,
        }}
      />
      <Text style={{ flex: 1, fontFamily: Fonts.rounded }}>{text}</Text>
    </View>
  );
}

function NotifySlide() {
  const notifications = useRef([
    {
      text: "Your crush just followed a girl (she's hot) 💀",
      imageUrl: "https://randomuser.me/api/portraits/women/1.jpg",
    },
    {
      text: "Your bf just followed a girl on a 'boys' night 🚩",
      imageUrl: "https://randomuser.me/api/portraits/men/2.jpg",
    },
    {
      text: 'High school "bestie" just unfollowed you 🖕',
      imageUrl: "https://randomuser.me/api/portraits/women/3.jpg",
    },
    {
      text: "That girl from work just followed your bf 🤨",
      imageUrl: "https://randomuser.me/api/portraits/women/4.jpg",
    },
    {
      text: "Your boss just followed Trump 🫢",
      imageUrl: "https://randomuser.me/api/portraits/men/6.jpg",
    },
    {
      text: "Math teacher follows a OF model 🥴",
      imageUrl: "https://randomuser.me/api/portraits/men/7.jpg",
    },
    {
      text: "Best friend followed your ex 🤨",
      imageUrl: "https://randomuser.me/api/portraits/men/5.jpg",
    },
  ]).current;

  type Item = { id: number; text: string; imageUrl: string };
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let mounted = true;
    const add = () => {
      if (!mounted) return;
      const id = Date.now();
      const notification =
        notifications[Math.floor(Math.random() * notifications.length)];
      setItems((prev) => [{ id, ...notification }, ...prev].slice(0, 3));
      setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.id !== id));
      }, 2600);
    };
    // prime a few
    add();
    const t1 = setTimeout(add, 900);
    const interval = setInterval(add, 1600);
    return () => {
      mounted = false;
      clearInterval(interval);
      clearTimeout(t1);
    };
  }, [notifications]);

  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <Image
        source={phoneImageNotify}
        style={{ width: 600, height: 550, resizeMode: "contain" }}
      />
      {/* Overlay simulated lock screen notifications */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 200, width: 270 }}
      >
        {items.map((it) => (
          <Animated.View
            key={it.id}
            entering={FadeInDown.springify()}
            exiting={FadeOutUp.duration(280)}
            layout={RLayout.springify()}
          >
            <NotifyBubble text={it.text} imageUrl={it.imageUrl} />
          </Animated.View>
        ))}
      </View>
      <View style={{ paddingHorizontal: 24, marginTop: -50 }}>
        <Text
          style={{
            fontSize: 30,
            textAlign: "center",
            marginBottom: 6,
            fontFamily: Fonts.rounded,
            fontWeight: "bold",
            color: "white",
          }}
        >
          Be notified of
        </Text>
        <Text
          style={{
            fontSize: 30,
            textAlign: "center",
            marginBottom: 6,
            fontFamily: Fonts.rounded,
            fontWeight: "bold",
            color: "white",
          }}
        >
          new follows & unfollows
        </Text>
        <Text
          style={{
            textAlign: "center",
            opacity: 0.9,
            fontFamily: Fonts.rounded,
            color: "white",
          }}
        >
          (they won&apos;t know about it 🤫)
        </Text>
      </View>
    </View>
  );
}

function TestimonialsSlide() {
  const { width } = Dimensions.get("window");
  const pages = useMemo(() => chunk<Review>(REVIEWS, 3), []);
  const ref = React.useRef<ICarouselInstance>(null);
  const progress = useSharedValue<number>(0);

  const onPressPagination = (index: number) => {
    ref.current?.scrollTo({
      /**
       * Calculate the difference between the current index and the target index
       * to ensure that the carousel scrolls to the nearest index
       */
      count: index - progress.value,
      animated: true,
    });
  };

  return (
    <View style={{ paddingHorizontal: 0, width }}>
      <Text
        style={{
          fontSize: 18,
          textAlign: "center",
          marginTop: 16,
          marginBottom: 16,
          fontFamily: Fonts.rounded,
          fontWeight: "bold",
          color: "white",
        }}
      >
        What people are saying about iSpy 👇
      </Text>
      <Carousel
        ref={ref}
        data={pages}
        width={width}
        height={470}
        onProgressChange={progress}
        loop={false}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            {item.map((r, idx) => (
              <ReviewCard key={idx} review={r} />
            ))}
          </View>
        )}
      />
      <View style={{ flexDirection: "row", justifyContent: "center" }}>
        <Pagination.Basic
          progress={progress}
          data={pages}
          activeDotStyle={{ backgroundColor: "white" }}
          dotStyle={{
            backgroundColor: "rgba(255, 255, 255, 0.2)",
            borderRadius: 50,
          }}
          containerStyle={{ gap: 5, marginTop: 10 }}
          onPress={onPressPagination}
        />
      </View>
      <View
        style={{
          paddingHorizontal: 24,
          alignItems: "center",
          marginVertical: 8,
        }}
      >
        <Text
          style={{
            fontSize: 24,
            textAlign: "center",
            marginBottom: 16,
            fontFamily: Fonts.rounded,
            fontWeight: "bold",
            color: "white",
          }}
        >
          40k cheaters caught, fake friends spotted & secret crushes exposed!
        </Text>
      </View>
    </View>
  );
}

function ReviewSlide({ title, subtitle }: { title: string; subtitle: string }) {
  useEffect(() => {
    (async () => {
      try {
        const available = await StoreReview.isAvailableAsync();
        if (available) {
          await StoreReview.requestReview();
        }
      } catch {}
    })();
  }, []);

  return (
    <View
      style={{
        paddingHorizontal: 24,
        alignItems: "center",
        flex: 1,
        justifyContent: "space-between",
      }}
    >
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Image
          source={numberOneIcon}
          style={{ width: 300, height: 100, resizeMode: "contain" }}
        />
      </View>

      <View style={{ flex: 1, justifyContent: "center" }}>
        <View
          style={{
            backgroundColor: "rgba(255,255,255,0.25)",
            paddingVertical: 10,
            paddingHorizontal: 18,
            borderRadius: 28,
            marginBottom: 18,
          }}
        >
          <Text style={{ fontSize: 28, textAlign: "center" }}>
            ⭐️⭐️⭐️⭐️⭐️
          </Text>
        </View>

        <Text
          style={{
            fontSize: 28,
            textAlign: "center",
            fontFamily: Fonts.rounded,
            fontWeight: "bold",
            color: "white",
          }}
        >
          {subtitle}
        </Text>
      </View>

      <View style={{ flex: 1, justifyContent: "flex-end", marginBottom: 24 }}>
        <Text
          style={{
            fontSize: 20,
            fontWeight: "bold",
            textAlign: "center",
            fontFamily: Fonts.rounded,
            color: "white",
          }}
        >
          Help us grow 🙏
        </Text>
      </View>
    </View>
  );
}

function ImageSlide({
  title,
  subtitle,
  image,
}: {
  title: string;
  subtitle?: string;
  image: ImageSourcePropType;
}) {
  return (
    <View style={{ paddingHorizontal: 24, alignItems: "center" }}>
      <Image
        source={image}
        style={{ width: 280 * 1.2, height: 500, resizeMode: "contain" }}
      />
      <Text
        style={{
          fontSize: 30,
          textAlign: "center",
          marginBottom: 12,
          fontFamily: Fonts.rounded,
          fontWeight: "bold",
          color: "white",
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            textAlign: "center",
            opacity: 0.8,
            fontFamily: Fonts.rounded,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export default function OnboardingScreen() {
  const { setOnboardingComplete, isAuthenticated, signInGuest } = useAuth();
  const router = useRouter();
  const slides: Slide[] = useMemo(
    () => [
      {
        key: "recent",
        type: "image",
        title: "Instantly view who they recently followed on IG",
        image: phoneImageRecentlyFollowed,
      },
      {
        key: "reveal",
        type: "image",
        title: "Reveal if they followed someone secretly",
        image: phoneImage,
      },
      { key: "notify", type: "notify", image: phoneImageNotify },
      {
        key: "track",
        type: "image",
        title: "Track as many IG accounts as you want",
        image: phoneTrack,
      },
      {
        key: "trusted",
        type: "review",
        title: "#1 Follow Tracker App",
        subtitle: "Trusted by over 1 Million People",
      },
      { key: "testimonials", type: "testimonials" },
    ],
    [],
  );

  const [index, setIndex] = useState(0);
  const [ctaDisabled, setCtaDisabled] = useState(false);

  const onNext = async () => {
    if (index < slides.length - 1) {
      setIndex((i) => i + 1);
    } else {
      await setOnboardingComplete(true);
      if (!isAuthenticated) {
        await signInGuest();
      }
      router.push({ pathname: "/(track)" });
    }
  };

  const current = slides[index];

  useEffect(() => {
    if (current?.type === "review") {
      setCtaDisabled(true);
      const t = setTimeout(() => setCtaDisabled(false), 2000);
      return () => clearTimeout(t);
    }
    setCtaDisabled(false);
  }, [current?.type]);

  return (
    <LinearGradient
      colors={["#0073E6", "#00CCC5"]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <Header
          showBack={index > 0}
          onBack={() => setIndex((i) => Math.max(0, i - 1))}
        />
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          {current.type === "testimonials" && <TestimonialsSlide />}
          {current.type === "review" && (
            <ReviewSlide title={current.title} subtitle={current.subtitle} />
          )}
          {current.type === "image" && (
            <ImageSlide
              title={current.title}
              subtitle={current.subtitle}
              image={current.image}
            />
          )}
          {current.type === "notify" && <NotifySlide />}
        </View>
        <Footer
          total={slides.length}
          index={index}
          onNext={onNext}
          disabled={ctaDisabled}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}
