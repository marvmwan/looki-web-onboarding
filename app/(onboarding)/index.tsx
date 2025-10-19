import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import React from 'react';
import { Button, Text, View } from 'react-native';

export default function OnboardingScreen() {
  const { setOnboardingComplete, isAuthenticated } = useAuth();
  const router = useRouter();

  const finish = async () => {
    await setOnboardingComplete(true);
    router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/guest');
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 12 }}>Welcome to iSpy</Text>
      <Text style={{ textAlign: 'center', marginBottom: 24 }}>
        Learn how the app works. You can add additional slides later.
      </Text>
      <Button title="Get started" onPress={finish} />
    </View>
  );
}


