import React, { useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { getFactionInfo } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { withAlpha } from "../theme/colors";
import FactionEmblem from "./FactionEmblem";
import { useEntrance, usePressScale } from "../motion/motion";

type Props = {
  name: string;
  unitCount: number;
  width: number;
  // The row's place on the page, so the rows appear one after the other
  index?: number;
  onPress: () => void;
};

// One faction as an entry in the ledger: emblem, name and tagline, and the
// unit count in a right-hand column, on a ruled line. Hovering marks the
// line in the faction's colour.
export default function FactionCard({ name, unitCount, width, index = 0, onPress }: Props) {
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
          {
            width,
            borderBottomColor: hovered ? info.color : "rgba(255,255,255,0.08)",
            backgroundColor: hovered ? withAlpha(info.color, 0.06) : "transparent",
          },
          pressed && styles.pressed,
        ]}>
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

        <MaterialCommunityIcons name="chevron-right" size={20} color={hovered ? info.color : "#5f5b53"} />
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
    borderBottomWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    flex: 1,
  },
  name: {
    color: "#f3f0e8",
    fontSize: 18,
    fontFamily: HEADING_FONT,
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
    fontFamily: HEADING_FONT,
    fontVariant: ["tabular-nums"],
  },
  countLabel: {
    color: "#8f897c",
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
});
