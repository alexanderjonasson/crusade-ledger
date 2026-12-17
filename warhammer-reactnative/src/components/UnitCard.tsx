import React, { useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import TintedCard from "./TintedCard";
import { getFactionColor } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import type { Unit } from "../types";
import { useEntrance, usePressScale, useStamp } from "../motion/motion";

type Props = {
  unit: Unit;
  inArmy: number;
  showFaction: boolean;
  // The card's place in the list, so the cards rise one after the other
  index?: number;
  onOpen: () => void;
  onAdd: () => void;
  onRemove: () => void;
};

export default function UnitCard({ unit, inArmy, showFaction, index = 0, onOpen, onAdd, onRemove }: Props) {
  const color = getFactionColor(unit.faction);
  const [hovered, setHovered] = useState(false);
  const entrance = useEntrance(index);
  const addPress = usePressScale(0.94);
  const stamp = useStamp(inArmy);

  return (
    <Animated.View style={entrance}>
      <TintedCard
        color={color}
        strength={hovered ? 0.2 : 0.12}
        style={[styles.card, hovered && { borderColor: withAlpha(color, 0.6) }]}>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`${unit.name}, ${unit.role}, ${unit.points} points`}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          style={({ pressed }) => [styles.info, pressed && styles.pressed]}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={2}>
              {unit.name}
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={hovered ? color : "#5f5b53"}
            />
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.roleBadge, { borderColor: withAlpha(color, 0.45) }]}>
              <Text style={[styles.roleText, { color }]}>{unit.role}</Text>
            </View>
            {showFaction && <Text style={styles.faction}>{unit.faction}</Text>}
          </View>

          <Text style={[styles.points, { color }]}>
            {unit.points}
            <Text style={styles.pointsUnit}> pts</Text>
          </Text>
        </Pressable>

        <View style={styles.actions}>
          <Animated.View style={addPress.style}>
            <Pressable
              style={({ pressed }) => [styles.addButton, { backgroundColor: color }, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Add ${unit.name} to army`}
              onPressIn={addPress.onPressIn}
              onPressOut={addPress.onPressOut}
              onPress={onAdd}>
              <Text style={styles.addText}>Add to Army</Text>
            </Pressable>
          </Animated.View>
          <Pressable
            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${unit.name} from army`}
            onPress={onRemove}>
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
          {inArmy > 0 && (
            <Animated.Text style={[styles.inArmy, { color }, stamp]} accessibilityLabel={`${inArmy} in army`}>
              ×{inArmy} in army
            </Animated.Text>
          )}
        </View>
      </TintedCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    minHeight: 170,
    justifyContent: "space-between",
  },
  info: {
    gap: 10,
  },
  pressed: {
    opacity: 0.85,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flex: 1,
    color: COLORS.text,
    fontFamily: HEADING_FONT,
    fontSize: 17,
    lineHeight: 23,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  roleBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "800",
  },
  faction: {
    color: COLORS.muted,
    fontSize: 13,
  },
  points: {
    fontSize: 26,
    fontWeight: "800",
  },
  pointsUnit: {
    fontSize: 14,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  addButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  addText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 14,
  },
  removeButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  removeText: {
    color: "#d7dde5",
    fontWeight: "700",
    fontSize: 14,
  },
  inArmy: {
    marginLeft: "auto",
    fontSize: 13,
    fontWeight: "800",
  },
});
