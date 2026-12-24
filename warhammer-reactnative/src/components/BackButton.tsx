import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { GOLD } from "../theme/factions";

type BackButtonProps = {
  onPress: () => void;
};

export default function BackButton({ onPress }: BackButtonProps) {
  return (
    <Pressable style={styles.backButton} onPress={onPress} accessibilityRole="button" accessibilityLabel="Back">
      <Text style={styles.backText}>
        ← <Text style={styles.underlined}>Back</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backButton: {
    minHeight: 44,
    paddingRight: 14,
    justifyContent: "center",
  },
  backText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: "700",
  },
  underlined: {
    textDecorationLine: "underline",
  },
});
