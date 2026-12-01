import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { GOLD } from "../theme/factions";

type Props = {
  label: string;
  selected?: boolean;
  color?: string;
  onPress?: () => void;
};

// A small pill used for filters, point limits and keywords.
// Without onPress it renders as a plain, non-interactive tag.
export default function Chip({ label, selected = false, color = GOLD, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityState={onPress ? { selected } : undefined}
      style={[
        styles.chip,
        { borderColor: selected ? color : "rgba(255,255,255,0.12)" },
        selected && { backgroundColor: color },
      ]}>
      <Text style={[styles.label, { color: selected ? "#0f1012" : "#c1bbaf" }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: "#1a1b1f",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
});
