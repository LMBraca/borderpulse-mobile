import { memo } from "react";
import { ScrollView, Pressable, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { colors } from "@/theme/colors";
import { hapticTap } from "@/theme/platform";

interface Props {
  areas: string[];
  selected: string | null;
  onSelect: (area: string | null) => void;
}

/** Horizontally scrolling filter chips: "All areas" plus one chip per metro area. */
function AreaChips({ areas, selected, onSelect }: Props) {
  const { t } = useTranslation();
  if (areas.length === 0) return null;

  const press = (area: string | null) => {
    hapticTap("selection");
    onSelect(area);
  };

  const chip = (key: string, label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      testID={`area-${key}`}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroller}
      keyboardShouldPersistTaps="handled"
    >
      {chip("all", t("home.allAreas"), selected === null, () => press(null))}
      {areas.map((a) =>
        chip(a, t(`areas.${a}`, { defaultValue: a }), selected === a, () =>
          press(selected === a ? null : a)
        )
      )}
    </ScrollView>
  );
}

export default memo(AreaChips);

const styles = StyleSheet.create({
  scroller: {
    marginTop: 10,
    marginHorizontal: -16,
  },
  row: {
    gap: 6,
    paddingHorizontal: 16,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  chipActive: {
    borderColor: "rgba(255,255,255,0.18)",
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  chipText: {
    fontFamily: "DMSans-Medium",
    fontSize: 13,
    color: "#8A9AB2",
  },
  chipTextActive: {
    color: colors.text.primary,
  },
});
