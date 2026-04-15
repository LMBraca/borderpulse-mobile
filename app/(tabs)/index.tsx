import { useState, useCallback, useMemo } from "react";
import {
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
import { Search, X, RefreshCw, AlertTriangle } from "lucide-react-native";
import { type CrossingSummary } from "@/lib/shared";
import { useCrossings } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import CrossingCard from "@/components/CrossingCard";
import FreshnessIndicator from "@/components/FreshnessIndicator";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";

const STATE_ORDER = ["CA", "AZ", "NM", "TX"];

interface Section {
  title: string;
  data: CrossingSummary[];
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");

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

  const sections = useMemo(() => {
    if (!crossings) return [];

    const filtered = crossings.filter((c) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.cityUs.toLowerCase().includes(q) ||
        c.cityMx.toLowerCase().includes(q) ||
        c.stateUs.toLowerCase().includes(q)
      );
    });

    const favorites = filtered.filter((c) => favIds.includes(c.id));
    const others = filtered.filter((c) => !favIds.includes(c.id));

    const grouped = others.reduce<Record<string, CrossingSummary[]>>(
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
  }, [crossings, search, favIds, t]);

  const flatData = useMemo(() => {
    const items: (
      | { type: "header"; title: string }
      | { type: "card"; crossing: CrossingSummary }
    )[] = [];
    for (const section of sections) {
      items.push({ type: "header", title: section.title });
      for (const crossing of section.data) {
        items.push({ type: "card", crossing });
      }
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
    setRefreshing(true);
    await refetch();
    await refreshFavs();
    setRefreshing(false);
  }, [refetch, refreshFavs]);

  const renderItem = useCallback(
    ({ item }: { item: (typeof flatData)[0] }) => {
      if (item.type === "header") {
        return (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{item.title}</Text>
          </View>
        );
      }
      return (
        <CrossingCard
          crossing={item.crossing}
          isFavorite={isFavorite(item.crossing.id)}
          preferredLane={preferredLane}
          onFavToggle={handleFavToggle}
        />
      );
    },
    [isFavorite, preferredLane, handleFavToggle]
  );

  const keyExtractor = useCallback(
    (item: (typeof flatData)[0], index: number) => {
      if (item.type === "header") return `header-${item.title}`;
      return `card-${item.crossing.id}`;
    },
    []
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>{t("common.appName")}</Text>
            <FreshnessIndicator lastUpdated={lastFetch} />
          </View>
          <Pressable onPress={() => refetch()} style={styles.refreshBtn}>
            <RefreshCw size={13} color={colors.slate[500]} strokeWidth={1.5} />
            <Text style={styles.refreshText}>{t("common.refresh")}</Text>
          </Pressable>
        </View>

        <View style={styles.searchContainer}>
          <Search
            size={15}
            color={colors.slate[600]}
            style={styles.searchIcon}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("home.searchPlaceholder")}
            placeholderTextColor={colors.slate[600]}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} style={styles.clearBtn}>
              <X size={13} color={colors.slate[600]} />
            </Pressable>
          )}
        </View>
      </View>

      {/* CBP staleness warning */}
      {isCbpStale && (
        <View style={styles.staleBanner}>
          <AlertTriangle size={14} color={colors.amber[400]} />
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
          contentContainerStyle={[styles.listContent, { paddingBottom: 16 }]}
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
          ListEmptyComponent={
            search ? (
              <View style={styles.emptyContainer}>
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
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: "rgba(6, 14, 26, 0.95)",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
    paddingTop: 8,
  },
  title: {
    fontFamily: "Outfit-Bold",
    fontSize: 18,
    color: colors.white,
    letterSpacing: -0.3,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  refreshText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 8,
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
    color: colors.white,
    paddingVertical: 10,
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
  },
  sectionHeader: {
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionHeaderText: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: colors.slate[500],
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
    color: colors.slate[500],
  },
  retryBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  retryText: {
    fontFamily: "DMSans-Medium",
    fontSize: 14,
    color: colors.slate[300],
  },
  emptyContainer: {
    paddingTop: 64,
    alignItems: "center",
  },
  emptyText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[600],
  },
  staleBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "rgba(251, 191, 36, 0.1)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(251, 191, 36, 0.2)",
  },
  staleText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: "rgba(251, 191, 36, 0.9)",
    flex: 1,
  },
});
