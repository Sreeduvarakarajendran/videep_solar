import { Alert } from 'react-native';
import * as Updates from 'expo-updates';

let isChecking = false;
let lastCheckedAt = 0;
const CHECK_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours

/**
 * Safely checks for compatible Expo EAS OTA updates in production builds.
 * Never runs in __DEV__ or when expo-updates is disabled (e.g., Expo Go).
 * Prompts the user before reloading so unsaved survey/quotation work is not lost.
 */
export async function checkForOTAUpdateSafely(force = false): Promise<void> {
  if (__DEV__ || !Updates.isEnabled || isChecking) {
    return;
  }

  const now = Date.now();
  if (!force && lastCheckedAt > 0 && now - lastCheckedAt < CHECK_COOLDOWN_MS) {
    return;
  }

  isChecking = true;
  try {
    const checkResult = await Updates.checkForUpdateAsync();
    lastCheckedAt = Date.now();
    if (!checkResult.isAvailable) {
      return;
    }

    const fetchResult = await Updates.fetchUpdateAsync();
    if (fetchResult.isNew) {
      const manifestExtra = (fetchResult.manifest as any)?.metadata || {};
      const message =
        typeof manifestExtra?.message === 'string' && manifestExtra.message.trim()
          ? `\n\nWhat's new: ${manifestExtra.message.trim()}`
          : '';

      Alert.alert(
        'App Update Ready',
        `A new update for Videep Solar is downloaded and ready to apply.${message}\n\nRestart now to apply?`,
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Restart Now',
            onPress: () => {
              Updates.reloadAsync().catch((err) => {
                console.warn('[OTA Update]: Reload failed:', err);
              });
            },
          },
        ]
      );
    }
  } catch (err) {
    // Non-fatal: network offline or runtime mismatch should never block app usage
    console.warn('[OTA Update]: Check skipped/failed:', err);
  } finally {
    isChecking = false;
  }
}
