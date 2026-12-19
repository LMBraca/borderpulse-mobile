import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { useCrossings } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import CrossingCard from "@/components/CrossingCard";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";
import { isIOS, hapticTap, androidRipple } from "@/theme/platform";

export default function FavoritesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: crossings, isLoading, refetch } = useCrossings();
  const { favIds, isFavorite, toggle, refresh: refreshFavs } = useFavorites();
  const { preferredLane } = usePreferences();

  const favorites = crossings?.filter((c) => favIds.includes(c.id)) ?? [];

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    hapticTap("light");
    setRefreshing(true);
    await refetch();
    await refreshFavs();
    setRefreshing(false);
  }, [refetch, refreshFavs]);

  const handleFavToggle = useCallback(
    async (id: number) => {
      await toggle(id);
    },
    [toggle]
  );

  const handleBrowse = () => {
    hapticTap("selection");
    router.push("/");
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        {isIOS && (
          <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFill} />
        )}
        <Text style={styles.title}>{t("favorites.title")}</Text>
        <Text style={styles.subtitle}>
          {t("favorites.subtitle", { count: favorites.length })}
        </Text>
      </View>

      {isLoading && (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((i) => (
            <SkeletonLoader key={i} height={96} borderRadius={12} />
          ))}
        </View>
      )}

      {!isLoading && favorites.length === 0 && (
        <Animated.View
          entering={FadeInDown.duration(320).delay(80)}
          style={styles.emptyContainer}
        >
          <View style={styles.emptyIconWrap}>
            <Heart
              size={36}
              color={colors.text.veryMuted}
              strokeWidth={1.4}
            />
          </View>
          <Text style={styles.emptyTitle}>{t("favorites.empty")}</Text>
          <Text style={styles.emptyHint}>{t("favorites.emptyHint")}</Text>
          <Pressable
            onPress={handleBrowse}
            android_ripple={androidRipple()}
            style={({ pressed }) => [
              styles.browseBtn,
              pressed && styles.browseBtnPressed,
            ]}
          >
            <Text style={styles.browseBtnText}>
              {t("favorites.browseCrossings")}
            </Text>
          </Pressable>
        </Animated.View>
      )}

      {!isLoading && favorites.length > 0 && (
        <FlatList
          data={favorites}
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.duration(280)
                .delay(index < 6 ? index * 35 : 0)
                .springify()
                .damping(18)}
            >
              <CrossingCard
                crossing={item}
                isFavorite={isFavorite(item.id)}
                preferredLane={preferredLane}
                onFavToggle={handleFavToggle}
              />
            </Animated.View>
          )}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 16 + (isIOS ? 92 : 16) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.slate[400]}
              colors={[colors.slate[400]]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: isIOS ? "rgba(6,14,26,0.55)" : "rgba(6,14,26,0.98)",
    overflow: "hidden",
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 18,
    color: colors.text.primary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.muted,
    marginTop: 2,
  },
  skeletonContainer: {
    padding: 16,
    gap: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    paddingTop: 80,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: colors.borderFaint,
    marginBottom: 18,
  },
  emptyTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 15,
    color: colors.text.secondary,
    marginBottom: 6,
  },
  emptyHint: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.veryMuted,
    textAlign: "center",
    maxWidth: 240,
    lineHeight: 17,
  },
  browseBtn: {
    marginTop: 22,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
  },
  browseBtnPressed: {
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  browseBtnText: {
    fontFamily: "DMSans-Medium",
    fontSize: 14,
    color: colors.text.secondary,
  },
});
