import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "./Icon";
import DrawnLine from "./DrawnLine";
import { GOLD, type Allegiance } from "../theme/factions";
import { COLORS, RULES } from "../theme/colors";
import { HEADING_FONT } from "../theme/fonts";

type Props = {
  title: string;
  icon?: Allegiance["icon"];
  // When the line starts drawing itself, in ms
  delay?: number;
  // What stands at the end of the line: a count, or buttons
  children?: React.ReactNode;
};

export default function SectionHeader({ title, icon, delay = 200, children }: Props) {
  return (
    <View style={styles.header}>
      {icon && <MaterialCommunityIcons name={icon} size={22} color={GOLD} />}
      <Text style={styles.title}>{title}</Text>
      <DrawnLine style={styles.line} delay={delay} />
      {typeof children === "string" ? <Text style={styles.count}>{children}</Text> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    flexShrink: 1,
    color: COLORS.heading,
    fontFamily: HEADING_FONT,
    fontSize: 24,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: RULES.goldFaint,
    marginHorizontal: 6,
  },
  count: {
    color: COLORS.faint,
    fontSize: 13,
  },
});
