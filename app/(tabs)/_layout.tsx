import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { Home, Map, Heart, Settings } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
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

export default function TabLayout() {
  const { t } = useTranslation();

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
            }
          : {
              backgroundColor: "transparent",
              borderTopWidth: 0,
              elevation: 8,
            },
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: {
          fontFamily: "SpaceGrotesk-Medium",
          fontSize: 10,
          marginTop: -2,
        },
        tabBarItemStyle: {
          paddingTop: 6,
          paddingBottom: 6,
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
            <Home size={18} color={color} strokeWidth={focused ? 2.2 : 1.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t("nav.map"),
          tabBarIcon: ({ color, focused }) => (
            <Map size={18} color={color} strokeWidth={focused ? 2.2 : 1.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t("nav.saved"),
          tabBarIcon: ({ color, focused }) => (
            <Heart size={18} color={color} strokeWidth={focused ? 2.2 : 1.5} />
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
            <Settings size={18} color={color} strokeWidth={focused ? 2.2 : 1.5} />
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
