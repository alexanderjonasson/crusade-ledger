import React from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import TintedCard from "./TintedCard";
import { useArmy } from "../context/ArmyContext";
import { isOverLimit } from "../logic/army";
import { GOLD } from "../theme/factions";
import { COLORS } from "../theme/colors";
import { useStamp } from "../motion/motion";

// The "current army" bar shown at the top of the units screen
export default function ArmySummary({ onOpenArmy }: { onOpenArmy: () => void }) {
  const { armyUnits, totalPoints, pointLimit } = useArmy();
  const overLimit = isOverLimit(totalPoints, pointLimit);
  const stamp = useStamp(totalPoints);

  return (
    <TintedCard color={GOLD} strength={0.1} style={styles.summary}>
      <View style={styles.left}>
        <Animated.View style={stamp}>
          <MaterialCommunityIcons name="sword" size={22} color={GOLD} />
        </Animated.View>
        <View>
          <Text style={styles.label}>Current army</Text>
          <Text style={styles.value}>
            {armyUnits.length} {armyUnits.length === 1 ? "unit" : "units"},{" "}
            <Text style={overLimit && styles.overLimit}>
              {totalPoints}
              {pointLimit !== null && ` / ${pointLimit}`} pts
            </Text>
          </Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}
        onPress={onOpenArmy}
        accessibilityRole="button">
        <Text style={styles.buttonText}>Go to Army Builder</Text>
      </Pressable>
    </TintedCard>
  );
}

const styles = StyleSheet.create({
  summary: {
    width: "100%",
    padding: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  label: {
    color: COLORS.faint,
    fontSize: 12,
    marginBottom: 2,
  },
  value: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },
  overLimit: {
    color: COLORS.danger,
  },
  button: {
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  buttonText: {
    color: "#0f1012",
    fontWeight: "800",
  },
});
