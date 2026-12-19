import { StyleSheet } from "react-native";

export const fonts = {
  display: "SpaceGrotesk",
  displayBold: "SpaceGrotesk-Bold",
  displaySemiBold: "SpaceGrotesk-SemiBold",
  displayMedium: "SpaceGrotesk-Medium",
  body: "DMSans-Regular",
  bodyMedium: "DMSans-Medium",
  bodySemiBold: "DMSans-SemiBold",
  bodyBold: "DMSans-Bold",
} as const;

export const typography = StyleSheet.create({
  h1: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 18,
    lineHeight: 22,
    color: "#F1F5F9",
    letterSpacing: -0.4,
  },
  h2: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 15,
    lineHeight: 20,
    color: "#F1F5F9",
    letterSpacing: -0.3,
  },
  h3: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 14,
    lineHeight: 18,
    color: "#F1F5F9",
  },
  body: {
    fontFamily: "DMSans-Regular",
    fontSize: 14,
    lineHeight: 20,
    color: "#94A3B8",
  },
  bodySmall: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    lineHeight: 16,
    color: "#8A9AB2",
  },
  caption: {
    fontFamily: "DMSans-Medium",
    fontSize: 12,
    lineHeight: 14,
    color: "#8A9AB2",
  },
  tabLabel: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 11,
  },
  sectionHeader: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: "#7B8BA3",
  },
  waitTimeLarge: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 76,
    lineHeight: 76,
  },
  waitTimeSmall: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 22,
    fontVariant: ["tabular-nums"],
  },
});
