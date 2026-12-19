import { useState, useCallback, useMemo } from "react";
import {
  Image,
  View,
  Text,
  TextInput,
  FlatList,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Search, X, RefreshCw, AlertTriangle, Compass, LocateFixed, LayoutGrid, Rows3 } from "lucide-react-native";
import Animated, {
  useSharedValue, withRepeat, withSequence, withTiming, useAnimatedStyle,
  FadeInDown,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { type CrossingSummary, areasWestToEast, sortByDistance, formatDistance, foldText } from "@/lib/shared";
import { useCrossings } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import { useNearMe } from "@/hooks/useNearMe";
import CrossingCard from "@/components/CrossingCard";
import AreaChips from "@/components/AreaChips";
import CrossingRow, { CrossingRowHeader } from "@/components/CrossingRow";
import { getHomeView, setHomeView, type HomeView } from "@/lib/storage";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";
import { isIOS, hapticTap, androidRipple } from "@/theme/platform";
import { useEffect } from "react";

const STATE_ORDER = ["CA", "AZ", "NM", "TX"];

interface Section {
  title: string;
  data: CrossingSummary[];
  distances?: string[]; // parallel to data, when sorted by distance
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const nearMe = useNearMe();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [view, setView] = useState<HomeView>("cards");
  useEffect(() => {
    getHomeView().then(setView);
  }, []);
  const toggleView = useCallback(() => {
    hapticTap("selection");
    setView((v) => {
      const next: HomeView = v === "cards" ? "compact" : "cards";
      setHomeView(next);
      return next;
    });
  }, []);

  const {
    data: crossings,
    isLoading,
    isError,
    refetch,
    dataUpdatedAt,
  } = useCrossings();
  const {
    favIds,
    isFavorite,
    toggle: toggleFav,
    refresh: refreshFavs,
  } = useFavorites();
  const { preferredLane } = usePreferences();

  const lastFetch = dataUpdatedAt
    ? new Date(dataUpdatedAt).toISOString()
    : null;

  const CBP_STALE_THRESHOLD = 30 * 60 * 1000; // 30 minutes
  const dataLastUpdated = useMemo(
    () =>
      (crossings ?? []).reduce<string | null>((latest, c) => {
        if (c.lastUpdated && (!latest || c.lastUpdated > latest))
          return c.lastUpdated;
        return latest;
      }, null),
    [crossings]
  );
  const dataAge = dataLastUpdated
    ? Date.now() - new Date(dataLastUpdated).getTime()
    : null;
  const isCbpStale =
    (crossings ?? []).length > 0 &&
    (dataAge === null || dataAge > CBP_STALE_THRESHOLD);

  const formatStaleTime = (age: number): string => {
    if (age >= 86400000) {
      const days = Math.floor(age / 86400000);
      const hrs = Math.floor((age % 86400000) / 3600000);
      return t("common.daysAgo", { days, hrs });
    }
    if (age >= 3600000) {
      return t("common.hoursAgo", { hrs: Math.floor(age / 3600000) });
    }
    return t("common.minsAgo", { mins: Math.floor(age / 60000) });
  };

  const areas = useMemo(() => areasWestToEast(crossings ?? []), [crossings]);

  const sections = useMemo(() => {
    if (!crossings) return [];

    const filtered = crossings.filter((c) => {
      if (area && c.area !== area) return false;
      if (!search) return true;
      // Accent-insensitive, so "juarez" finds Juárez
      const q = foldText(search.trim());
      return [c.name, c.cityUs, c.cityMx, c.stateUs].some((v) => foldText(v).includes(q));
    });

    if (nearMe.here) {
      const sorted = sortByDistance(filtered, nearMe.here);
      if (sorted.length === 0) return [];
      return [{
        title: t("home.nearest"),
        data: sorted.map((s) => s.item),
        distances: sorted.map((s) => formatDistance(s.km, i18n.language)),
      }];
    }

    const favorites = filtered.filter((c) => favIds.includes(c.id));

    // Saved crossings also stay in their state group (as on the website), so saving one never moves the list
    const grouped = filtered.reduce<Record<string, CrossingSummary[]>>(
      (acc, c) => {
        const key = (c.stateUs || "Other").toUpperCase();
        if (!acc[key]) acc[key] = [];
        acc[key].push(c);
        return acc;
      },
      {}
    );

    const sortedStates = Object.keys(grouped).sort((a, b) => {
      const aIdx = STATE_ORDER.indexOf(a);
      const bIdx = STATE_ORDER.indexOf(b);
      return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    });

    const result: Section[] = [];
    if (favorites.length > 0) {
      result.push({ title: t("home.favorites"), data: favorites });
    }
    for (const state of sortedStates) {
      result.push({
        title: t(`home.states.${state}`, { defaultValue: state }),
        data: grouped[state],
      });
    }

    return result;
  }, [crossings, search, area, favIds, t, nearMe.here, i18n.language]);

  const flatData = useMemo(() => {
    const items: (
      | { type: "header"; title: string }
      | { type: "card"; crossing: CrossingSummary; distance?: string; section: string }
    )[] = [];
    for (const section of sections) {
      items.push({ type: "header", title: section.title });
      section.data.forEach((crossing, i) => {
        items.push({ type: "card", crossing, distance: section.distances?.[i], section: section.title });
      });
    }
    return items;
  }, [sections]);

  const handleFavToggle = useCallback(
    async (id: number) => {
      await toggleFav(id);
    },
    [toggleFav]
  );

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    hapticTap("light");
    setRefreshing(true);
    await refetch();
    await refreshFavs();
    setRefreshing(false);
  }, [refetch, refreshFavs]);

  const handleManualRefresh = useCallback(() => {
    hapticTap("selection");
    refetch();
  }, [refetch]);

  const renderItem = useCallback(
    ({ item, index }: { item: (typeof flatData)[0]; index: number }) => {
      if (item.type === "header") {
        return (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{item.title.toUpperCase()}</Text>
          </View>
        );
      }
      if (view === "compact") {
        return <CrossingRow crossing={item.crossing} distance={item.distance} />;
      }
      // Stagger only the first viewport's worth — beyond that, snap into place
      // so scrolling fast doesn't queue dozens of pending animations.
      const delay = index < 8 ? index * 30 : 0;
      return (
        <Animated.View entering={FadeInDown.duration(280).delay(delay).springify().damping(18)}>
          <CrossingCard
            crossing={item.crossing}
            isFavorite={isFavorite(item.crossing.id)}
            preferredLane={preferredLane}
            onFavToggle={handleFavToggle}
            distance={item.distance}
          />
        </Animated.View>
      );
    },
    [isFavorite, preferredLane, handleFavToggle, view]
  );

  const keyExtractor = useCallback(
    (item: (typeof flatData)[0], index: number) => {
      if (item.type === "header") return `header-${item.title}`;
      // A saved crossing appears twice (Saved and its state), so the key includes the section
      return `card-${item.section}-${item.crossing.id}`;
    },
    []
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        {isIOS && (
          <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFill} />
        )}
        <View style={styles.headerTop}>
          {/* Same brand mark as the website: the light logo, not a flashing dot */}
          <View style={styles.brand}>
            <Image source={require("@/assets/images/logo-light.png")} style={styles.brandLogo} accessibilityIgnoresInvertColors />
            <Text style={styles.title}>{t("common.appName")}</Text>
          </View>
          <View style={styles.headerButtons}>
            <Pressable
              onPress={toggleView}
              accessibilityRole="button"
              accessibilityLabel={view === "cards" ? t("home.viewCompact") : t("home.viewCards")}
              testID="toggle-view"
              android_ripple={androidRipple()}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.refreshBtnPressed]}
            >
              {view === "cards" ? (
                <Rows3 size={17} color={colors.text.secondary} strokeWidth={1.8} />
              ) : (
                <LayoutGrid size={17} color={colors.text.secondary} strokeWidth={1.8} />
              )}
            </Pressable>
            <Pressable
              onPress={handleManualRefresh}
              accessibilityRole="button"
              accessibilityLabel={t("common.refresh")}
              android_ripple={androidRipple()}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.refreshBtnPressed]}
            >
              <RefreshCw size={16} color={colors.text.secondary} strokeWidth={1.8} />
            </Pressable>
          </View>
        </View>

        {/* Search, with Near me beside it so its label always fits */}
        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Search size={15} color={colors.text.muted} style={styles.searchIcon} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t("home.searchPlaceholder")}
              placeholderTextColor={colors.text.muted}
              style={styles.searchInput}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} style={styles.clearBtn} hitSlop={8} accessibilityRole="button">
                <X size={15} color={colors.text.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => {
              hapticTap("selection");
              nearMe.toggle();
            }}
            disabled={nearMe.locating}
            accessibilityRole="button"
            accessibilityState={{ selected: !!nearMe.here }}
            testID="near-me"
            android_ripple={androidRipple()}
            style={({ pressed }) => [
              styles.nearBtn,
              nearMe.here && styles.nearBtnActive,
              (pressed || nearMe.locating) && styles.refreshBtnPressed,
            ]}
          >
            <LocateFixed size={15} color={nearMe.here ? "#93C5FD" : colors.text.secondary} strokeWidth={1.8} />
            <Text style={[styles.nearText, nearMe.here && { color: "#93C5FD" }]}>{t("home.nearMe")}</Text>
          </Pressable>
        </View>

        <AreaChips areas={areas} selected={area} onSelect={setArea} />
      </View>

      {(nearMe.locating || nearMe.error) && (
        <Text style={styles.locStatus}>
          {nearMe.locating
            ? t("home.locating")
            : nearMe.error === "denied"
              ? t("home.locationDenied")
              : t("home.locationUnavailable")}
        </Text>
      )}

      {/* CBP staleness warning */}
      {isCbpStale && (
        <View style={styles.staleBanner}>
          <AlertTriangle size={14} color={colors.status.yellow} />
          <Text style={styles.staleText}>
            {dataAge !== null
              ? t("common.cbpStale", { time: formatStaleTime(dataAge) })
              : t("common.cbpNoData")}
          </Text>
        </View>
      )}

      {/* Content */}
      {isLoading && (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonLoader key={i} height={96} borderRadius={12} />
          ))}
        </View>
      )}

      {isError && !isLoading && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{t("home.loadError")}</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryText}>{t("common.retry")}</Text>
          </Pressable>
        </View>
      )}

      {!isLoading && !isError && (
        <FlatList
          data={flatData}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          // When the Saved section appears above, keep what's on screen where it is instead of jumping
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 16 + (isIOS ? 92 : 16) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.slate[400]}
              progressBackgroundColor={colors.navy[800]}
              colors={[colors.slate[400]]}
            />
          }
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            view === "compact" && flatData.length > 0 ? (
              <CrossingRowHeader label={area ? t(`areas.${area}`, { defaultValue: area }) : undefined} />
            ) : null
          }
          ListEmptyComponent={
            search ? (
              <View style={styles.emptyContainer}>
                <Compass size={36} color={colors.text.veryMuted} strokeWidth={1.4} />
                <Text style={styles.emptyText}>
                  {t("home.noResults", { query: search })}
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandLogo: { width: 28, height: 28 },
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: isIOS ? "rgba(6,14,26,0.55)" : "rgba(6,14,26,0.98)",
    overflow: "hidden",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingTop: 8,
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 20,
    color: colors.text.primary,
    letterSpacing: -0.5,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
  },
  headerButtons: {
    flexDirection: "row",
    gap: 6,
  },
  iconBtn: {
    width: 38,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  nearBtn: {
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
  },
  nearText: { fontFamily: "DMSans-Medium", fontSize: 13, color: colors.text.primary },
  nearBtnActive: {
    backgroundColor: "rgba(96,165,250,0.14)",
    borderColor: "rgba(96,165,250,0.35)",
  },
  locStatus: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: "#8A9AB2",
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  refreshBtnPressed: {
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  refreshText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.muted,
  },
  searchContainer: {
    flex: 1,
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  skeletonContainer: {
    padding: 16,
    gap: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sectionHeader: {
    paddingHorizontal: 2,
    paddingTop: 18,
    paddingBottom: 8,
  },
  sectionHeaderText: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.text.veryMuted,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 48,
  },
  errorText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.muted,
  },
  retryBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  retryText: {
    fontFamily: "DMSans-Medium",
    fontSize: 14,
    color: colors.text.secondary,
  },
  emptyContainer: {
    paddingTop: 64,
    alignItems: "center",
    gap: 14,
  },
  emptyText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.veryMuted,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  staleBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "rgba(212, 168, 71, 0.1)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(212, 168, 71, 0.2)",
  },
  staleText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: "rgba(212, 168, 71, 0.9)",
    flex: 1,
  },
});
