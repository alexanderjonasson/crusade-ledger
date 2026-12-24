import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "../components/Icon";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import FactionEmblem from "../components/FactionEmblem";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import TintedCard from "../components/TintedCard";
import { API_URL } from "../config";
import { useArmy } from "../context/ArmyContext";
import { isEpicHero } from "../logic/armyRules";
import { getFactionInfo } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import { getStoreUrl } from "../store";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, Unit } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "UnitDetails">;

export default function UnitDetailsScreen({ route, navigation }: Props) {
  const { id } = route.params;
  // The id check: an address like ?unit=x puts text here
  const unit = route.params.unit?._id ? route.params.unit : null;
  const { armyUnits, addUnit } = useArmy();
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await axios.get<Unit>(`${API_URL}/api/units/${encodeURIComponent(id)}`, { timeout: 60000 });
      navigation.setParams({ unit: res.data });
    } catch (err) {
      const gone = axios.isAxiosError(err) && (err.response?.status === 404 || err.response?.status === 400);
      setError(gone ? "This unit is not in the list any more." : "Could not load the unit. Is the API running?");
    }
  }, [id, navigation]);

  useEffect(() => {
    if (!unit) load();
  }, [unit, load]);

  if (!unit) {
    return (
      <View style={styles.container}>
        <ScreenBackground />
        <View style={styles.content}>
          <View style={styles.contentBox}>
            <View style={styles.topRow}>
              <BackButton onPress={() => navigation.goBack()} />
            </View>
            {error ? (
              <TintedCard color={COLORS.danger} style={styles.card}>
                <Text style={styles.value}>{error}</Text>
                <Pressable onPress={load} accessibilityRole="button">
                  <Text style={styles.retry}>Try again</Text>
                </Pressable>
              </TintedCard>
            ) : (
              <View accessible accessibilityLabel="Loading unit..." accessibilityRole="progressbar">
                <Skeleton height={420} radius={16} />
              </View>
            )}
          </View>
        </View>
      </View>
    );
  }

  const { name, faction, role, points, storeUrl } = unit;
  const keywords = unit.keywords ?? [];
  const { color } = getFactionInfo(faction);
  const inArmy = armyUnits.filter((unit) => unit.id === id).length;

  return (
    <View style={styles.container}>
      <ScreenBackground accent={color} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.contentBox}>
          <View style={styles.topRow}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>

          <TintedCard color={color} strength={0.2} style={styles.card}>
            <View style={styles.hero}>
              <FactionEmblem faction={faction} size={96} />
              <Text style={[styles.title, { color }]}>{name}</Text>
              <Text style={styles.faction}>{faction}</Text>
            </View>

            <View style={styles.stats}>
              <View style={[styles.stat, { borderColor: withAlpha(color, 0.35) }]}>
                <Text style={styles.label}>Role</Text>
                <Text style={styles.value}>{role}</Text>
              </View>
              <View style={[styles.stat, { borderColor: withAlpha(color, 0.35) }]}>
                <Text style={styles.label}>Points</Text>
                <Text style={[styles.points, { color }]}>{points} pts</Text>
              </View>
            </View>

            {keywords.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.label}>Keywords</Text>
                <View style={styles.keywords}>
                  {keywords.map((keyword) => (
                    <Chip key={keyword} label={keyword} />
                  ))}
                </View>
              </View>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.storeLink,
                { borderColor: withAlpha(color, 0.35) },
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => Linking.openURL(getStoreUrl({ name, storeUrl }))}
              accessibilityRole="link"
              accessibilityHint="Opens the Warhammer store in your browser">
              <MaterialCommunityIcons name="storefront-outline" size={22} color={color} />
              <View style={styles.storeTextBlock}>
                <Text style={[styles.storeText, { color }]}>
                  {storeUrl ? "View in Warhammer Store" : "Find in Warhammer Store"}
                </Text>
                <Text style={styles.storeHint}>
                  Pictures, prices and the full kit on the official store
                </Text>
              </View>
              <MaterialCommunityIcons name="open-in-new" size={18} color={COLORS.faint} />
            </Pressable>
          </TintedCard>

          <Pressable
            style={({ pressed }) => [styles.addButton, { backgroundColor: color }, pressed && { opacity: 0.85 }]}
            onPress={() => addUnit({ id, name, faction, role, points, ...(isEpicHero(keywords) && { epicHero: true }) })}
            accessibilityRole="button">
            <MaterialCommunityIcons name="plus" size={20} color="#0f1012" />
            <Text style={styles.addButtonText}>
              Add to Army{inArmy > 0 ? ` (${inArmy} in army)` : ""}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 12,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  contentBox: {
    width: "100%",
    maxWidth: 520,
    gap: 16,
  },
  topRow: {
    flexDirection: "row",
  },
  card: {
    padding: 24,
    gap: 20,
  },
  hero: {
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontFamily: HEADING_FONT,
    fontSize: 30,
    lineHeight: 38,
    textAlign: "center",
    marginTop: 6,
  },
  faction: {
    color: COLORS.muted,
    fontSize: 15,
  },
  stats: {
    flexDirection: "row",
    gap: 12,
  },
  stat: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    backgroundColor: "rgba(15,16,18,0.4)",
  },
  label: {
    color: COLORS.faint,
    fontSize: 12,
    marginBottom: 6,
  },
  value: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "700",
  },
  points: {
    fontSize: 22,
    fontWeight: "800",
  },
  section: {
    gap: 2,
  },
  keywords: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  retry: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  storeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    backgroundColor: "rgba(15,16,18,0.4)",
  },
  storeTextBlock: {
    flex: 1,
  },
  storeText: {
    fontSize: 16,
    fontWeight: "800",
  },
  storeHint: {
    color: COLORS.faint,
    fontSize: 12,
    marginTop: 2,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addButtonText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 16,
  },
});
