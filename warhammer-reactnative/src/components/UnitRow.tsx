import React, { useState } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";
import Points from "./Points";
import UnitStepper from "./UnitStepper";
import { getFactionColor } from "../theme/factions";
import { COLORS, RULES, withAlpha } from "../theme/colors";
import type { Unit } from "../types";
import { useEntrance } from "../motion/motion";

type Props = {
  unit: Unit;
  // The line under the name
  note: string;
  inArmy: number;
  // The row's place in its section, so the rows rise one after the other
  index?: number;
  onOpen: () => void;
  onAdd: () => void;
  onRemove: () => void;
};

// One unit as an entry in the ledger: its name, its points in a column, and
// how many are in the army. Hovering marks the rule in the faction's colour.
export default function UnitRow({ unit, note, inArmy, index = 0, onOpen, onAdd, onRemove }: Props) {
  const color = getFactionColor(unit.faction);
  const [hovered, setHovered] = useState(false);
  const entrance = useEntrance(index);

  return (
    <Animated.View
      style={[styles.row, hovered && { borderBottomColor: color, backgroundColor: withAlpha(color, 0.06) }, entrance]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${unit.name}, ${unit.role}, ${unit.points} points`}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={({ pressed }) => [styles.info, pressed && { opacity: 0.85 }]}>
        <Text style={styles.name}>{unit.name}</Text>
        {note !== "" && <Text style={styles.note}>{note}</Text>}
      </Pressable>
      <Points value={unit.points} />
      <UnitStepper name={unit.name} count={inArmy} onAdd={onAdd} onRemove={onRemove} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 76,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: RULES.faint,
  },
  info: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
  },
  name: {
    color: COLORS.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "700",
  },
  note: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 2,
  },
});
