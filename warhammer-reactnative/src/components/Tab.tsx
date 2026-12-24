import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { GOLD } from "../theme/factions";
import { COLORS } from "../theme/colors";

type Props = {
  label: string;
  selected: boolean;
  // When the label alone says too little, e.g. "500 pts" for "500"
  accessibilityLabel?: string;
  onPress: () => void;
};

// One choice in a row of filters or game sizes, underlined when chosen
export default function Tab({ label, selected, accessibilityLabel, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={[styles.tab, selected && { borderBottomColor: GOLD }]}>
      <Text style={[styles.label, selected && { color: COLORS.heading }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    minHeight: 44,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  label: {
    color: COLORS.muted,
    fontSize: 15,
    fontWeight: "600",
  },
});
