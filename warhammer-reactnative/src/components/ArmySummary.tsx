import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useArmy } from "../context/ArmyContext";
import { isOverLimit } from "../logic/army";
import { GOLD } from "../theme/factions";

// The "current army" bar shown at the top of the browsing screens
export default function ArmySummary({ onOpenArmy }: { onOpenArmy: () => void }) {
  const { armyUnits, totalPoints, pointLimit } = useArmy();
  const overLimit = isOverLimit(totalPoints, pointLimit);

  return (
    <View style={styles.summary}>
      <View>
        <Text style={styles.label}>Current Army And Points</Text>
        <Text style={styles.value}>
          {armyUnits.length} Units •{" "}
          <Text style={overLimit && styles.overLimit}>
            {totalPoints}
            {pointLimit !== null && ` / ${pointLimit}`} pts
          </Text>
        </Text>
      </View>

      <Pressable style={styles.button} onPress={onOpenArmy}>
        <Text style={styles.buttonText}>Go to Army Builder</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    width: "100%",
    backgroundColor: "#1a1b1f",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderLeftWidth: 4,
    borderLeftColor: GOLD,
  },
  label: {
    color: "#888",
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  overLimit: {
    color: "#ff5c5c",
  },
  button: {
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  buttonText: {
    color: "#000",
    fontWeight: "700",
  },
});
