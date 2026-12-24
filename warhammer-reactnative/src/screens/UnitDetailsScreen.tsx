import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "../components/Icon";
import BackButton from "../components/BackButton";
import PageTitle from "../components/PageTitle";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import { API_URL } from "../config";
import { useArmy } from "../context/ArmyContext";
import { isEpicHero } from "../logic/armyRules";
import { GOLD, getFactionColor } from "../theme/factions";
import { COLORS, RULES } from "../theme/colors";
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
          <BackButton onPress={() => navigation.goBack()} />
          {error ? (
            <View style={styles.row}>
              <Text style={styles.value}>{error}</Text>
              <Pressable onPress={load} accessibilityRole="button" style={styles.retry}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <View accessible accessibilityLabel="Loading unit..." accessibilityRole="progressbar">
              <Skeleton height={320} radius={6} />
            </View>
          )}
        </View>
      </View>
    );
  }

  const { name, faction, role, points, storeUrl } = unit;
  const keywords = unit.keywords ?? [];
  const color = getFactionColor(faction);
  const inArmy = armyUnits.filter((unit) => unit.id === id).length;

  return (
    <View style={styles.container}>
      <ScreenBackground accent={color} />
      <ScrollView contentContainerStyle={styles.content}>
        <PageTitle title={name} subtitle={faction} faction={faction} onBack={() => navigation.goBack()} />

        <View style={styles.ledger}>
          <View style={styles.row}>
            <Text style={styles.label}>Role</Text>
            <Text style={styles.value}>{role}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Points</Text>
            <Text style={[styles.value, styles.points]}>{points} pts</Text>
          </View>
          {keywords.length > 0 && (
            <View style={styles.row}>
              <Text style={styles.label}>Keywords</Text>
              <Text style={styles.value}>{keywords.join(", ")}</Text>
            </View>
          )}
          <Pressable
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            onPress={() => Linking.openURL(getStoreUrl({ name, storeUrl }))}
            accessibilityRole="link"
            accessibilityHint="Opens the Warhammer store in your browser">
            <View style={styles.storeText}>
              <Text style={styles.storeTitle}>
                {storeUrl ? "View in Warhammer Store" : "Find in Warhammer Store"}
              </Text>
              <Text style={styles.storeHint}>Pictures, prices and the full kit on the official store</Text>
            </View>
            <MaterialCommunityIcons name="open-in-new" size={18} color={GOLD} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.85 }]}
          onPress={() => addUnit({ id, name, faction, role, points, ...(isEpicHero(keywords) && { epicHero: true }) })}
          accessibilityRole="button">
          <MaterialCommunityIcons name="plus" size={20} color="#0f1012" />
          <Text style={styles.addButtonText}>
            Add to Army{inArmy > 0 ? ` (${inArmy} in army)` : ""}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 48,
  },
  ledger: {
    borderTopWidth: 2,
    borderTopColor: RULES.gold,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 56,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: RULES.faint,
  },
  label: {
    width: 90,
    color: COLORS.faint,
    fontSize: 14,
  },
  value: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
  },
  points: {
    color: COLORS.points,
    fontSize: 20,
    fontWeight: "700",
  },
  retry: {
    minHeight: 44,
    justifyContent: "center",
  },
  retryText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  storeText: {
    flex: 1,
  },
  storeTitle: {
    color: GOLD,
    fontSize: 16,
    fontWeight: "700",
  },
  storeHint: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    marginTop: 24,
    borderRadius: 6,
    backgroundColor: GOLD,
  },
  addButtonText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 16,
  },
});
