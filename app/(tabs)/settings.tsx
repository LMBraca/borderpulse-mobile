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
} from "lucide-react-native";
import { BORDER_TIMEZONES, LANE_CODES } from "@/lib/shared";
import { usePreferences } from "@/hooks/usePreferences";
import { useLocale } from "@/hooks/useLocale";
import { colors } from "@/theme/colors";
import type { LaneCode } from "@/lib/shared";

const FEEDBACK_URL = "https://border-pulse.vercel.app/api/feedback";

type FeedbackType = "bug" | "feature" | "other";

export default function SettingsScreen() {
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
      contentContainerStyle={{ paddingBottom: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{t("settings.title")}</Text>
      </View>

      <View style={styles.content}>
        {/* Language */}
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
                onPress={() => setLocale(lang)}
                style={[
                  styles.optionButton,
                  locale === lang && styles.optionButtonActive,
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
          <View style={styles.optionCol}>
            {BORDER_TIMEZONES.map((tz) => (
              <Pressable
                key={tz.value}
                onPress={() => setTimezone(tz.value)}
                style={[
                  styles.optionButton,
                  styles.optionButtonFull,
                  timezone === tz.value && styles.optionButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    timezone === tz.value && styles.optionTextActive,
                  ]}
                >
                  {tz.label}
                </Text>
              </Pressable>
            ))}
          </View>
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
          <View style={styles.optionCol}>
            {LANE_CODES.map((code) => (
              <Pressable
                key={code}
                onPress={() => setPreferredLane(code as LaneCode)}
                style={[
                  styles.optionButton,
                  styles.optionButtonFull,
                  preferredLane === code && styles.optionButtonActive,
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
        </View>

        {/* Temperature unit */}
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
                onPress={() => setTemperatureUnit(unit)}
                style={[
                  styles.optionButton,
                  temperatureUnit === unit && styles.optionButtonActive,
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
                onPress={() => setFbType(type)}
                style={[
                  styles.optionButton,
                  fbType === type && styles.optionButtonActive,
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
              onPress={handleFeedbackSubmit}
              disabled={
                fbStatus === "sending" ||
                fbStatus === "success" ||
                !fbMessage.trim()
              }
              style={[
                styles.submitBtn,
                (fbStatus === "sending" ||
                  fbStatus === "success" ||
                  !fbMessage.trim()) &&
                  styles.submitBtnDisabled,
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
          <View style={styles.linksRow}>
            <Pressable
              onPress={() =>
                Linking.openURL("https://github.com/LMBraca/BorderPulse")
              }
              style={styles.linkBtn}
            >
              <Github size={14} color={colors.slate[500]} />
              <Text style={styles.linkText}>GitHub</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                Linking.openURL("https://buymeacoffee.com/lmbraca")
              }
              style={styles.linkBtn}
            >
              <Coffee size={14} color={colors.slate[500]} />
              <Text style={styles.linkText}>Buy me a coffee</Text>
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
    paddingTop: 16,
    paddingBottom: 16,
  },
  title: {
    fontFamily: "Outfit-Bold",
    fontSize: 18,
    color: colors.white,
  },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 14,
    color: colors.white,
  },
  cardDesc: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[600],
    marginTop: 2,
  },
  optionRow: {
    flexDirection: "row",
    gap: 6,
  },
  optionCol: {
    gap: 4,
  },
  optionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  optionButtonFull: {
    width: "100%",
  },
  optionButtonActive: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  optionText: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    color: colors.slate[500],
  },
  optionTextActive: {
    color: colors.white,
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
    marginBottom: 12,
  },
  feedbackInput: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.white,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    textAlignVertical: "top",
  },
  feedbackFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  successText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.emerald[400],
  },
  errorText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.red[400],
  },
  submitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(59, 130, 246, 0.2)",
  },
  submitBtnDisabled: {
    opacity: 0.4,
  },
  submitBtnText: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    color: colors.blue[400],
  },
  aboutText: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    color: colors.slate[500],
    lineHeight: 20,
  },
  linksRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linkText: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    color: colors.slate[500],
  },
});
