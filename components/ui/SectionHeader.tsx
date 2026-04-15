import { View, Text, StyleSheet } from "react-native";
import { typography } from "@/theme/typography";

interface SectionHeaderProps {
  title: string;
}

export default function SectionHeader({ title }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={typography.sectionHeader}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 8,
  },
});
