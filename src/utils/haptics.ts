// Small vibrations used across the app (Lab 7: device features).
// Every call is "fire and forget": if the phone has no vibration motor, or we are
// running on the web, the call fails quietly instead of crashing the screen.

import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const supported = Platform.OS === "ios" || Platform.OS === "android";

function safely(run: () => Promise<void>) {
  if (!supported) return;
  run().catch(() => {
    // Haptics are a nice extra; never let them break the app.
  });
}

export const haptics = {
  /** Light tap: buttons, add to stack, + / −. */
  tap: () =>
    safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Selection tick: chips, tabs, switches. */
  select: () => safely(() => Haptics.selectionAsync()),
  /** Success buzz: quest done, order placed, combo unlocked. */
  success: () =>
    safely(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** Error buzz: failed validation or a request that failed. */
  error: () =>
    safely(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    ),
};
