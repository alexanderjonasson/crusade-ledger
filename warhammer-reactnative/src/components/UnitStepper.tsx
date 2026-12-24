import React from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "./Icon";
import { GOLD } from "../theme/factions";
import { COLORS, withAlpha } from "../theme/colors";
import { useStamp } from "../motion/motion";

type Props = {
  name: string;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
};

// "Add" for a unit that is not in the army, and minus, count and plus once it is
export default function UnitStepper({ name, count, onAdd, onRemove }: Props) {
  const stamp = useStamp(count);
  const empty = count === 0;

  return (
    <View style={[styles.stepper, empty && styles.empty]}>
      {!empty && (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name} from army`}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <MaterialCommunityIcons name="minus" size={20} color={GOLD} />
        </Pressable>
      )}
      {!empty && (
        <Animated.Text style={[styles.count, stamp]} accessibilityLabel={`${count} in army`}>
          {count}
        </Animated.Text>
      )}
      {/* The same button in both looks, so it keeps the keyboard focus after the first unit */}
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={`Add ${name} to army`}
        style={({ pressed }) => [styles.button, empty && styles.add, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="plus" size={20} color={GOLD} />
        {empty && <Text style={styles.addText}>Add</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // One width for both looks, so the points beside it stay in a column
  stepper: {
    width: 124,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 6,
  },
  empty: {
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.4),
  },
  button: {
    width: 44,
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 6,
  },
  add: {
    flex: 1,
  },
  addText: {
    color: GOLD,
    fontWeight: "700",
    fontSize: 15,
  },
  pressed: {
    opacity: 0.6,
  },
  count: {
    color: COLORS.text,
    fontWeight: "700",
    fontSize: 16,
    fontVariant: ["tabular-nums"],
  },
});
