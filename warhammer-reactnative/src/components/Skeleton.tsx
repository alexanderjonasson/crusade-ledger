import React, { useEffect, useRef } from "react";
import { Animated, Platform, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

type Props = {
  width?: DimensionValue;
  height: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

// A softly pulsing placeholder shown in the shape of content that is still
// loading, so the page keeps its layout instead of showing only a spinner.
export default function Skeleton({ width = "100%", height, radius = 12, style }: Props) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 800, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: "#1d1e23", opacity },
        style,
      ]}
    />
  );
}
