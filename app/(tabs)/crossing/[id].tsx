import { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Heart, Video, ExternalLink } from "lucide-react-native";
import { BlurView } from "expo-blur";
import { androidRipple, hapticTap, isIOS } from "@/theme/platform";
import {
  getWaitStatus,
  STATUS_COLORS,
  MX_STATE_ABBR,
  LANE_CODES,
  formatHours,
  type LaneCode,
} from "@/lib/shared";
import { useCrossing, usePredictions } from "@/hooks/useApi";
import { useFavorites } from "@/hooks/useFavorites";
import { usePreferences } from "@/hooks/usePreferences";
import FreshnessIndicator from "@/components/FreshnessIndicator";
import WeatherWidget from "@/components/WeatherWidget";
import ExchangeRate from "@/components/ExchangeRate";
import WaitTimeChart from "@/components/WaitTimeChart";
import WeeklyPattern from "@/components/WeeklyPattern";
import LaneComparisonCard from "@/components/LaneComparisonCard";
import AlertCard from "@/components/AlertCard";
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
  const { t, i18n } = useTranslation();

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
    hapticTap(fav ? "light" : "medium");
    await toggle(crossingId);
  }, [crossingId, toggle, fav]);

  const handleBack = useCallback(() => {
    hapticTap("selection");
    router.back();
  }, [router]);

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    hapticTap("light");
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.headerBar}>
          {isIOS && (
            <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFill} />
          )}
          <Pressable
            onPress={handleBack}
            android_ripple={androidRipple(undefined, true)}
            style={styles.backBtn}
          >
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
        {isIOS && (
          <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFill} />
        )}
        <Pressable
          onPress={handleBack}
          android_ripple={androidRipple(undefined, true)}
          hitSlop={6}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.text.muted} />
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
        <Pressable
          onPress={handleFav}
          android_ripple={androidRipple("rgba(255,255,255,0.08)", true)}
          hitSlop={8}
          style={styles.favBtn}
        >
          <Heart
            size={20}
            color={fav ? colors.status.red : colors.text.veryMuted}
            fill={fav ? colors.status.red : "transparent"}
            strokeWidth={fav ? 0 : 1.8}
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

        {/* Posted hours + open now */}
        {crossing.hours ? (
          <View style={styles.hoursRow}>
            <Text style={styles.hoursLabel}>{t("crossing.hours")}:</Text>
            <Text style={styles.hoursValue}>{formatHours(crossing.hours, i18n.language)}</Text>
            {crossing.openNow != null && (
              <Text
                style={[
                  styles.hoursOpen,
                  { color: crossing.openNow ? colors.status.green : colors.text.muted },
                ]}
              >
                · {crossing.openNow ? t("common.openNow") : t("common.closedNow")}
              </Text>
            )}
          </View>
        ) : null}

        {crossing.notice ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              <Text style={styles.noticeLabel}>{t("crossing.cbpNotice")}: </Text>
              {crossing.notice}
            </Text>
          </View>
        ) : null}

        {crossing.cameras && crossing.cameras.length > 0 ? (
          <View style={styles.cameraRow} testID="cameras">
            {crossing.cameras.map((c) => (
              <Pressable
                key={c.url}
                accessibilityRole="link"
                onPress={() => {
                  hapticTap("light");
                  Linking.openURL(c.url);
                }}
                style={({ pressed }) => [styles.cameraLink, pressed && { opacity: 0.7 }]}
              >
                <Video size={13} color="#93C5FD" />
                <Text style={styles.cameraText}>{i18n.language.startsWith("es") ? c.nameEs : c.nameEn}</Text>
                <ExternalLink size={11} color="#93C5FD" />
              </Pressable>
            ))}
          </View>
        ) : null}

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

        <WeeklyPattern
          crossingId={crossingId}
          lane={selectedLane}
          laneLabel={t(`lanes.full.${selectedLane}`)}
          timezone={crossing.timezone}
        />

        <AlertCard
          crossingId={crossingId}
          lane={selectedLane}
          laneLabel={t(`lanes.full.${selectedLane}`)}
          currentWait={primaryLane && !primaryLane.isClosed ? primaryLane.waitMinutes : null}
        />

        <LaneComparisonCard crossingId={crossingId} lanes={crossing.lanes} />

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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: isIOS ? "rgba(6,14,26,0.6)" : "rgba(6,14,26,0.98)",
    gap: 10,
    overflow: "hidden",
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
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 16,
    color: colors.text.primary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.text.muted,
  },
  favBtn: {
    padding: 4,
  },
  skeletonContainer: {
    padding: 16,
    gap: 12,
  },
  notFoundText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.muted,
  },
  goBackText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 12,
  },
  laneTabsContainer: {},
  laneTabs: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderFaint,
  },
  laneTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    flexShrink: 0,
  },
  laneTabActive: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderColor: "rgba(255,255,255,0.12)",
  },
  laneTabText: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    color: colors.text.muted,
    flexShrink: 0,
  },
  laneTabTextActive: {
    color: colors.text.primary,
  },
  laneTabWait: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  laneTabClosed: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.veryMuted,
  },
  cameraRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 10,
  },
  cameraLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(96,165,250,0.2)",
    backgroundColor: "rgba(96,165,250,0.08)",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cameraText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: "#93C5FD",
  },
  hoursRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  hoursLabel: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.veryMuted,
  },
  hoursValue: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    color: colors.text.secondary,
  },
  hoursOpen: {
    fontFamily: "DMSans-Bold",
    fontSize: 11,
  },
  noticeBox: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(212, 168, 71, 0.25)",
    backgroundColor: "rgba(212, 168, 71, 0.08)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  noticeText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: "rgba(212, 168, 71, 0.95)",
  },
  noticeLabel: {
    fontFamily: "DMSans-Bold",
  },
  heroCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    paddingBottom: 18,
    marginBottom: 12,
    marginTop: 12,
  },
  heroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 20,
  },
  heroWaitContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
  },
  heroWait: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 76,
    lineHeight: 76,
    fontVariant: ["tabular-nums"],
  },
  heroLabels: {
    gap: 4,
  },
  heroUnit: {
    fontFamily: "SpaceGrotesk",
    fontSize: 18,
    color: colors.text.muted,
  },
  heroLanesOpen: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.text.veryMuted,
  },
  sectionLabel: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 10,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  infoGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 12,
  },
  infoCard: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    paddingHorizontal: 16,
  },
  infoLabel: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 10,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  trafficMapContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
});
