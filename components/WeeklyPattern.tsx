import { memo, useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { useHistory } from "@/hooks/useApi";
import {
  type Cell,
  WAIT_BIN_COLORS,
  WAIT_BIN_LABELS,
  binIndex,
  buildGrid,
  coverage,
  formatHourLabel,
  lightestHours,
  localDow,
} from "@/lib/shared";
import SkeletonLoader from "@/components/ui/SkeletonLoader";
import { colors } from "@/theme/colors";
import { hapticTap } from "@/theme/platform";

interface Props {
  crossingId: number;
  lane: string;
  laneLabel: string;
  timezone: string;
}

const EMPTY_CELL = "rgba(255,255,255,0.03)";
const RING = "#F1F5F9";

/** Weekday × hour heatmap of typical waits, with each day's lightest daytime hour ringed. Tap a cell to read it. */
function WeeklyPattern({ crossingId, lane, laneLabel, timezone }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { data: history, isLoading, isError } = useHistory(crossingId, lane);
  const [picked, setPicked] = useState<Cell | null>(null);

  const grid = useMemo(() => (history ? buildGrid(history.data) : null), [history]);
  const best = useMemo(() => (grid ? lightestHours(grid) : []), [grid]);
  const today = localDow(history?.timezone ?? timezone);
  const weeks = Math.round((history?.days ?? 56) / 7);

  if (isError) return null;

  const dayName = (dow: number) => t(`weekly.days.${dow}`);
  const describe = (c: Cell) =>
    c.median === null
      ? t("weekly.cellNoData", { day: dayName(c.dow), hour: formatHourLabel(c.hour, locale) })
      : t("weekly.cell", { day: dayName(c.dow), hour: formatHourLabel(c.hour, locale), mins: c.median });
  const axisLabel = (h: number) =>
    locale.startsWith("es") ? String(h) : formatHourLabel(h, locale).replace(" ", "").toLowerCase().replace("m", "");

  return (
    <View style={styles.card} testID="weekly-pattern">
      <Text style={styles.title}>{t("weekly.title")}</Text>
      <Text style={styles.subtitle}>{t("weekly.subtitle", { lane: laneLabel, weeks })}</Text>

      {isLoading && <SkeletonLoader height={150} borderRadius={8} />}

      {grid && coverage(grid) < 0.5 && (
        <Text style={styles.notEnough} testID="weekly-not-enough">
          {t("weekly.notEnough")}
        </Text>
      )}

      {grid && coverage(grid) >= 0.5 && (
        <>
          <Text style={styles.readout} testID="weekly-readout">
            {picked ? describe(picked) : t("weekly.tapHint")}
          </Text>

          <View accessible accessibilityLabel={t("weekly.gridLabel")} style={styles.grid}>
            {grid.map((row, r) => (
              <View key={row[0].dow} style={styles.row}>
                <Text style={[styles.dayLabel, row[0].dow === today && styles.dayLabelToday]}>
                  {dayName(row[0].dow)}
                </Text>
                {row.map((c) => {
                  const isBest = best[r] !== null && best[r]!.hour === c.hour;
                  const isPicked = picked?.dow === c.dow && picked?.hour === c.hour;
                  return (
                    <Pressable
                      key={c.hour}
                      testID={`cell-${c.dow}-${c.hour}`}
                      onPress={() => {
                        hapticTap("selection");
                        setPicked(isPicked ? null : c);
                      }}
                      hitSlop={2}
                      style={[
                        styles.cell,
                        { backgroundColor: c.median === null ? EMPTY_CELL : WAIT_BIN_COLORS[binIndex(c.median)] },
                        isBest && styles.cellBest,
                        isPicked && styles.cellPicked,
                      ]}
                    />
                  );
                })}
              </View>
            ))}
            <View style={styles.row}>
              <View style={styles.dayLabelSpacer} />
              {Array.from({ length: 24 }, (_, h) => (
                <Text key={h} style={styles.axisLabel} numberOfLines={1}>
                  {h % 6 === 0 ? axisLabel(h) : ""}
                </Text>
              ))}
            </View>
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            <Text style={styles.legendText}>{t("weekly.shorter")}</Text>
            {WAIT_BIN_COLORS.map((c) => (
              <View key={c} style={[styles.swatch, { backgroundColor: c }]} />
            ))}
            <Text style={styles.legendText}>
              {t("weekly.longer")} ({WAIT_BIN_LABELS[0]} … {WAIT_BIN_LABELS[WAIT_BIN_LABELS.length - 1]} {t("weekly.minutes")})
            </Text>
          </View>

          {/* Lightest hour per day: the text version of the rings */}
          <View style={styles.lightestHeader}>
            <View style={styles.ringSwatch} />
            <Text style={styles.title}>{t("weekly.lightest")}</Text>
          </View>
          <View style={styles.lightestRow} testID="lightest-hours">
            {grid.map((row, r) => {
              const b = best[r];
              const isToday = row[0].dow === today;
              return (
                <View key={row[0].dow} style={[styles.lightestCell, isToday && styles.lightestToday]}>
                  <Text style={[styles.lightestDay, isToday && styles.dayLabelToday]}>
                    {isToday ? t("weekly.today") : dayName(row[0].dow)}
                  </Text>
                  <Text style={styles.lightestHour}>{b ? formatHourLabel(b.hour, locale) : "—"}</Text>
                  <Text style={styles.lightestMins}>{b ? `~${b.median} ${t("weekly.minutes")}` : " "}</Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

export default memo(WeeklyPattern);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    paddingHorizontal: 16,
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 10,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  subtitle: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 4,
    marginBottom: 10,
  },
  notEnough: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    paddingVertical: 20,
  },
  readout: {
    fontFamily: "DMSans-Medium",
    fontSize: 11,
    color: colors.text.secondary,
    marginBottom: 6,
  },
  grid: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  dayLabel: {
    width: 28,
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.text.muted,
  },
  dayLabelToday: { color: colors.text.primary, fontFamily: "DMSans-Bold" },
  dayLabelSpacer: { width: 28 },
  cell: { flex: 1, height: 16, borderRadius: 3 },
  cellBest: { borderWidth: 2, borderColor: RING },
  cellPicked: { borderWidth: 2, borderColor: RING, borderStyle: "dashed" },
  axisLabel: {
    flex: 1,
    fontFamily: "DMSans-Regular",
    fontSize: 9,
    color: colors.text.veryMuted,
    overflow: "visible",
  },
  legend: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, marginTop: 10 },
  legendText: { fontFamily: "DMSans-Regular", fontSize: 10, color: "#64748B" },
  swatch: { width: 14, height: 10, borderRadius: 2 },
  lightestHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14, marginBottom: 8 },
  ringSwatch: { width: 10, height: 10, borderRadius: 2, borderWidth: 2, borderColor: RING },
  lightestRow: { flexDirection: "row", gap: 4 },
  lightestCell: { flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 8 },
  lightestToday: { backgroundColor: "rgba(255,255,255,0.06)" },
  lightestDay: { fontFamily: "DMSans-Regular", fontSize: 10, color: colors.text.muted },
  lightestHour: { fontFamily: "SpaceGrotesk-SemiBold", fontSize: 11, color: colors.slate[300], marginTop: 2 },
  lightestMins: { fontFamily: "DMSans-Regular", fontSize: 10, color: "#64748B" },
});
