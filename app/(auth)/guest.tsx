import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Button, Text, View } from "react-native";

export default function GuestAuthScreen() {
  const { signInGuest } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPress = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInGuest();
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message ?? "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: "600", marginBottom: 16 }}>
        Continue as Guest
      </Text>
      {error ? (
        <Text style={{ color: "red", marginBottom: 8 }}>{error}</Text>
      ) : null}
      {loading ? (
        <ActivityIndicator />
      ) : (
        <Button title="Continue" onPress={onPress} />
      )}
    </View>
  );
}
