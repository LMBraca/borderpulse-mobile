import { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  type CrossingSummary,
  getWaitStatus,
  STATUS_COLORS,
  MX_STATE_ABBR,
} from "@/lib/shared";
import { TrendingUp, TrendingDown, Heart } from "lucide-react-native";
import { colors } from "@/theme/colors";
import StatusDot from "@/components/ui/StatusDot";
import { androidRipple, hapticTap, nativeShadow } from "@/theme/platform";

interface CrossingCardProps {
  crossing: CrossingSummary;
  isFavorite: boolean;
  preferredLane: string;
  onFavToggle: (id: number) => void;
  /** Already formatted, e.g. "12 mi"; shown when sorting by distance */
  distance?: string;
}

const TREND_CONFIG = {
  rising:  { Icon: TrendingUp,   color: colors.status.red },
  falling: { Icon: TrendingDown, color: colors.status.green },
  stable:  { Icon: null,         color: "" },
} as const;

function CrossingCard({
  crossing,
  isFavorite: fav,
  preferredLane,
  onFavToggle,
  distance,
}: CrossingCardProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const activeLanes = crossing.lanes.filter(
    (l) => l.waitMinutes !== null || l.isClosed
  );
  const openLanes = activeLanes.filter((l) => !l.isClosed && l.waitMinutes !== null);
  const closedLanes = activeLanes.filter((l) => l.isClosed);
  const shortLabel = (lane: { laneType: string; laneTypeLabel: string }) =>
    t(`lanes.short.${lane.laneType}`, { defaultValue: lane.laneTypeLabel });

  const preferred = activeLanes.find(
    (l) => l.laneType === preferredLane && !l.isClosed && l.waitMinutes !== null
  );
  const headlineLane =
    preferred ??
    activeLanes.reduce(
      (worst, lane) => {
        if (lane.isClosed) return worst;
        if (
          lane.waitMinutes !== null &&
          (worst === null || lane.waitMinutes > (worst.waitMinutes ?? 0))
        ) {
          return lane;
        }
        return worst;
      },
      null as (typeof crossing.lanes)[0] | null
    );

  const headlineStatus = headlineLane
    ? getWaitStatus(headlineLane.waitMinutes, headlineLane.isClosed)
    : "unknown";
  const headlineColor = STATUS_COLORS[headlineStatus];
  const trend =
    crossing.trend && crossing.trend !== "stable"
      ? TREND_CONFIG[crossing.trend]
      : null;

  const formatAgo = (dateStr: string | null) => {
    if (!dateStr) return "";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t("common.justNow");
    if (mins < 60) return t("common.minsAgo", { mins });
    const hrs = Math.floor(mins / 60);
    return t("common.hoursAgo", { hrs });
  };

  const handlePress = () => {
    hapticTap("light");
    router.navigate(`/crossing/${crossing.id}`);
  };

  const handleFav = () => {
    hapticTap(fav ? "light" : "medium");
    onFavToggle(crossing.id);
  };

  return (
    <Pressable
      onPress={handlePress}
      android_ripple={androidRipple()}
      style={({ pressed }) => [
        styles.card,
        nativeShadow(2),
        pressed && styles.cardPressed,
      ]}
    >
      {/* Top row: name + trend + wait + fav */}
      <View style={styles.topRow}>
        <View style={styles.nameContainer}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={2}>
              {crossing.name}
            </Text>
            {trend && trend.Icon && (
              <trend.Icon size={11} color={trend.color} strokeWidth={2.5} />
            )}
            {crossing.openNow === false && (
              <Text style={styles.closedBadge}>{t("common.closedNow")}</Text>
            )}
          </View>
          <Text style={styles.location} numberOfLines={1}>
            {crossing.cityMx},{" "}
            {MX_STATE_ABBR[crossing.stateMx] ?? crossing.stateMx} →{" "}
            {crossing.cityUs}, {crossing.stateUs}
            {distance ? <Text style={styles.distance}> · {distance}</Text> : null}
          </Text>
        </View>

        <View style={styles.rightInfo}>
          {/* Big wait number */}
          {headlineLane && (
            <View style={styles.waitCol}>
            <View style={styles.waitNumRow}>
              {headlineLane.isClosed ? (
                <Text style={[styles.waitNumClosed, { color: headlineColor }]}>
                  {t("common.closed")}
                </Text>
              ) : headlineLane.waitMinutes !== null ? (
                <>
                  <Text style={[styles.waitNum, { color: headlineColor }]}>
                    {headlineLane.waitMinutes}
                  </Text>
                  <Text style={styles.waitSuffix}>m</Text>
                </>
              ) : (
                <Text style={[styles.waitNum, { color: colors.text.veryMuted }]}>—</Text>
              )}
            </View>
            {/* Which lane the big number is */}
            <Text style={styles.waitCaption}>{t("common.headlineLane", { lane: shortLabel(headlineLane) })}</Text>
            </View>
          )}
          <Pressable
            onPress={handleFav}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={fav ? t("common.unsave") : t("common.save")}
            accessibilityState={{ selected: fav }}
            android_ripple={androidRipple("rgba(255,255,255,0.08)", true)}
            style={styles.favButton}
          >
            <Heart
              size={19}
              color={fav ? colors.status.red : colors.text.veryMuted}
              fill={fav ? colors.status.red : "transparent"}
              strokeWidth={fav ? 0 : 1.8}
            />
          </Pressable>
        </View>
      </View>

      {/* Lane row */}
      <View style={styles.laneSection}>
        <View style={styles.laneList}>
          {openLanes.length === 0 && <Text style={styles.laneLabel}>{t("common.noReports")}</Text>}
          {openLanes.map((lane) => {
            const status = getWaitStatus(lane.waitMinutes, false);
            return (
              <View key={lane.laneType} style={styles.laneItem}>
                <StatusDot status={status} />
                <Text style={styles.laneLabel}>{shortLabel(lane)}</Text>
                <Text style={[styles.laneWait, { color: STATUS_COLORS[status] }]}>{lane.waitMinutes}m</Text>
              </View>
            );
          })}
          {/* Closed lanes collapse into one chip instead of a row of "Closed" */}
          {closedLanes.length > 0 && (
            <Text style={styles.closedChip}>{t("common.lanesClosed", { count: closedLanes.length })}</Text>
          )}
        </View>
        <Text style={styles.ago}>{formatAgo(crossing.lastUpdated)}</Text>
      </View>
    </Pressable>
  );
}

export default memo(CrossingCard);

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    gap: 8,
  },
  cardPressed: {
    backgroundColor: colors.cardHover,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  nameContainer: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  name: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 15,
    color: colors.text.primary,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  location: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.muted,
  },
  distance: {
    fontFamily: "DMSans-Medium",
    color: colors.text.secondary,
  },
  closedBadge: {
    fontFamily: "DMSans-Bold",
    fontSize: 10.5,
    color: colors.text.muted,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 6,
    overflow: "hidden",
    paddingHorizontal: 6,
    paddingVertical: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    flexShrink: 0,
  },
  rightInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  waitCol: { alignItems: "flex-end" },
  waitCaption: { fontFamily: "DMSans-Regular", fontSize: 11, color: colors.text.muted, marginTop: 2 },
  closedChip: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.muted,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: "hidden",
  },
  waitNumRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  waitNum: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 22,
    fontVariant: ["tabular-nums"],
    lineHeight: 26,
  },
  waitSuffix: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 12,
    color: colors.text.veryMuted,
    marginLeft: 1,
  },
  waitNumClosed: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 13,
  },
  favButton: {
    padding: 6,
    marginRight: -6,
  },
  laneSection: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.borderFaint,
    paddingTop: 8,
    gap: 8,
  },
  laneList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    flex: 1,
  },
  laneItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  laneLabel: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.text.muted,
  },
  laneWait: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  ago: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.text.veryMuted,
    flexShrink: 0,
  },
});
