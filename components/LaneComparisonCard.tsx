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
            <View style={styles.headRow}>
              <Text style={styles.pairTitle}>{t("laneCompare.pair", { fast, base })}</Text>
              {/* The live difference is the most useful number, so it gets the badge */}
              {now !== null && (
                <View style={[styles.badge, now > 0 ? styles.badgeFaster : now < 0 ? styles.badgeSlower : styles.badgeSame]}>
                  {now < 0 && <AlertTriangle size={12} color={colors.status.yellow} />}
                  <Text style={[styles.badgeText, { color: now > 0 ? colors.status.green : now < 0 ? colors.status.yellow : colors.slate[300] }]}>
                    {now > 0
                      ? t("laneCompare.nowFaster", { mins: now })
                      : now < 0
                        ? t("laneCompare.nowSlower", { mins: -now, base })
                        : t("laneCompare.nowSame")}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.line}>
              {saved > 0 ? t("laneCompare.saves", { mins: saved }) : t("laneCompare.noSaving")}
              {" · "}
              {p.slowerShare > 0
                ? t("laneCompare.slower", { base, pct: formatShare(p.slowerShare) })
                : t("laneCompare.neverSlower", { base, days: data.days })}
            </Text>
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
    fontSize: 11,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  pair: { paddingBottom: 12, marginBottom: 12 },
  pairDivider: { borderBottomWidth: 1, borderBottomColor: colors.borderFaint },
  headRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 4 },
  pairTitle: {
    flex: 1,
    fontFamily: "DMSans-Bold",
    fontSize: 14,
    color: colors.text.primary,
  },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 1 },
  badgeFaster: { backgroundColor: "rgba(98,197,148,0.12)" },
  badgeSlower: { backgroundColor: "rgba(212,168,71,0.12)" },
  badgeSame: { backgroundColor: "rgba(255,255,255,0.06)" },
  badgeText: { fontFamily: "DMSans-SemiBold", fontSize: 13 },
  line: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.secondary },
  footnote: { fontFamily: "DMSans-Regular", fontSize: 11, color: colors.text.veryMuted, marginTop: -4 },
});
