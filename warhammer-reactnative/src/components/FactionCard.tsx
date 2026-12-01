import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { getFactionInfo } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";

type Props = {
  name: string;
  unitCount: number;
  width: number;
  onPress: () => void;
};

// "#rrggbb" + alpha, e.g. withAlpha("#ff0000", 0.2) -> "#ff000033"
function withAlpha(hex: string, alpha: number) {
  return hex + Math.round(alpha * 255).toString(16).padStart(2, "0");
}

export default function FactionCard({ name, unitCount, width, onPress }: Props) {
  const info = getFactionInfo(name);
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${unitCount} units`}
      style={({ pressed }) => [
        styles.card,
        { width, borderColor: hovered ? info.color : "rgba(255,255,255,0.06)" },
        hovered && { transform: [{ translateY: -3 }], shadowColor: info.color, shadowOpacity: 0.35 },
        pressed && styles.pressed,
      ]}>
      <LinearGradient
        colors={[withAlpha(info.color, hovered ? 0.22 : 0.13), "rgba(23,24,28,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.row}>
        <View
          style={[
            styles.emblem,
            { borderColor: info.color, shadowColor: info.color, backgroundColor: withAlpha(info.color, 0.08) },
          ]}>
          <MaterialCommunityIcons name={info.icon} size={28} color={info.color} />
        </View>

        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.tagline} numberOfLines={3}>
            {info.tagline}
          </Text>
        </View>

        <MaterialCommunityIcons
          name="chevron-right"
          size={22}
          color={hovered ? info.color : "#5f5b53"}
        />
      </View>

      <View style={styles.footer}>
        <View style={[styles.badge, { borderColor: withAlpha(info.color, 0.45) }]}>
          <Text style={[styles.badgeText, { color: info.color }]}>{unitCount} units</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 150,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "#17181c",
    padding: 18,
    overflow: "hidden",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  emblem: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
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
  footer: {
    flexDirection: "row",
    marginTop: 14,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});
