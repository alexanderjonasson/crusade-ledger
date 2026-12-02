import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, withAlpha } from "../theme/colors";

type Props = {
  color: string;
  strength?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

// The card look used across the app: a dark surface with a faint tint of
// the faction's colour fading out from the top-left corner.
export default function TintedCard({ color, strength = 0.13, style, children }: Props) {
  return (
    <View style={[styles.card, style]}>
      <LinearGradient
        colors={[withAlpha(color, strength), withAlpha(color, 0)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 0.9 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
