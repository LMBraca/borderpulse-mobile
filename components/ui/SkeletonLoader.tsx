import { useEffect } from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { colors } from "@/theme/colors";

interface SkeletonLoaderProps {
  width?: number;
  height: number;
  borderRadius?: number;
}

/**
 * Reanimated-driven shimmer. We pulse a horizontal highlight band across the
 * surface — feels closer to the platform-native loading affordance than a flat
 * opacity blink. Stays on the UI thread so it doesn't stutter while data
 * fetches resolve.
 */
export default function SkeletonLoader({
  width,
  height,
  borderRadius = 12,
}: SkeletonLoaderProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, [progress]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [-200, 320]),
      },
    ],
    opacity: interpolate(progress.value, [0, 0.5, 1], [0, 0.18, 0]),
  }));

  const w: DimensionValue = width ?? "100%";

  return (
    <View
      style={[
        styles.skeleton,
        {
          width: w,
          height,
          borderRadius,
        },
      ]}
    >
      <Animated.View style={[styles.shimmer, shimmerStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.navy[800],
    overflow: "hidden",
  },
  shimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 160,
    backgroundColor: colors.text.primary,
  },
});
