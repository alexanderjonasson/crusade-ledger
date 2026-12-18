import React from "react";
import { StyleSheet, View } from "react-native";
import { COLORS } from "../theme/colors";
import { GOLD } from "../theme/factions";

// A plain dark page with a thin band of colour along the top, like the
// coloured edge of a printed roster: gold, or the faction being shown.
export default function ScreenBackground({ accent = GOLD }: { accent?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.background }]} />
      <View style={[styles.band, { backgroundColor: accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
});
