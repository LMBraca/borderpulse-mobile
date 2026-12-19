import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import {
  Info,
  Globe,
  Car,
  Languages,
  MessageCircle,
  CheckCircle,
  Github,
  Coffee,
  Thermometer,
  ChevronDown,
} from "lucide-react-native";
import Constants from "expo-constants";
import { BlurView } from "expo-blur";
import { BORDER_TIMEZONES, LANE_CODES } from "@/lib/shared";
import { usePreferences } from "@/hooks/usePreferences";
import { useLocale } from "@/hooks/useLocale";
import { colors } from "@/theme/colors";
import MyAlertsList from "@/components/MyAlertsList";
import { isIOS, hapticTap, androidRipple } from "@/theme/platform";
import type { LaneCode } from "@/lib/shared";

const FEEDBACK_URL = "https://cronoborder.com/api/feedback";

type FeedbackType = "bug" | "feature" | "other";

export default function SettingsScreen() {
  const [openPicker, setOpenPicker] = useState<"tz" | "lane" | null>(null);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const {
    preferredLane,
    timezone,
    temperatureUnit,
    setPreferredLane,
    setTimezone,
    setTemperatureUnit,
  } = usePreferences();
  const { locale, setLocale } = useLocale();

  const [fbType, setFbType] = useState<FeedbackType>("bug");
  const [fbMessage, setFbMessage] = useState("");
  const [fbHoneypot, setFbHoneypot] = useState("");
  const [fbLoadTime] = useState(() => Date.now());
  const [fbStatus, setFbStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");

  const handleFeedbackSubmit = async () => {
    if (!fbMessage.trim()) return;
    if (fbHoneypot) return; // bot detected
    setFbStatus("sending");
    try {
      const res = await fetch(FEEDBACK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: fbType,
          message: fbMessage.trim(),
          website: fbHoneypot,
          _t: fbLoadTime,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFbStatus("success");
      setFbMessage("");
      setTimeout(() => setFbStatus("idle"), 3000);
    } catch {
      setFbStatus("error");
    }
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: isIOS ? 100 : 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        {isIOS && (
          <BlurView tint="dark" intensity={60} style={StyleSheet.absoluteFill} />
        )}
        <Text style={styles.title}>{t("settings.title")}</Text>
      </View>

      <View style={styles.content}>
        {/* Language + Timezone + Crossing type */}
        <Text style={styles.groupLabel}>{t("settings.preferencesGroup")}</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Languages size={18} color={colors.slate[400]} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>{t("settings.language")}</Text>
              <Text style={styles.cardDesc}>{t("settings.languageDesc")}</Text>
            </View>
          </View>
          <View style={styles.optionRow}>
            {["en", "es"].map((lang) => (
              <Pressable
                key={lang}
                onPress={() => {
                  hapticTap("selection");
                  setLocale(lang);
                }}
                android_ripple={androidRipple()}
                style={({ pressed }) => [
                  styles.optionButton,
                  locale === lang && styles.optionButtonActive,
                  pressed && styles.optionButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    locale === lang && styles.optionTextActive,
                  ]}
                >
                  {lang === "en" ? "English" : "Español"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Timezone */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Globe size={18} color={colors.slate[400]} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>{t("settings.timezone")}</Text>
              <Text style={styles.cardDesc}>{t("settings.timezoneDesc")}</Text>
            </View>
          </View>
          {openPicker === "tz" ? (
          <View style={styles.optionCol}>
            {BORDER_TIMEZONES.map((tz) => (
              <Pressable
                key={tz.value}
                onPress={() => {
                  hapticTap("selection");
                  setTimezone(tz.value);
                  setOpenPicker(null);
                }}
                android_ripple={androidRipple()}
                style={({ pressed }) => [
                  styles.optionButton,
                  styles.optionButtonFull,
                  timezone === tz.value && styles.optionButtonActive,
                  pressed && styles.optionButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    timezone === tz.value && styles.optionTextActive,
                  ]}
                >
                  {t(`settings.tz.${tz.value.replace("/", "_")}`, { defaultValue: tz.label })}
                </Text>
              </Pressable>
            ))}
          </View>
          ) : (
            <Pressable
              onPress={() => {
                hapticTap("selection");
                setOpenPicker("tz");
              }}
              android_ripple={androidRipple()}
              accessibilityRole="button"
              style={({ pressed }) => [styles.pickerRow, pressed && styles.optionButtonPressed]}
            >
              <Text style={styles.pickerValue} numberOfLines={1}>{t(`settings.tz.${timezone.replace("/", "_")}`, { defaultValue: timezone })}</Text>
              <ChevronDown size={16} color={colors.text.secondary} />
            </Pressable>
          )}
        </View>

        {/* Crossing type */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Car size={18} color={colors.slate[400]} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>{t("settings.crossingType")}</Text>
              <Text style={styles.cardDesc}>
                {t("settings.crossingTypeDesc")}
              </Text>
            </View>
          </View>
          {openPicker === "lane" ? (
          <View style={styles.optionCol}>
            {LANE_CODES.map((code) => (
              <Pressable
                key={code}
                onPress={() => {
                  hapticTap("selection");
                  setPreferredLane(code as LaneCode);
                  setOpenPicker(null);
                }}
                android_ripple={androidRipple()}
                style={({ pressed }) => [
                  styles.optionButton,
                  styles.optionButtonFull,
                  preferredLane === code && styles.optionButtonActive,
                  pressed && styles.optionButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    preferredLane === code && styles.optionTextActive,
                  ]}
                >
                  {t(`lanes.full.${code}`)}
                </Text>
              </Pressable>
            ))}
          </View>
          ) : (
            <Pressable
              onPress={() => {
                hapticTap("selection");
                setOpenPicker("lane");
              }}
              android_ripple={androidRipple()}
              accessibilityRole="button"
              style={({ pressed }) => [styles.pickerRow, pressed && styles.optionButtonPressed]}
            >
              <Text style={styles.pickerValue} numberOfLines={1}>{t(`lanes.full.${preferredLane}`)}</Text>
              <ChevronDown size={16} color={colors.text.secondary} />
            </Pressable>
          )}
        </View>

        {/* Temperature unit */}
        <Text style={styles.groupLabel}>{t("settings.displayGroup")}</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Thermometer size={18} color={colors.slate[400]} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>
                {t("settings.temperatureUnit")}
              </Text>
              <Text style={styles.cardDesc}>
                {t("settings.temperatureUnitDesc")}
              </Text>
            </View>
          </View>
          <View style={styles.optionRow}>
            {(["fahrenheit", "celsius"] as const).map((unit) => (
              <Pressable
                key={unit}
                onPress={() => {
                  hapticTap("selection");
                  setTemperatureUnit(unit);
                }}
                android_ripple={androidRipple()}
                style={({ pressed }) => [
                  styles.optionButton,
                  temperatureUnit === unit && styles.optionButtonActive,
                  pressed && styles.optionButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    temperatureUnit === unit && styles.optionTextActive,
                  ]}
                >
                  {unit === "fahrenheit" ? "°F" : "°C"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Wait alerts */}
        <Text style={styles.groupLabel}>{t("alerts.settingsGroup")}</Text>
        <MyAlertsList />

        {/* Feedback */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MessageCircle size={18} color={colors.slate[400]} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>{t("feedback.title")}</Text>
              <Text style={styles.cardDesc}>{t("feedback.description")}</Text>
            </View>
          </View>

          <View style={styles.feedbackTypeRow}>
            {(["bug", "feature", "other"] as FeedbackType[]).map((type) => (
              <Pressable
                key={type}
                onPress={() => {
                  hapticTap("selection");
                  setFbType(type);
                }}
                android_ripple={androidRipple()}
                style={({ pressed }) => [
                  styles.optionButton,
                  fbType === type && styles.optionButtonActive,
                  pressed && styles.optionButtonPressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    fbType === type && styles.optionTextActive,
                  ]}
                >
                  {t(`feedback.${type}`)}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Honeypot field — hidden from real users */}
          <TextInput
            value={fbHoneypot}
            onChangeText={setFbHoneypot}
            style={styles.honeypot}
            accessibilityElementsHidden
            importantForAccessibility="no"
            tabIndex={-1}
            autoComplete="off"
          />

          <TextInput
            value={fbMessage}
            onChangeText={(text) => {
              setFbMessage(text);
              if (fbStatus === "error") setFbStatus("idle");
            }}
            placeholder={t("feedback.placeholder")}
            placeholderTextColor={colors.slate[600]}
            maxLength={1000}
            multiline
            numberOfLines={4}
            editable={fbStatus !== "sending" && fbStatus !== "success"}
            style={styles.feedbackInput}
          />

          <View style={styles.feedbackFooter}>
            <View>
              {fbStatus === "success" && (
                <View style={styles.successRow}>
                  <CheckCircle size={14} color={colors.emerald[400]} />
                  <Text style={styles.successText}>
                    {t("feedback.success")}
                  </Text>
                </View>
              )}
              {fbStatus === "error" && (
                <Text style={styles.errorText}>{t("feedback.error")}</Text>
              )}
            </View>
            <Pressable
              onPress={() => {
                hapticTap("medium");
                handleFeedbackSubmit();
              }}
              disabled={
                fbStatus === "sending" ||
                fbStatus === "success" ||
                !fbMessage.trim()
              }
              android_ripple={androidRipple()}
              style={({ pressed }) => [
                styles.submitBtn,
                (fbStatus === "sending" ||
                  fbStatus === "success" ||
                  !fbMessage.trim()) &&
                  styles.submitBtnDisabled,
                pressed && styles.submitBtnPressed,
              ]}
            >
              <Text style={styles.submitBtnText}>
                {fbStatus === "sending"
                  ? t("feedback.sending")
                  : t("feedback.submit")}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* About */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Info size={18} color={colors.slate[400]} />
            <Text style={styles.cardTitle}>{t("settings.about")}</Text>
          </View>
          <Text style={styles.aboutText}>{t("settings.aboutText1")}</Text>
          <Text style={[styles.aboutText, { marginTop: 8 }]}>
            {t("settings.aboutText2")}
          </Text>
          {Constants.expoConfig?.version ? (
            <Text style={[styles.aboutText, { marginTop: 8, color: colors.text.muted }]}>
              {t("settings.version", { version: Constants.expoConfig.version })}
            </Text>
          ) : null}
          <View style={styles.linksRow}>
            <Pressable
              onPress={() => {
                hapticTap("light");
                Linking.openURL("https://github.com/LMBraca/BorderPulse");
              }}
              android_ripple={androidRipple(undefined, true)}
              hitSlop={6}
              style={({ pressed }) => [styles.linkBtn, pressed && styles.linkBtnPressed]}
            >
              <Github size={14} color={colors.slate[500]} />
              <Text style={styles.linkText}>GitHub</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                hapticTap("light");
                Linking.openURL("https://buymeacoffee.com/lmbraca");
              }}
              android_ripple={androidRipple(undefined, true)}
              hitSlop={6}
              style={({ pressed }) => [styles.linkBtn, pressed && styles.linkBtnPressed]}
            >
              <Coffee size={14} color={colors.slate[500]} />
              <Text style={styles.linkText}>{t("nav.buyMeACoffee")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy[950],
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: isIOS ? "rgba(6,14,26,0.55)" : "rgba(6,14,26,0.98)",
    overflow: "hidden",
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 18,
    color: colors.text.primary,
    letterSpacing: -0.4,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 110,
    gap: 20,
  },
  groupLabel: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 11,
    color: colors.text.veryMuted,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 10,
    marginBottom: -10,
    paddingLeft: 2,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    // Same inset as the option pills in the other cards
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  pickerValue: { flex: 1, fontFamily: "DMSans-Medium", fontSize: 14, color: colors.text.primary },
  card: {
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    paddingBottom: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 14,
    color: colors.text.primary,
  },
  cardDesc: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.veryMuted,
    marginTop: 2,
  },
  cardBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  optionRow: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  optionCol: {
    gap: 4,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  optionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
    overflow: "hidden",
  },
  optionButtonFull: {
    width: "100%",
  },
  optionButtonActive: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderColor: "rgba(255,255,255,0.12)",
  },
  optionButtonPressed: {
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  optionText: {
    fontFamily: "DMSans-Medium",
    fontSize: 13,
    color: colors.text.muted,
  },
  optionTextActive: {
    color: colors.text.primary,
  },
  honeypot: {
    position: "absolute",
    width: 0,
    height: 0,
    opacity: 0,
    overflow: "hidden",
  },
  feedbackTypeRow: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  feedbackInput: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.primary,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    textAlignVertical: "top",
    marginHorizontal: 16,
  },
  feedbackFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  successText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.status.green,
  },
  errorText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.status.red,
  },
  submitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  submitBtnDisabled: {
    opacity: 0.4,
  },
  submitBtnPressed: {
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  submitBtnText: {
    fontFamily: "DMSans-Medium",
    fontSize: 13,
    color: colors.text.secondary,
  },
  aboutText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.text.muted,
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  linksRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 16,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderFaint,
    justifyContent: "center",
  },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  linkBtnPressed: {
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  linkText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.text.veryMuted,
  },
});
