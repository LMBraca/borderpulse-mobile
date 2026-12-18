import { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react-native";
import { useLaneComparison } from "@/hooks/useApi";
import { formatShare, liveSaving, type LaneWaitTime } from "@/lib/shared";
import { colors } from "@/theme/colors";

interface Props {
  crossingId: number;
  lanes: LaneWaitTime[];
}

/** Do SENTRI / Ready Lane / Ped Ready actually beat the regular lane here? Hidden when there's no data. */
function LaneComparisonCard({ crossingId, lanes }: Props) {
  const { t } = useTranslation();
  const { data } = useLaneComparison(crossingId);

  if (!data || data.pairs.length === 0) return null;

  return (
    <View style={styles.card} testID="lane-comparison">
      <Text style={styles.title}>{t("laneCompare.title")}</Text>
      {data.pairs.map((p, i) => {
        const fast = t(`lanes.full.${p.fastLane}`);
        const base = t(`lanes.full.${p.baseLane}`);
        const now = liveSaving(lanes, p);
        const saved = Math.round(p.medianSavedMinutes);
        const last = i === data.pairs.length - 1;
        return (
          <View key={p.fastLane} style={[styles.pair, !last && styles.pairDivider]}>
            <Text style={styles.pairTitle}>{t("laneCompare.pair", { fast, base })}</Text>
            <Text style={styles.line}>
              {saved > 0 ? t("laneCompare.saves", { mins: saved }) : t("laneCompare.noSaving")}
            </Text>
            <Text style={styles.line}>
              {p.slowerShare > 0
                ? t("laneCompare.slower", { base, pct: formatShare(p.slowerShare) })
                : t("laneCompare.neverSlower", { base, days: data.days })}
            </Text>
            {now !== null && (
              <View style={styles.nowRow}>
                {now < 0 && <AlertTriangle size={12} color={colors.status.yellow} />}
                <Text style={[styles.now, now < 0 && styles.nowFlip]}>
                  {now > 0
                    ? t("laneCompare.nowFaster", { mins: now })
                    : now < 0
                      ? t("laneCompare.nowSlower", { mins: -now, base })
                      : t("laneCompare.nowSame")}
                </Text>
              </View>
            )}
          </View>
        );
      })}
      <Text style={styles.footnote}>{t("laneCompare.footnote", { days: data.days })}</Text>
    </View>
  );
}

export default memo(LaneComparisonCard);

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
    marginBottom: 10,
  },
  pair: { paddingBottom: 12, marginBottom: 12 },
  pairDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderFaint },
  pairTitle: {
    fontFamily: "DMSans-Bold",
    fontSize: 13,
    color: colors.text.primary,
    marginBottom: 3,
  },
  line: { fontFamily: "DMSans-Regular", fontSize: 12, color: colors.text.secondary },
  nowRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  now: { fontFamily: "DMSans-Regular", fontSize: 12, color: "#64748B" },
  nowFlip: { fontFamily: "DMSans-Bold", color: colors.status.yellow },
  footnote: { fontFamily: "DMSans-Regular", fontSize: 10, color: colors.text.veryMuted, marginTop: -4 },
});
