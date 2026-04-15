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
import { useCrossings } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import CrossingCard from "@/components/CrossingCard";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";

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

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("favorites.title")}</Text>
        <Text style={styles.subtitle}>{t("favorites.subtitle")}</Text>
      </View>

      {isLoading && (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((i) => (
            <SkeletonLoader key={i} height={96} borderRadius={12} />
          ))}
        </View>
      )}

      {!isLoading && favorites.length === 0 && (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Heart size={24} color={colors.slate[700]} strokeWidth={1.5} />
          </View>
          <Text style={styles.emptyTitle}>{t("favorites.empty")}</Text>
          <Text style={styles.emptyHint}>{t("favorites.emptyHint")}</Text>
          <Pressable onPress={() => router.push("/")} style={styles.browseBtn}>
            <Text style={styles.browseBtnText}>
              {t("favorites.browseCrossings")}
            </Text>
          </Pressable>
        </View>
      )}

      {!isLoading && favorites.length > 0 && (
        <FlatList
          data={favorites}
          renderItem={({ item }) => (
            <CrossingCard
              crossing={item}
              isFavorite={isFavorite(item.id)}
              preferredLane={preferredLane}
              onFavToggle={handleFavToggle}
            />
          )}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.listContent, { paddingBottom: 16 }]}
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
    paddingTop: 16,
    paddingBottom: 16,
  },
  title: {
    fontFamily: "Outfit-Bold",
    fontSize: 18,
    color: colors.white,
  },
  subtitle: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
    marginTop: 2,
  },
  skeletonContainer: {
    padding: 16,
    gap: 8,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    paddingTop: 80,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: "DMSans-Medium",
    fontSize: 14,
    color: colors.slate[400],
  },
  emptyHint: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[600],
    marginTop: 4,
    textAlign: "center",
    maxWidth: 200,
  },
  browseBtn: {
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  browseBtnText: {
    fontFamily: "DMSans-Medium",
    fontSize: 14,
    color: colors.slate[300],
  },
});
