import React from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import BackButton from "./BackButton";
import FactionEmblem from "./FactionEmblem";
import { COLORS } from "../theme/colors";
import { DISPLAY_FONT } from "../theme/fonts";

type Props = {
  title: string;
  subtitle: string;
  // Shows the faction's emblem beside the title
  faction?: string;
  onBack: () => void;
};

// The top of a page: the way back, and what the page is
export default function PageTitle({ title, subtitle, faction, onBack }: Props) {
  const isWide = useWindowDimensions().width > 700;

  return (
    <View style={styles.box}>
      <BackButton onPress={onBack} />
      <View style={styles.row}>
        {faction && <FactionEmblem faction={faction} size={64} />}
        <View style={styles.text}>
          <Text style={[styles.title, !isWide && styles.titleNarrow]}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 26,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  text: {
    flex: 1,
  },
  title: {
    color: COLORS.heading,
    fontFamily: DISPLAY_FONT,
    fontSize: 44,
    lineHeight: 52,
  },
  titleNarrow: {
    fontSize: 32,
    lineHeight: 40,
  },
  subtitle: {
    color: "#b9b2a3",
    fontSize: 16,
    lineHeight: 23,
    marginTop: 2,
  },
});
