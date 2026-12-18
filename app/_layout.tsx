import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Platform, StyleSheet } from "react-native";
import Mapbox from "@rnmapbox/maps";
import { setApiBase } from "@/lib/shared";
import { getSavedLocale } from "@/lib/storage";
import { initObservability, wrapRootComponent } from "@/lib/observability";
import "@/lib/i18n";
import i18n from "@/lib/i18n";
import { colors } from "@/theme/colors";
import * as Notifications from "expo-notifications";
import { setUpNotifications } from "@/lib/push";

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnReconnect: true,
    },
  },
});

const API_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is not set. Define it in your .env before building."
  );
}
setApiBase(API_URL);

initObservability();

const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? "";
if (mapboxToken) {
  Mapbox.setAccessToken(mapboxToken);
  Mapbox.setTelemetryEnabled(false);
}

/** Tapping a wait alert opens its crossing (also when the tap launched the app). */
function useAlertTapNavigation(ready: boolean) {
  useEffect(() => {
    if (!ready || Platform.OS === "web") return;
    let mounted = true;
    const open = (response: Notifications.NotificationResponse | null) => {
      const id = Number(response?.notification.request.content.data?.crossingId);
      if (mounted && id > 0) router.push(`/crossing/${id}`);
    };
    setUpNotifications(i18n.t("alerts.channelName")).catch(() => undefined);
    Notifications.getLastNotificationResponseAsync()
      .then((r) => {
        open(r);
        if (r) Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
      })
      .catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [ready]);
}

function RootLayout() {
  const [fontsLoaded] = useFonts({
    "SpaceGrotesk":          SpaceGrotesk_400Regular,
    "SpaceGrotesk-Medium":   SpaceGrotesk_500Medium,
    "SpaceGrotesk-SemiBold": SpaceGrotesk_600SemiBold,
    "SpaceGrotesk-Bold":     SpaceGrotesk_700Bold,
    "DMSans-Regular":        DMSans_400Regular,
    "DMSans-Medium":         DMSans_500Medium,
    "DMSans-SemiBold":       DMSans_600SemiBold,
    "DMSans-Bold":           DMSans_700Bold,
  });

  useAlertTapNavigation(fontsLoaded);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  useEffect(() => {
    (async () => {
      const saved = await getSavedLocale();
      if (saved && saved !== i18n.language) {
        i18n.changeLanguage(saved);
      }
    })();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.navy[950] },
            // iOS gets the platform-default push (slide-with-parallax + edge
            // swipe back). Android gets a softer fade-through, which matches
            // Material's "shared axis" feel and stays subtle on lower-end
            // devices where slide_from_right can stutter.
            animation: Platform.select({
              ios: "default",
              android: "fade_from_bottom",
              default: "slide_from_right",
            }),
            gestureEnabled: true,
          }}
        />
        <StatusBar style="light" />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
});

export default wrapRootComponent(RootLayout);
