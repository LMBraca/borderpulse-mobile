import { StyleSheet } from "react-native";

export const fonts = {
  display: "Outfit",
  displayBold: "Outfit-Bold",
  displaySemiBold: "Outfit-SemiBold",
  displayMedium: "Outfit-Medium",
  body: "DMSans-Regular",
  bodyMedium: "DMSans-Medium",
  bodySemiBold: "DMSans-SemiBold",
  bodyBold: "DMSans-Bold",
} as const;

export const typography = StyleSheet.create({
  h1: {
    fontFamily: "Outfit-Bold",
    fontSize: 18,
    lineHeight: 22,
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 15,
    lineHeight: 20,
    color: "#FFFFFF",
  },
  h3: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 14,
    lineHeight: 18,
    color: "#FFFFFF",
  },
  body: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    lineHeight: 20,
    color: "#94A3B8",
  },
  bodySmall: {
    fontFamily: "DMSans-Regular",
    fontSize: 12,
    lineHeight: 16,
    color: "#64748B",
  },
  caption: {
    fontFamily: "DMSans-Medium",
    fontSize: 11,
    lineHeight: 14,
    color: "#475569",
  },
  tabLabel: {
    fontFamily: "Outfit-Medium",
    fontSize: 10,
  },
  sectionHeader: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#64748B",
  },
  waitTimeLarge: {
    fontFamily: "Outfit-Bold",
    fontSize: 56,
    lineHeight: 60,
  },
  waitTimeSmall: {
    fontFamily: "Outfit-SemiBold",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
});
