import React, { useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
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
  // The card's place on the page, so the cards rise one after the other
  index?: number;
  onPress: () => void;
};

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
          styles.card,
          { width, borderColor: hovered ? info.color : "rgba(255,255,255,0.06)" },
          pressed && styles.pressed,
        ]}>
        <LinearGradient
          colors={[withAlpha(info.color, hovered ? 0.22 : 0.13), "rgba(23,24,28,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 0.9 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.row}>
          <FactionEmblem faction={name} />

          <View style={styles.text}>
            {/* Two lines: names like "Adeptus Custodes" don't fit one line in three columns */}
            <Text style={styles.name} numberOfLines={2}>
              {name}
            </Text>
            <Text style={styles.tagline} numberOfLines={3}>
              {info.tagline}
            </Text>
            <Text style={styles.count}>{unitCount} units</Text>
          </View>

          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color={hovered ? info.color : "#5f5b53"}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 120,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: "#17181c",
    padding: 18,
    overflow: "hidden",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.9,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  text: {
    flex: 1,
  },
  name: {
    color: "#f3f0e8",
    fontSize: 18,
    fontFamily: HEADING_FONT,
    marginBottom: 4,
  },
  tagline: {
    color: "#a8a295",
    fontSize: 13,
    lineHeight: 18,
  },
  count: {
    color: "#8f897c",
    fontSize: 13,
    marginTop: 8,
  },
});
