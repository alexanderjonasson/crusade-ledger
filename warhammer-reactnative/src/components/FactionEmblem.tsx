import React from "react";
import { View, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { getFactionInfo } from "../theme/factions";
import { withAlpha } from "../theme/colors";

// A faction's icon in a glowing ring, used on cards and page headers
export default function FactionEmblem({ faction, size = 56 }: { faction: string; size?: number }) {
  const info = getFactionInfo(faction);
  return (
    <View
      style={[
        styles.emblem,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: info.color,
          shadowColor: info.color,
          backgroundColor: withAlpha(info.color, 0.08),
        },
      ]}>
      <MaterialCommunityIcons name={info.icon} size={size * 0.5} color={info.color} />
    </View>
  );
}

const styles = StyleSheet.create({
  emblem: {
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
});
