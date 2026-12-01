import React from "react";
import { View, Text, StyleSheet, ScrollView, Image, Pressable, Linking } from "react-native";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import { useArmy } from "../context/ArmyContext";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { getFactionInfo } from "../theme/factions";
import { getUnitImage } from "../images";
import { getStoreUrl } from "../store";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "UnitDetails">;

export default function UnitDetailsScreen({ route, navigation }: Props) {
  const { id, name, faction, role, points, keywords, image: imageKey, storeUrl } =
    route.params;
  const { armyUnits, addUnit } = useArmy();

  const image = getUnitImage(imageKey);
  const factionInfo = getFactionInfo(faction);
  const theme = { primary: factionInfo.color };
  const inArmy = armyUnits.filter((unit) => unit.id === id).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.contentBox}>
        <Text style={[styles.title, { color: theme.primary }]}>{name}</Text>

        <View style={styles.card}>
          <View style={styles.imageArea}>
            {image ? (
              <Image source={image} style={styles.image} />
            ) : (
              // Units without a picture show their faction's icon instead
              <View style={[styles.placeholder, { borderColor: theme.primary }]}>
                <MaterialCommunityIcons name={factionInfo.icon} size={72} color={theme.primary} />
              </View>
            )}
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

            <View style={styles.divider} />
            <Pressable
              style={({ pressed }) => [styles.storeLink, pressed && { opacity: 0.7 }]}
              onPress={() => Linking.openURL(getStoreUrl({ name, storeUrl }))}
              accessibilityRole="link"
              accessibilityHint="Opens the Warhammer store in your browser">
              <MaterialCommunityIcons name="storefront-outline" size={20} color={theme.primary} />
              <Text style={[styles.storeText, { color: theme.primary }]}>
                {storeUrl ? "View in Warhammer Store" : "Find in Warhammer Store"}
              </Text>
              <MaterialCommunityIcons name="open-in-new" size={16} color="#9aa0a6" />
            </Pressable>
            <Text style={styles.storeHint}>Pictures, prices and the full kit on the official store</Text>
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
  storeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  storeText: {
    fontSize: 16,
    fontWeight: "700",
  },
  storeHint: {
    color: "#9aa0a6",
    fontSize: 12,
    marginTop: 4,
  },
  placeholder: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1a1b1f",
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
