import { STORAGE_KEYS } from "@/storage/keys";
import AsyncStorage from "@react-native-async-storage/async-storage";
import "react-native-get-random-values";
import { v4 as uuidv4 } from "uuid";

export async function getPersistentDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(STORAGE_KEYS.deviceId);
  if (existing) return existing;

  const generatedId = uuidv4();
  await AsyncStorage.setItem(STORAGE_KEYS.deviceId, generatedId);
  return generatedId;
}
