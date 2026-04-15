import { Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { colors } from "@/theme/colors";

interface FreshnessIndicatorProps {
  lastUpdated: string | null;
}

export default function FreshnessIndicator({
  lastUpdated,
}: FreshnessIndicatorProps) {
  const { t } = useTranslation();
  const isStale =
    !lastUpdated || Date.now() - new Date(lastUpdated).getTime() > 600000;

  const getAgo = (): string => {
    if (!lastUpdated) return t("common.noData");
    const diff = Date.now() - new Date(lastUpdated).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t("common.justNow");
    if (mins < 60) return t("common.minsAgo", { mins });
    const hrs = Math.floor(mins / 60);
    return t("common.hoursAgo", { hrs });
  };

  const ago = getAgo();

  return (
    <Text style={[styles.text, isStale && styles.stale]}>
      {isStale ? `${t("common.stale")} · ${ago}` : ago}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
  },
  stale: {
    color: colors.amber[400],
  },
});
