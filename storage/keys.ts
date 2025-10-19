export const STORAGE_KEYS = {
  tokens: '@ispy/tokens',
  onboardingComplete: '@ispy/onboardingComplete',
  deviceId: '@ispy/deviceId',
} as const;

export type StorageKey = keyof typeof STORAGE_KEYS;


