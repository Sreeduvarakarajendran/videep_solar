import { Alert } from 'react-native';
import * as Updates from 'expo-updates';

let isChecking = false;

/**
 * Safely checks for compatible Expo EAS OTA updates in production builds.
 * Never runs in __DEV__ or when expo-updates is disabled (e.g., Expo Go).
 * Prompts the user before reloading so unsaved survey/quotation work is not lost.
 */
export async function checkForOTAUpdateSafely(): Promise<void> {
  if (__DEV__ || !Updates.isEnabled || isChecking) {
    return;
  }

  isChecking = true;
  try {
    const checkResult = await Updates.checkForUpdateAsync();
    if (!checkResult.isAvailable) {
      return;
    }

    const fetchResult = await Updates.fetchUpdateAsync();
    if (fetchResult.isNew) {
      Alert.alert(
        'App Update Ready',
        'A new update for Videep Solar is downloaded and ready to apply. Restart now?',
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
