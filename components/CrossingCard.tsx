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
import { CROSSING_VOLUMES, formatVolume } from "@/lib/shared";
import {
  Heart,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react-native";
import { colors } from "@/theme/colors";
import StatusDot from "@/components/ui/StatusDot";

interface CrossingCardProps {
  crossing: CrossingSummary;
  isFavorite: boolean;
  preferredLane: string;
  onFavToggle: (id: number) => void;
}

const TREND_CONFIG = {
  rising: { Icon: TrendingUp, color: colors.red[400] },
  falling: { Icon: TrendingDown, color: colors.emerald[400] },
  stable: { Icon: Minus, color: colors.slate[400] },
} as const;

function CrossingCard({
  crossing,
  isFavorite: fav,
  preferredLane,
  onFavToggle,
}: CrossingCardProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const activeLanes = crossing.lanes.filter(
    (l) => l.waitMinutes !== null || l.isClosed
  );
  const hasData = activeLanes.length > 0;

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
  const volume = CROSSING_VOLUMES[crossing.name];
  const trend = crossing.trend ? TREND_CONFIG[crossing.trend] : null;

  const formatAgo = (dateStr: string | null) => {
    if (!dateStr) return t("common.noData");
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t("common.justNow");
    if (mins < 60) return t("common.minsAgo", { mins });
    const hrs = Math.floor(mins / 60);
    return t("common.hoursAgo", { hrs });
  };

  return (
    <Pressable
      onPress={() => router.navigate(`/crossing/${crossing.id}`)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.nameContainer}>
          <Text style={styles.name} numberOfLines={1}>
            {crossing.name}
          </Text>
          <Text style={styles.location} numberOfLines={1}>
            {crossing.cityMx},{" "}
            {MX_STATE_ABBR[crossing.stateMx] ?? crossing.stateMx} →{" "}
            {crossing.cityUs}, {crossing.stateUs}
          </Text>
        </View>

        <View style={styles.rightInfo}>
          {trend && (
            <trend.Icon size={14} color={trend.color} strokeWidth={1.8} />
          )}
          {headlineLane && headlineLane.waitMinutes !== null && (
            <Text style={[styles.headlineWait, { color: headlineColor }]}>
              {headlineLane.waitMinutes} {t("common.min")}
            </Text>
          )}
          <Pressable
            onPress={() => onFavToggle(crossing.id)}
            hitSlop={8}
            style={styles.favButton}
          >
            <Heart
              size={14}
              color={fav ? colors.red[400] : colors.slate[600]}
              fill={fav ? colors.red[400] : "none"}
              strokeWidth={1.8}
            />
          </Pressable>
        </View>
      </View>

      {volume && (
        <Text style={styles.volume}>
          {formatVolume(volume.daily)}
          {t("common.perDay")}
        </Text>
      )}

      <View style={styles.laneSection}>
        {hasData ? (
          <View style={styles.laneRow}>
            <View style={styles.laneList}>
              {activeLanes.map((lane) => {
                const status = getWaitStatus(lane.waitMinutes, lane.isClosed);
                const laneColor = STATUS_COLORS[status];
                const label = t(`lanes.short.${lane.laneType}`, {
                  defaultValue: lane.laneTypeLabel,
                });
                return (
                  <View key={lane.laneType} style={styles.laneItem}>
                    <StatusDot status={status} />
                    <Text style={styles.laneLabel}>{label}</Text>
                    <Text style={[styles.laneWait, { color: laneColor }]}>
                      {lane.isClosed
                        ? t("common.closed")
                        : `${lane.waitMinutes}m`}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.ago}>{formatAgo(crossing.lastUpdated)}</Text>
              <ChevronRight
                size={12}
                color={colors.slate[700]}
                strokeWidth={1.5}
              />
            </View>
          </View>
        ) : (
          <Text style={styles.noData}>{t("common.noData")}</Text>
        )}
      </View>
    </Pressable>
  );
}

export default memo(CrossingCard);

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    padding: 14,
    marginBottom: 6,
  },
  cardPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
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
  name: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 15,
    color: colors.white,
  },
  location: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
    marginTop: 2,
  },
  rightInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headlineWait: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
  favButton: {
    padding: 4,
    borderRadius: 8,
  },
  volume: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[600],
    marginTop: 6,
  },
  laneSection: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    marginTop: 10,
    paddingTop: 10,
  },
  laneRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  laneList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    flex: 1,
  },
  laneItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  laneLabel: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[500],
  },
  laneWait: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  laneLanesOpen: {
    fontFamily: "DMSans-Regular",
    fontSize: 9,
    color: colors.slate[600],
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ago: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[600],
  },
  noData: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[600],
  },
});
