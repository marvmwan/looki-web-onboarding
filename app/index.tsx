import { useAuth } from '@/contexts/AuthContext';
import { Redirect } from 'expo-router';

export default function Index() {
  const { bootstrapping, onboardingComplete, isAuthenticated } = useAuth();

  if (bootstrapping) return null;

  if (!onboardingComplete) {
    return <Redirect href="/(onboarding)" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/guest" />;
  }

  return <Redirect href="/(tabs)" />;
}

