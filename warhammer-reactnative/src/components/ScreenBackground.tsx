import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, withAlpha } from "../theme/colors";
import { GOLD } from "../theme/factions";
import Embers from "./Embers";

// A soft glow behind a screen's content, in gold or a faction's colour,
// so the page is never just a flat black background. The sides darken
// towards the edge of the screen, and sparks in the same colour rise behind it.
export default function ScreenBackground({ accent = GOLD, embers = true }: { accent?: string; embers?: boolean }) {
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
      <LinearGradient
        colors={["rgba(0,0,0,0.55)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
        locations={[0, 0.25, 0.75, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      {embers && <Embers color={accent} />}
    </View>
  );
}
