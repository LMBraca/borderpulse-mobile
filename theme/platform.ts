import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/**
 * Platform-aware shadow helper.
 * iOS gets soft shadow tokens; Android gets `elevation` so the OS handles
 * tinting/clipping. Pass via spread: `style={[styles.card, nativeShadow(8)]}`.
 */
export function nativeShadow(elevation: number = 4) {
  return Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOpacity: 0.18,
      shadowRadius: elevation * 1.5,
      shadowOffset: { width: 0, height: Math.ceil(elevation / 2) },
    },
    android: {
      elevation,
    },
    default: {},
  });
}

/**
 * Android ripple config for `Pressable.android_ripple`. iOS returns null so
 * Pressable falls back to its `pressed` style. The ripple color stays close
 * to the dark navy palette so it reads as a subtle highlight, not a flash.
 */
export function androidRipple(
  color: string = "rgba(255,255,255,0.06)",
  borderless: boolean = false
) {
  return Platform.OS === "android" ? { color, borderless, foreground: true } : undefined;
}

/**
 * Single haptic call wrapped so we can no-op on platforms where it isn't
 * supported, and so the call sites don't all import expo-haptics directly.
 * `kind` mirrors the most common Apple HIG / Material patterns.
 */
export function hapticTap(kind: "light" | "medium" | "selection" | "success" = "light") {
  if (Platform.OS === "web") return;
  switch (kind) {
    case "selection":
      Haptics.selectionAsync();
      return;
    case "success":
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    case "medium":
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return;
    case "light":
    default:
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

/** Quick boolean shorthands used at call sites — keeps `Platform.OS === ...` out. */
export const isIOS = Platform.OS === "ios";
export const isAndroid = Platform.OS === "android";
