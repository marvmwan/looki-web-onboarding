import { STORAGE_KEYS } from '@/storage/keys';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export async function getPersistentDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(STORAGE_KEYS.deviceId);
  if (existing) return existing;

  let deviceId: string | null = null;
  try {
    if (Application?.getIosIdForVendorAsync) {
      deviceId = await Application.getIosIdForVendorAsync();
    }
    if (!deviceId && Application?.androidId) {
      deviceId = Application.androidId ?? null;
    }
  } catch {}

  if (!deviceId) deviceId = uuidv4();

  await AsyncStorage.setItem(STORAGE_KEYS.deviceId, deviceId);
  return deviceId;
}


