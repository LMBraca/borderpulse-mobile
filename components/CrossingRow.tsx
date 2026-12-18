import { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { type CrossingSummary, getWaitStatus, STATUS_COLORS } from "@/lib/shared";
import { colors } from "@/theme/colors";
import { androidRipple, hapticTap } from "@/theme/platform";

/** Lanes shown as columns in the compact list (the most widely reported ones). */
export const COMPACT_LANES = ["standard_vehicle", "sentri", "pedestrian"] as const;

interface Props {
  crossing: CrossingSummary;
  distance?: string;
}

/** One line per crossing: name, then Std / SENTRI / Ped waits in fixed columns. */
function CrossingRow({ crossing, distance }: Props) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={() => {
        hapticTap("light");
        router.navigate(`/crossing/${crossing.id}`);
      }}
      android_ripple={androidRipple()}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      testID={`row-${crossing.id}`}
    >
      <View style={styles.nameCol}>
        <Text style={styles.name} numberOfLines={1}>
          {crossing.name}
        </Text>
        {(distance || crossing.openNow === false) && (
          <Text style={styles.sub} numberOfLines={1}>
            {[distance, crossing.openNow === false ? t("common.closedNow") : null].filter(Boolean).join(" · ")}
          </Text>
        )}
      </View>
      {COMPACT_LANES.map((code) => {
        const l = crossing.lanes.find((x) => x.laneType === code);
        if (!l || (l.waitMinutes === null && !l.isClosed)) {
          return (
            <Text key={code} style={[styles.valueCol, styles.empty]}>
              —
            </Text>
          );
        }
        const status = getWaitStatus(l.waitMinutes, l.isClosed);
        return (
          <View key={code} style={styles.valueColRow}>
            <View style={[styles.dot, { backgroundColor: STATUS_COLORS[status] }]} />
            <Text style={l.isClosed ? styles.closed : styles.value}>
              {l.isClosed ? t("common.closed") : `${l.waitMinutes}m`}
            </Text>
          </View>
        );
      })}
    </Pressable>
  );
}

/** Column labels shown above the compact list. */
export function CrossingRowHeader() {
  const { t } = useTranslation();
  return (
    <View style={[styles.row, styles.header]}>
      <Text style={[styles.nameCol, styles.headerText]}>{t("home.allCrossings")}</Text>
      {COMPACT_LANES.map((code) => (
        <Text key={code} style={[styles.valueCol, styles.headerText]}>
          {t(`lanes.short.${code}`)}
        </Text>
      ))}
    </View>
  );
}

export default memo(CrossingRow);

const COL = 62;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderFaint,
    backgroundColor: colors.card,
    gap: 4,
  },
  rowPressed: { backgroundColor: colors.cardHover },
  header: { paddingVertical: 7, backgroundColor: "transparent" },
  headerText: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    textAlign: "right",
  },
  nameCol: { flex: 1, minWidth: 0, textAlign: "left" },
  name: { fontFamily: "SpaceGrotesk-SemiBold", fontSize: 13, color: colors.text.primary },
  sub: { fontFamily: "DMSans-Regular", fontSize: 10, color: colors.text.secondary, marginTop: 1 },
  valueCol: { width: COL, textAlign: "right" },
  valueColRow: { width: COL, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  value: { fontFamily: "SpaceGrotesk-Bold", fontSize: 12, color: colors.slate[300], fontVariant: ["tabular-nums"] },
  closed: { fontFamily: "DMSans-Regular", fontSize: 11, color: colors.text.muted },
  empty: { fontFamily: "DMSans-Regular", fontSize: 12, color: colors.text.veryMuted },
});
