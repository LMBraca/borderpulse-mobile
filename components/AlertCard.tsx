import { useEffect, useState } from "react";
import { View, Text, Pressable, Switch, StyleSheet, Linking } from "react-native";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing } from "lucide-react-native";
import {
  ALERT_THRESHOLDS,
  ApiError,
  createAlert,
  defaultThreshold,
  deleteAlert,
} from "@/lib/shared";
import { registerForPush } from "@/lib/push";
import { useMyAlerts } from "@/hooks/useAlerts";
import { androidRipple, hapticTap } from "@/theme/platform";
import { colors } from "@/theme/colors";

interface Props {
  crossingId: number;
  lane: string;
  laneLabel: string;
  currentWait: number | null;
}

type Status = "idle" | "saving" | "saved" | "denied" | "unsupported" | "error" | "limit";

/** "Notify me when this lane drops to N minutes or less." */
export default function AlertCard({ crossingId, lane, laneLabel, currentWait }: Props) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { data: alerts, token } = useMyAlerts();
  const existing = alerts?.find((a) => a.crossingId === crossingId && a.laneType === lane);

  const [threshold, setThreshold] = useState(() => existing?.thresholdMinutes ?? defaultThreshold(currentWait));
  const [repeat, setRepeat] = useState(existing?.repeat ?? false);
  const [status, setStatus] = useState<Status>("idle");

  // Switching lanes (or the saved alert loading) shows that lane's alert in the editor
  useEffect(() => {
    setThreshold(existing?.thresholdMinutes ?? defaultThreshold(currentWait));
    setRepeat(existing?.repeat ?? false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lane, existing?.id]);

  // A message about one lane shouldn't linger on another
  useEffect(() => setStatus("idle"), [lane]);

  const save = async () => {
    hapticTap();
    setStatus("saving");
    const reg = await registerForPush(t("alerts.channelName"));
    if (reg.status !== "granted") {
      setStatus(reg.status === "denied" ? "denied" : reg.status === "unsupported" ? "unsupported" : "error");
      return;
    }
    try {
      await createAlert({
        channel: "expo",
        token: reg.token,
        crossingId,
        laneType: lane,
        thresholdMinutes: threshold,
        repeat,
        locale: i18n.language === "es" ? "es" : "en",
      });
      queryClient.setQueryData(["pushToken"], reg.token);
      await queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setStatus("saved");
    } catch (e) {
      setStatus(e instanceof ApiError && e.status === 409 ? "limit" : "error");
    }
  };

  const remove = async () => {
    if (!existing || !token) return;
    hapticTap();
    try {
      await deleteAlert(existing.id, token);
      await queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  const alreadyUnder = currentWait != null && currentWait <= threshold;
  const changed = !existing || existing.thresholdMinutes !== threshold || existing.repeat !== repeat;

  return (
    <View style={styles.card} testID="alert-card">
      <View style={styles.titleRow}>
        {existing ? <BellRing size={13} color={colors.blue[400]} /> : <Bell size={13} color={colors.text.secondary} />}
        <Text style={styles.title}>{t("alerts.title")}</Text>
      </View>

      {existing && (
        <View style={styles.activeRow} testID="alert-active">
          <Text style={styles.activeText}>
            {t("alerts.active", { lane: laneLabel, n: existing.thresholdMinutes })}
            {" · "}
            {existing.repeat ? t("alerts.activeRepeat") : t("alerts.activeOnce")}
          </Text>
          <Pressable onPress={remove} hitSlop={8} testID="alert-remove" accessibilityRole="button">
            <Text style={styles.removeText}>{t("alerts.remove")}</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.prompt}>{t("alerts.prompt", { lane: laneLabel })}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {ALERT_THRESHOLDS.map((n) => {
          const active = n === threshold;
          return (
            <Pressable
              key={n}
              testID={`alert-threshold-${n}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticTap("selection");
                setThreshold(n);
                if (status !== "saving") setStatus("idle");
              }}
              android_ripple={androidRipple()}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{t("alerts.minutes", { n })}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.repeatRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.repeatLabel}>{t("alerts.repeat")}</Text>
          <Text style={styles.hint}>{repeat ? t("alerts.repeatOn") : t("alerts.repeatOff")}</Text>
        </View>
        <Switch
          testID="alert-repeat"
          value={repeat}
          onValueChange={(v) => {
            setRepeat(v);
            if (status !== "saving") setStatus("idle");
          }}
          trackColor={{ false: "#3A4A63", true: colors.blue[500] }}
          thumbColor={colors.white}
          accessibilityLabel={t("alerts.repeat")}
        />
      </View>

      {alreadyUnder && (
        <Text style={styles.hint} testID="alert-already-under">
          {t("alerts.alreadyUnder", { wait: currentWait })}
        </Text>
      )}

      <Pressable
        testID="alert-save"
        accessibilityRole="button"
        disabled={status === "saving" || !changed}
        onPress={save}
        android_ripple={androidRipple()}
        style={[styles.saveBtn, (status === "saving" || !changed) && styles.saveBtnDisabled]}
      >
        <Text style={styles.saveText}>
          {status === "saving" ? t("alerts.saving") : existing ? t("alerts.update") : t("alerts.set")}
        </Text>
      </Pressable>

      {status === "saved" && <Text style={styles.ok} testID="alert-status">{t("alerts.saved")}</Text>}
      {status === "denied" && (
        <View testID="alert-status">
          <Text style={styles.problem}>{t("alerts.denied")}</Text>
          <Pressable onPress={() => Linking.openSettings()} hitSlop={8}>
            <Text style={styles.link}>{t("alerts.openSettings")}</Text>
          </Pressable>
        </View>
      )}
      {status === "unsupported" && <Text style={styles.problem} testID="alert-status">{t("alerts.unsupported")}</Text>}
      {status === "error" && <Text style={styles.problem} testID="alert-status">{t("alerts.error")}</Text>}
      {status === "limit" && <Text style={styles.problem} testID="alert-status">{t("alerts.limit", { max: 10 })}</Text>}
    </View>
  );
}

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
    gap: 10,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 11,
    color: colors.text.veryMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "rgba(59,130,246,0.10)",
  },
  activeText: { flex: 1, fontFamily: "DMSans-Medium", fontSize: 13, color: colors.text.primary },
  removeText: { fontFamily: "DMSans-Bold", fontSize: 13, color: colors.blue[400] },
  prompt: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.secondary },
  chips: { flexDirection: "row", gap: 6 },
  chip: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 2,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.navy[900],
  },
  chipActive: { backgroundColor: colors.blue[500], borderColor: colors.blue[500] },
  chipText: { fontFamily: "DMSans-SemiBold", fontSize: 13, color: colors.text.secondary },
  chipTextActive: { color: colors.white },
  repeatRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  repeatLabel: { fontFamily: "DMSans-SemiBold", fontSize: 13, color: colors.text.primary },
  hint: { fontFamily: "DMSans-Regular", fontSize: 12, color: "#8A9AB2", marginTop: 1 },
  saveBtn: {
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: colors.text.primary, // primary buttons are light; blue is kept for selected states
    overflow: "hidden",
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveText: { fontFamily: "DMSans-Bold", fontSize: 14, color: colors.navy[900] },
  ok: { fontFamily: "DMSans-Medium", fontSize: 13, color: colors.status.green },
  problem: { fontFamily: "DMSans-Regular", fontSize: 13, color: colors.text.secondary },
  link: { fontFamily: "DMSans-Bold", fontSize: 13, color: colors.blue[400], marginTop: 4 },
});
