import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, withAlpha } from "../theme/colors";
import { GOLD } from "../theme/factions";

// A soft glow behind a screen's content, in gold or a faction's colour,
// so the page is never just a flat black background.
export default function ScreenBackground({ accent = GOLD }: { accent?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.background }]} />
      <LinearGradient
        colors={[withAlpha(accent, 0.16), withAlpha(accent, 0.04), withAlpha(accent, 0)]}
        locations={[0, 0.35, 0.7]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[withAlpha(accent, 0), withAlpha(accent, 0.06)]}
        start={{ x: 0.3, y: 0.4 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
