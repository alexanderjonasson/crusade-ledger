import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform } from "react-native";

// The native driver runs animations off the JS thread on phones. The web
// has no native side, so it animates in JS there.
const useNativeDriver = Platform.OS !== "web";

// Items further down a list start together, so a long list never makes
// someone wait for the card they scrolled to
const MAX_STAGGERED = 12;
const STAGGER_MS = 55;

// True when the person has asked their system for less motion. Starts out
// true, so nothing moves before the setting has been read.
export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

// Fades a card up out of the dark, a little after the one before it
export function useEntrance(index = 0) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) {
        progress.setValue(1);
        return;
      }
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: 520,
        delay: Math.min(index, MAX_STAGGERED) * STAGGER_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      });
      animation.start();
    });
    return () => animation?.stop();
  }, [index, progress]);

  return {
    opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
  };
}

// A card that gives under the finger and springs back
export function usePressScale(pressedScale = 0.97) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();

  const springTo = (toValue: number) => {
    if (reduced) return;
    Animated.spring(scale, { toValue, speed: 40, bounciness: 6, useNativeDriver }).start();
  };

  return {
    style: { transform: [{ scale }] },
    onPressIn: () => springTo(pressedScale),
    onPressOut: () => springTo(1),
  };
}

// A short stamp, like a seal pressed into wax, each time value changes
// (not on the first render)
export function useStamp(value: unknown) {
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.setValue(1.35);
    Animated.spring(scale, { toValue: 1, speed: 18, bounciness: 12, useNativeDriver }).start();
  }, [value, reduced, scale]);

  return { transform: [{ scale }] };
}

// A line that draws itself out from the left
export function useDrawLine(delay = 0) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) {
        progress.setValue(1);
        return;
      }
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: 900,
        delay,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver,
      });
      animation.start();
    });
    return () => animation?.stop();
  }, [delay, progress]);

  return { transform: [{ scaleX: progress }], transformOrigin: "left" as const };
}
