import React from "react";
import { StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from "react-native";
import MaterialCommunityIcons from "./Icon";
import ArmyLine from "./ArmyLine";
import { COLORS, RULES } from "../theme/colors";

type Props = TextInputProps & {
  onOpenArmy: () => void;
  // A button at the end of the search field
  children?: React.ReactNode;
};

// The head of a list: search the units, and the army so far, on one ruled line
export default function SearchStrip({ onOpenArmy, children, ...input }: Props) {
  const isWide = useWindowDimensions().width > 700;

  return (
    <View style={[styles.strip, !isWide && styles.stripNarrow]}>
      <View style={[styles.search, isWide && { flex: 3 }]}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.faint} />
        <TextInput
          placeholderTextColor={COLORS.faint}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.input}
          {...input}
        />
        {children}
      </View>
      <ArmyLine onPress={onOpenArmy} style={isWide ? styles.armyWide : styles.armyNarrow} />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "stretch",
    borderTopWidth: 2,
    borderBottomWidth: 1,
    borderColor: RULES.gold,
  },
  stripNarrow: {
    flexDirection: "column",
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingRight: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 17,
    paddingVertical: 8,
  },
  armyWide: {
    flex: 2,
    paddingLeft: 16,
    borderLeftWidth: 1,
    borderLeftColor: RULES.goldFaint,
  },
  armyNarrow: {
    borderTopWidth: 1,
    borderTopColor: RULES.goldFaint,
  },
});
