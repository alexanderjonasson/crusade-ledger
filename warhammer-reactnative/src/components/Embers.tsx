import React, { useContext, useEffect, useRef, useState } from "react";
import { NavigationContext } from "@react-navigation/native";
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useReducedMotion } from "../motion/motion";
import { GOLD } from "../theme/factions";

const useNativeDriver = Platform.OS !== "web";

// Fixed values instead of Math.random, so every render and every test
// draws the same embers. The multipliers only spread them out.
const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  left: ((i * 37) % 100) / 100,
  size: 3 + (i % 4),
  duration: 9000 + ((i * 1300) % 7000),
  // Where in its rise each ember starts, so the screen is full from the start
  phase: (i * 0.37) % 1,
  drift: (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4),
}));

// Sparks rising slowly from the bottom of the screen, like from a brazier
// in a dark hall. Nothing is drawn for people who ask for less motion.
export default function Embers({ color = GOLD }: { color?: string }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const focused = useScreenFocused();
  // Screens further back in the stack stay mounted, so only the one on
  // show animates its embers
  if (reduced || !focused) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {EMBERS.map((ember, i) => (
        <Ember key={i} {...ember} width={width} height={height} color={color} />
      ))}
    </View>
  );
}

// Like useIsFocused, but also works outside a navigator (as in the tests)
function useScreenFocused() {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    const offFocus = navigation.addListener("focus", () => setFocused(true));
    const offBlur = navigation.addListener("blur", () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  return focused;
}

type EmberProps = (typeof EMBERS)[number] & { width: number; height: number; color: string };

function Ember({ left, size, duration, phase, drift, width, height, color }: EmberProps) {
  const progress = useRef(new Animated.Value(0)).current;

  // Finish the first rise from the ember's phase, then rise from the bottom
  // forever. No pause between rises, so the sparks never stop.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration, easing: Easing.linear, useNativeDriver }),
    );
    progress.setValue(phase);
    const first = Animated.timing(progress, {
      toValue: 1,
      duration: duration * (1 - phase),
      easing: Easing.linear,
      useNativeDriver,
    });
    first.start(({ finished }) => {
      if (!finished) return;
      progress.setValue(0);
      loop.start();
    });
    return () => {
      first.stop();
      loop.stop();
    };
  }, [phase, duration, progress]);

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
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        opacity: progress.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 0.7, 0.45, 0] }),
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -height] }) },
          { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, 0] }) },
        ],
      }}
    />
  );
}
