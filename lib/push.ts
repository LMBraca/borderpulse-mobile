import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

const PUSH_TOKEN_KEY = "borderpulse_push_token";

export type PushRegistration =
  | { status: "granted"; token: string }
  | { status: "denied" | "unsupported" | "error" };

/** Dev-only hook so the browser preview can exercise alerts without a phone. Never active in store builds. */
function devTestToken(): string | null {
  if (__DEV__ && Platform.OS === "web") {
    return (globalThis as { __BP_TEST_PUSH_TOKEN?: string }).__BP_TEST_PUSH_TOKEN ?? null;
  }
  return null;
}

/** Show alerts while the app is open, and name the Android channel (the one Expo push uses by default). */
export async function setUpNotifications(channelName: string): Promise<void> {
  if (Platform.OS === "web") return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: channelName,
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

/** The token saved last time alerts were turned on, without asking for permission. */
export async function getSavedPushToken(): Promise<string | null> {
  const test = devTestToken();
  if (test) return test;
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Ask for notification permission (first time only) and return this install's Expo push token. */
export async function registerForPush(channelName: string): Promise<PushRegistration> {
  const test = devTestToken();
  if (test) return { status: "granted", token: test };
  if (Platform.OS === "web" || !Device.isDevice) return { status: "unsupported" };
  try {
    // Android 13+ only shows the permission prompt once a channel exists
    await setUpNotifications(channelName);
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== "granted") return { status: "denied" };
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, data);
    return { status: "granted", token: data };
  } catch {
    return { status: "error" };
  }
}
