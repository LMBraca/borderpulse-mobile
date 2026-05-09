export const colors = {
  navy: {
    950: "#060E1A",
    900: "#0A1628",
    800: "#0C1B30",  // card surface
    700: "#0F2245",  // card hover / surface2
    600: "#122855",  // card active
  },
  status: {
    // Muted oklch palette approximated as hex for React Native
    green:  "#62c594",  // oklch(72% 0.14 148)
    yellow: "#d4a847",  // oklch(78% 0.14 68)
    red:    "#c96450",  // oklch(65% 0.17 25)
    closed: "#4B5563",
  },
  text: {
    primary:   "#F1F5F9",
    secondary: "#94A3B8",
    muted:     "#475569",
    veryMuted: "#334155",
  },
  slate: {
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#475569",
    600: "#334155",
    700: "#1E293B",
  },
  white: "#FFFFFF",
  card:       "#0C1B30",
  cardHover:  "#0F2245",
  cardActive: "#122855",
  border:     "rgba(255, 255, 255, 0.07)",
  borderFaint:"rgba(255, 255, 255, 0.04)",
  blue: {
    400: "#60A5FA",
    500: "#3B82F6",
  },
  emerald: {
    400: "#62c594",
  },
  amber: {
    400: "#d4a847",
  },
  red: {
    400: "#c96450",
  },
} as const;
