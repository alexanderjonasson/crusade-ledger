import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../theme/colors";

// A row's points, right-aligned so they line up with the rows above and below
export default function Points({ value, note = "pts" }: { value: number; note?: string }) {
  return (
    <View style={styles.box}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.note}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "flex-end",
    minWidth: 46,
  },
  value: {
    color: COLORS.points,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: COLORS.faint,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
});
