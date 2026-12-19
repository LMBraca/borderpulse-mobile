import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { BellRing } from "lucide-react-native";
import { deleteAlert } from "@/lib/shared";
import { useCrossings } from "@/hooks/useApi";
import { useMyAlerts } from "@/hooks/useAlerts";
import { hapticTap } from "@/theme/platform";
import { colors } from "@/theme/colors";

/** Settings: every alert set on this phone, with a way to remove each. */
export default function MyAlertsList() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: alerts, token } = useMyAlerts();
  const { data: crossings } = useCrossings();
  const names = new Map((crossings ?? []).map((c) => [c.id, c.name]));

  const remove = async (id: number) => {
    if (!token) return;
    hapticTap();
    await deleteAlert(id, token).catch(() => undefined);
    await queryClient.invalidateQueries({ queryKey: ["alerts"] });
  };

  return (
    <View style={styles.card} testID="my-alerts">
      <View style={styles.header}>
        <BellRing size={18} color={colors.slate[400]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t("alerts.settingsTitle")}</Text>
          <Text style={styles.desc}>{t("alerts.settingsDesc")}</Text>
        </View>
      </View>
      <View style={styles.body}>
        {!alerts || alerts.length === 0 ? (
          <Text style={styles.empty}>{t("alerts.none")}</Text>
        ) : (
          alerts.map((a) => (
            <View key={a.id} style={styles.row} testID={`my-alert-${a.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {names.get(a.crossingId) ?? `#${a.crossingId}`}
                </Text>
                <Text style={styles.rowDesc}>
                  {t("alerts.active", { lane: t(`lanes.full.${a.laneType}`), n: a.thresholdMinutes })}
                  {" · "}
                  {a.repeat ? t("alerts.activeRepeat") : t("alerts.activeOnce")}
                </Text>
              </View>
              <Pressable onPress={() => remove(a.id)} hitSlop={8} accessibilityRole="button">
                <Text style={styles.remove}>{t("alerts.remove")}</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, paddingBottom: 12 },
  title: { fontFamily: "SpaceGrotesk-SemiBold", fontSize: 14, color: colors.text.primary },
  desc: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.veryMuted, marginTop: 2 },
  body: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  empty: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.secondary },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowTitle: { fontFamily: "DMSans-SemiBold", fontSize: 13, color: colors.text.primary },
  rowDesc: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.secondary, marginTop: 1 },
  remove: { fontFamily: "DMSans-Bold", fontSize: 13, color: colors.blue[400] },
});
