import React from "react";
import { View, Text, StyleSheet, ScrollView, Image, Pressable } from "react-native";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import { useArmy } from "../context/ArmyContext";
import { getFactionColor } from "../theme/factions";
import type { ImageSourcePropType } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "UnitDetails">;

function getUnitImage(name: string): ImageSourcePropType | null {
  switch (name) {
    case "Necron Warriors":
      return require("../../assets/images/units/necron-warriors.webp");
    case "Overlord":
      return require("../../assets/images/units/necron-overlord.webp");
    case "Boyz":
      return require("../../assets/images/units/ork-boyz.webp");
    case "Warboss":
      return require("../../assets/images/units/ork-warboss.webp");
    case "Captain in Terminator Armour":
      return require("../../assets/images/units/space-captain-terminator.webp");
    case "Intercessor Squad":
      return require("../../assets/images/units/space-intercessor.webp");
    case "Crisis Battlesuits":
      return require("../../assets/images/units/tau-crisis.webp");
    case "Fire Warriors":
      return require("../../assets/images/units/tau-fire-warriors.webp");
    case "Hive Tyrant":
      return require("../../assets/images/units/tyranids-hivetyrant.webp");
    case "Termagants":
      return require("../../assets/images/units/tyranids-termagants.webp");
    default:
      return null;
  }
}

function getFactionTheme(faction: string) {
  return { primary: getFactionColor(faction) };
}

export default function UnitDetailsScreen({ route, navigation }: Props) {
  const { id, name, faction, role, points, keywords } = route.params;
  const { armyUnits, addUnit } = useArmy();

  const image = getUnitImage(name);
  const theme = getFactionTheme(faction);
  const inArmy = armyUnits.filter((unit) => unit.id === id).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.contentBox}>
        <Text style={[styles.title, { color: theme.primary }]}>{name}</Text>

        <View style={styles.card}>
          <View style={styles.imageArea}>
            {image && <Image source={image} style={styles.image} />}
          </View>

          <View style={styles.info}>
            <Text style={styles.label}>Faction</Text>
            <Text style={styles.value}>{faction}</Text>

            <View style={styles.divider} />

            <Text style={styles.label}>Role</Text>
            <Text style={styles.value}>{role}</Text>

            <View style={styles.divider} />

            <Text style={styles.label}>Points</Text>
            <Text style={[styles.points, { color: theme.primary }]}>
              {points} pts
            </Text>

            {keywords.length > 0 && (
              <>
                <View style={styles.divider} />
                <Text style={styles.label}>Keywords</Text>
                <View style={styles.keywords}>
                  {keywords.map((keyword) => (
                    <Chip key={keyword} label={keyword} />
                  ))}
                </View>
              </>
            )}
          </View>
        </View>

        <View style={styles.actions}>
          <BackButton onPress={() => navigation.goBack()} />
          <Pressable
            style={[styles.addButton, { backgroundColor: theme.primary }]}
            onPress={() => addUnit({ id, name, faction, role, points })}>
            <Text style={styles.addButtonText}>
              Add to Army{inArmy > 0 ? ` (${inArmy} in army)` : ""}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b0d10",
  },
  content: {
    paddingTop: 8,
    paddingBottom: 40,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  contentBox: {
    width: "100%",
    maxWidth: 420,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 16,
    textAlign: "center",
  },
  card: {
    width: "100%",
    backgroundColor: "#2a2d31",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  imageArea: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  image: {
    width: 220,
    height: 220,
    resizeMode: "contain",
    backgroundColor: "transparent",
  },
  info: {
    padding: 20,
  },
  label: {
    color: "#9aa0a6",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  value: {
    color: "#e6e6e6",
    fontSize: 20,
    fontWeight: "600",
  },
  points: {
    fontSize: 22,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: "#3a3d42",
    marginVertical: 14,
  },
  keywords: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  actions: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  addButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: "center",
  },
  addButtonText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 14,
  },
});
