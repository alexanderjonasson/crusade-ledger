import React from "react";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import MaterialCommunityIcons from "./Icon";
import { useArmy } from "../context/ArmyContext";
import { isOverLimit } from "../logic/army";
import { GOLD } from "../theme/factions";
import { COLORS } from "../theme/colors";

// The army so far on one line, which opens the army builder
export default function ArmyLine({ style, onPress }: { style?: StyleProp<ViewStyle>; onPress: () => void }) {
  const { armyUnits, totalPoints, pointLimit } = useArmy();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.line, style, pressed && styles.pressed]}>
      <Text style={styles.label}>Army</Text>
      <Text style={[styles.text, isOverLimit(totalPoints, pointLimit) && { color: COLORS.danger }]} numberOfLines={1}>
        {armyUnits.length > 0
          ? `Your army: ${armyUnits.length} ${armyUnits.length === 1 ? "unit" : "units"}, ${totalPoints}${
              pointLimit !== null ? ` / ${pointLimit}` : ""
            } pts`
          : "Open the army builder"}
      </Text>
      <MaterialCommunityIcons name="chevron-right" size={20} color={GOLD} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: COLORS.faint,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  text: {
    flex: 1,
    color: COLORS.heading,
    fontWeight: "700",
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
});
