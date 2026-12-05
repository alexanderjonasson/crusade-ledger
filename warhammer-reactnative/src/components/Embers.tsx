import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useReducedMotion } from "../motion/motion";
import { GOLD } from "../theme/factions";

const useNativeDriver = Platform.OS !== "web";

// Fixed values instead of Math.random, so every render and every test
// draws the same embers. The multipliers only spread them out.
const EMBERS = Array.from({ length: 32 }, (_, i) => ({
  left: ((i * 37) % 100) / 100,
  size: 2 + (i % 3),
  duration: 9000 + ((i * 1300) % 7000),
  delay: (i * 830) % 9000,
  drift: (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4),
}));

// Sparks rising slowly from the bottom of the screen, like from a brazier
// in a dark hall. Nothing is drawn for people who ask for less motion.
export default function Embers({ color = GOLD }: { color?: string }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  if (reduced) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {EMBERS.map((ember, i) => (
        <Ember key={i} {...ember} width={width} height={height} color={color} />
      ))}
    </View>
  );
}

type EmberProps = (typeof EMBERS)[number] & { width: number; height: number; color: string };

function Ember({ left, size, duration, delay, drift, width, height, color }: EmberProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, { toValue: 1, duration, easing: Easing.linear, useNativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, duration, progress]);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: left * width,
        top: height,
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: color,
        shadowColor: color,
        shadowRadius: 6,
        shadowOpacity: 0.9,
        shadowOffset: { width: 0, height: 0 },
        opacity: progress.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 0.7, 0.4, 0] }),
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.85] }) },
          { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, 0] }) },
        ],
      }}
    />
  );
}
