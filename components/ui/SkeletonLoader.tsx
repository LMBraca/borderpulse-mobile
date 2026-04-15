import { useEffect, useRef } from "react";
import { Animated, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

interface SkeletonLoaderProps {
  width?: number;
  height: number;
  borderRadius?: number;
}

export default function SkeletonLoader({
  width,
  height,
  borderRadius = 12,
}: SkeletonLoaderProps) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          opacity,
          width: width ?? ("100%" as `${number}%`),
          height,
          borderRadius,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.navy[800],
  },
});
