import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { Home, Map, Heart, Settings } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { colors } from "@/theme/colors";
import { isIOS, hapticTap } from "@/theme/platform";

/**
 * Translucent tab bar background. iOS gets a real BlurView with a thin tint
 * (Apple-like). Android gets a solid surface with elevation — Material doesn't
 * use translucent system bars, and BlurView there is fake/perf-heavy.
 */
function TabBarBackground() {
  if (isIOS) {
    return (
      <BlurView
        tint="dark"
        intensity={70}
        style={StyleSheet.absoluteFill}
      />
    );
  }
  return <View style={[StyleSheet.absoluteFill, styles.androidTabBarBg]} />;
}

/**
 * Bar height above the home indicator. Each tab is 5pt padding + a 28pt icon box + a 15pt label + 5pt padding = 53pt,
 * so the bar itself must not add vertical padding (that's what squeezed the labels before).
 */
export const TAB_BAR_HEIGHT = 58;

export default function TabLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarBackground: TabBarBackground,
        tabBarStyle: isIOS
          ? {
              position: "absolute",
              backgroundColor: "transparent",
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: "rgba(255,255,255,0.08)",
              elevation: 0,
              height: TAB_BAR_HEIGHT + insets.bottom,
              paddingTop: 0,
              paddingBottom: insets.bottom,
            }
          : {
              backgroundColor: "transparent",
              borderTopWidth: 0,
              elevation: 8,
              height: TAB_BAR_HEIGHT + insets.bottom,
              paddingTop: 0,
              paddingBottom: insets.bottom,
            },
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: {
          fontFamily: "SpaceGrotesk-Medium",
          fontSize: 11,
          // An explicit line height gives the label a box tall enough for its descenders (they were clipped)
          lineHeight: 15,
        },
        // No vertical padding here: inside the standard 49pt bar it squeezed the labels to nothing
        tabBarItemStyle: {
          borderRadius: 14,
          marginHorizontal: 2,
        },
        sceneStyle: {
          backgroundColor: colors.navy[950],
        },
      }}
      screenListeners={{
        tabPress: () => hapticTap("selection"),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.home"),
          tabBarIcon: ({ color, focused }) => (
            <Home size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t("nav.map"),
          tabBarIcon: ({ color, focused }) => (
            <Map size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t("nav.saved"),
          tabBarIcon: ({ color, focused }) => (
            <Heart size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
          ),
        }}
      />
      <Tabs.Screen
        name="crossing/[id]"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("nav.settings"),
          tabBarIcon: ({ color, focused }) => (
            <Settings size={20} color={color} strokeWidth={focused ? 2.2 : 1.6} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  androidTabBarBg: {
    backgroundColor: colors.navy[900],
  },
});
