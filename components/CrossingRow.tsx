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

/** "Laredo – World Trade Bridge" -> place "Laredo", title "World Trade Bridge"; names without a place stay whole. */
function splitName(name: string): { place: string | null; title: string } {
  const m = name.match(/^(.+?)\s[–-]\s(.+)$/);
  return m ? { place: m[1], title: m[2] } : { place: null, title: name };
}

/** One line per crossing: name, then Std / SENTRI / Ped waits in fixed columns. */
function CrossingRow({ crossing, distance }: Props) {
  const router = useRouter();
  const { t } = useTranslation();
  const { place, title } = splitName(crossing.name);
  // Commercial-only bridges have nothing in the three columns; show their truck wait on the second line instead
  const reportsInColumns = COMPACT_LANES.some((code) =>
    crossing.lanes.some((l) => l.laneType === code && (l.waitMinutes !== null || l.isClosed))
  );
  const comm = crossing.lanes.find((l) => l.laneType === "commercial" && !l.isClosed && l.waitMinutes !== null);
  const sub = [
    place,
    distance,
    crossing.openNow === false ? t("common.closedNow") : null,
    !reportsInColumns && comm ? `${t("lanes.short.commercial")} ${comm.waitMinutes}m` : null,
    !reportsInColumns && !comm ? t("common.noReportsShort") : null,
  ].filter(Boolean).join(" · ");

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
        <Text style={styles.name} numberOfLines={2}>
          {title}
        </Text>
        {sub !== "" && (
          <Text style={styles.sub} numberOfLines={1}>
            {sub}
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
export function CrossingRowHeader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.row, styles.header]}>
      <Text style={[styles.nameCol, styles.headerText, styles.headerName]} numberOfLines={1}>{label ?? t("home.allCrossings")}</Text>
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
    paddingVertical: 10,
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
    fontSize: 11,
    letterSpacing: 0.6,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    textAlign: "right",
  },
  nameCol: { flex: 1, minWidth: 0, textAlign: "left" },
  headerName: { textAlign: "left" },
  name: { fontFamily: "SpaceGrotesk-SemiBold", fontSize: 13, color: colors.text.primary },
  sub: { fontFamily: "DMSans-Regular", fontSize: 12, color: colors.text.muted, marginTop: 2 },
  valueCol: { width: COL, textAlign: "right" },
  valueColRow: { width: COL, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  value: { fontFamily: "SpaceGrotesk-Bold", fontSize: 13, color: colors.slate[300], fontVariant: ["tabular-nums"] },
  closed: { fontFamily: "DMSans-Regular", fontSize: 12, color: colors.text.muted },
  empty: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.veryMuted },
});
