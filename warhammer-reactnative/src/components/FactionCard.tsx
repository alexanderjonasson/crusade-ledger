import React, { useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import MaterialCommunityIcons from "./Icon";
import { getFactionInfo } from "../theme/factions";
import { withAlpha } from "../theme/colors";
import FactionEmblem from "./FactionEmblem";
import DrawnLine from "./DrawnLine";
import { useEntrance, usePressScale } from "../motion/motion";

type Props = {
  name: string;
  unitCount: number;
  width: number;
  // The entry's number in the roster, printed in the left margin
  number: number;
  // The row's place on the page, so the rows appear one after the other
  index?: number;
  onPress: () => void;
};

// One faction as an entry in the roster: its number, emblem, name and
// tagline, and the unit count in a right-hand column. The rule under it is
// drawn in as the entry appears. Hovering marks the rule in the faction's colour.
export default function FactionCard({ name, unitCount, width, number, index = 0, onPress }: Props) {
  const info = getFactionInfo(name);
  const [hovered, setHovered] = useState(false);
  const entrance = useEntrance(index);
  const press = usePressScale();

  return (
    <Animated.View style={[entrance, press.style]}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${unitCount} units`}
        style={({ pressed }) => [
          styles.row,
          { width, backgroundColor: hovered ? withAlpha(info.color, 0.06) : "transparent" },
          pressed && styles.pressed,
        ]}>
        <Text style={styles.number}>{String(number).padStart(2, "0")}</Text>
        <FactionEmblem faction={name} />

        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
          <Text style={styles.tagline} numberOfLines={3}>
            {info.tagline}
          </Text>
        </View>

        <View style={styles.count}>
          <Text style={[styles.countNumber, hovered && { color: info.color }]}>{unitCount}</Text>
          <Text style={styles.countLabel}>units</Text>
        </View>

        <MaterialCommunityIcons name="chevron-right" size={20} color={hovered ? info.color : "#8f897c"} />
        <DrawnLine
          style={[styles.rule, { backgroundColor: hovered ? info.color : "rgba(255,255,255,0.1)" }]}
          delay={200 + Math.min(index, 12) * 55}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 92,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  rule: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
  },
  number: {
    color: "#8f897c", // the page's muted text, 5.6:1 on the background
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    minWidth: 20,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    flex: 1,
  },
  name: {
    color: "#f3f0e8",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 3,
  },
  tagline: {
    color: "#a8a295",
    fontSize: 13,
    lineHeight: 18,
  },
  count: {
    alignItems: "flex-end",
    minWidth: 44,
  },
  countNumber: {
    color: "#e6dcc0",
    fontSize: 20,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  countLabel: {
    color: "#8f897c",
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
