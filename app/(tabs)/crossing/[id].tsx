import { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import * as Haptics from "expo-haptics";
import { ArrowLeft, Heart } from "lucide-react-native";
import {
  getWaitStatus,
  STATUS_COLORS,
  MX_STATE_ABBR,
  LANE_CODES,
  type LaneCode,
} from "@/lib/shared";
import { useCrossing, usePredictions } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import FreshnessIndicator from "@/components/FreshnessIndicator";
import WeatherWidget from "@/components/WeatherWidget";
import ExchangeRate from "@/components/ExchangeRate";
import WaitTimeChart from "@/components/WaitTimeChart";
import TrafficMapView from "@/components/TrafficMapView";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";

type LaneTab =
  | "standard_vehicle"
  | "sentri"
  | "ready_lane"
  | "pedestrian"
  | "pedestrian_ready"
  | "commercial";

export default function CrossingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const crossingId = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const [selectedLane, setSelectedLane] = useState<LaneTab>("standard_vehicle");
  const { timezone } = usePreferences();
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(crossingId);

  const { data: crossing, isLoading, refetch } = useCrossing(crossingId);

  const { data: predictions } = usePredictions(
    crossingId,
    selectedLane,
    timezone
  );

  const handleFav = useCallback(async () => {
    await toggle(crossingId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [crossingId, toggle]);

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.headerBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.slate[400]} />
          </Pressable>
        </View>
        <View style={styles.skeletonContainer}>
          <SkeletonLoader height={32} width={200} borderRadius={8} />
          <SkeletonLoader height={256} borderRadius={12} />
          <SkeletonLoader height={80} borderRadius={12} />
        </View>
      </View>
    );
  }

  if (!crossing) {
    return (
      <View
        style={[styles.container, styles.center, { paddingTop: insets.top }]}
      >
        <Text style={styles.notFoundText}>{t("crossing.notFound")}</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.goBackText}>{t("crossing.goBack")}</Text>
        </Pressable>
      </View>
    );
  }

  const primaryLane = crossing.lanes.find((l) => l.laneType === selectedLane);
  const knownLanes = new Set<string>(LANE_CODES);
  const availableLanes = crossing.lanes
    .map((l) => l.laneType as LaneTab)
    .filter((l) => knownLanes.has(l));

  const heroMinutes = primaryLane?.waitMinutes ?? null;
  const heroIsClosed = primaryLane?.isClosed ?? false;
  const heroStatus = getWaitStatus(heroMinutes, heroIsClosed);
  const heroColor = STATUS_COLORS[heroStatus];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.headerBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.slate[400]} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {crossing.name}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {crossing.cityMx},{" "}
            {MX_STATE_ABBR[crossing.stateMx] ?? crossing.stateMx} →{" "}
            {crossing.cityUs}, {crossing.stateUs}
          </Text>
        </View>
        <Pressable onPress={handleFav} style={styles.favBtn}>
          <Heart
            size={18}
            color={fav ? colors.red[400] : colors.slate[600]}
            fill={fav ? colors.red[400] : "none"}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 56 + insets.bottom + 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.slate[400]}
            colors={[colors.slate[400]]}
          />
        }
      >
        {/* Lane tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.laneTabs}
          style={styles.laneTabsContainer}
        >
          {availableLanes.map((lane) => {
            const l = crossing.lanes.find((x) => x.laneType === lane);
            const s = getWaitStatus(l?.waitMinutes ?? null, l?.isClosed);
            const c = STATUS_COLORS[s];
            const isActive = selectedLane === lane;
            return (
              <Pressable
                key={lane}
                onPress={() => setSelectedLane(lane)}
                style={[styles.laneTab, isActive && styles.laneTabActive]}
              >
                <Text
                  style={[
                    styles.laneTabText,
                    isActive && styles.laneTabTextActive,
                  ]}
                >
                  {t(`lanes.${lane}`)}
                </Text>
                {l && !l.isClosed && l.waitMinutes !== null && (
                  <Text style={[styles.laneTabWait, { color: c }]}>
                    {l.waitMinutes}m
                  </Text>
                )}
                {l?.isClosed && (
                  <Text style={styles.laneTabClosed}>{t("common.closed")}</Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Hero wait time */}
        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.heroWaitContainer}>
              <Text style={[styles.heroWait, { color: heroColor }]}>
                {heroIsClosed
                  ? "—"
                  : heroMinutes !== null
                    ? String(heroMinutes)
                    : "—"}
              </Text>
              <View style={styles.heroLabels}>
                <Text style={styles.heroUnit}>
                  {heroIsClosed
                    ? t("common.closed")
                    : heroMinutes !== null
                      ? t("common.min")
                      : t("common.na")}
                </Text>
                {primaryLane?.lanesOpen != null && !heroIsClosed && (
                  <Text style={styles.heroLanesOpen}>
                    {t("crossing.lanesOpen", {
                      count: primaryLane.lanesOpen,
                    })}
                  </Text>
                )}
              </View>
            </View>
            <FreshnessIndicator lastUpdated={primaryLane?.updatedAt ?? null} />
          </View>

          {/* Wait time chart */}
          <WaitTimeChart
            recentHistory={crossing.recentHistory ?? []}
            predictions={predictions?.hourly ?? []}
            bestTime={predictions?.bestTime ?? null}
            laneTypeId={primaryLane?.laneTypeId}
            timezone={timezone ?? "America/Tijuana"}
          />
        </View>

        {/* Weather + Exchange rate */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>{t("crossing.weather")}</Text>
            <WeatherWidget
              latitude={crossing.latitude}
              longitude={crossing.longitude}
            />
          </View>
          <View style={styles.infoCard}>
            <ExchangeRate />
          </View>
        </View>

        {/* Traffic map */}
        <View style={styles.trafficMapContainer}>
          <Text style={styles.sectionLabel}>{t("crossing.trafficMap")}</Text>
          <TrafficMapView
            latitude={crossing.latitude}
            longitude={crossing.longitude}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: "rgba(6, 14, 26, 0.95)",
    gap: 12,
  },
  backBtn: {
    padding: 6,
    marginLeft: -6,
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontFamily: "Outfit-Bold",
    fontSize: 16,
    color: colors.white,
  },
  headerSubtitle: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
  },
  favBtn: {
    padding: 8,
    borderRadius: 8,
  },
  skeletonContainer: {
    padding: 16,
    gap: 12,
  },
  notFoundText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[500],
  },
  goBackText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[300],
    marginTop: 12,
  },
  laneTabsContainer: {},
  laneTabs: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  laneTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
    flexShrink: 0,
  },
  laneTabActive: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  laneTabText: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    color: colors.slate[500],
    flexShrink: 0,
  },
  laneTabTextActive: {
    color: colors.white,
  },
  laneTabWait: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  laneTabClosed: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[600],
  },
  heroCard: {
    marginHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  heroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  heroWaitContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  heroWait: {
    fontFamily: "Outfit-Bold",
    fontSize: 56,
    lineHeight: 60,
    fontVariant: ["tabular-nums"],
  },
  heroLabels: {
    gap: 2,
  },
  heroUnit: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[400],
  },
  heroLanesOpen: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[600],
  },
  sectionLabel: {
    fontFamily: "DMSans-Medium",
    fontSize: 10,
    color: colors.slate[600],
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  infoGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 12,
  },
  infoCard: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  infoLabel: {
    fontFamily: "DMSans-Medium",
    fontSize: 10,
    color: colors.slate[600],
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  trafficMapContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
});
