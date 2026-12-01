import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  useWindowDimensions,
} from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import ArmySummary from "../components/ArmySummary";
import { API_URL } from "../config";
import { GOLD, getFactionInfo } from "../theme/factions";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { Faction, RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Factions">;

const CONTENT_MAX_WIDTH = 1056;

function getColumns(width: number) {
  if (width > 1000) return 3;
  if (width > 640) return 2;
  return 1;
}

export default function FactionsScreen({ navigation }: Props) {
  const [factions, setFactions] = useState<Faction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const numColumns = getColumns(width);

  const loadFactions = useCallback(() => {
    setLoading(true);
    setError(null);
    axios
      .get<Faction[]>(`${API_URL}/api/factions`, { timeout: 60000 })
      .then((res) => setFactions(res.data))
      .catch(() => setError("Could not load factions. Is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFactions();
  }, [loadFactions]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={GOLD} />
        <Text style={styles.loadingText}>Loading factions...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadFactions}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const totalUnits = factions.reduce((sum, faction) => sum + faction.unitCount, 0);

  // Fill the last row with invisible spacers so a lone card keeps the same
  // width as the others instead of stretching across the whole row.
  const spacerCount = (numColumns - (factions.length % numColumns)) % numColumns;
  const gridItems: (Faction | null)[] = [...factions, ...Array(spacerCount).fill(null)];

  return (
    <View style={styles.container}>
      <FlatList
        data={gridItems}
        key={numColumns}
        numColumns={numColumns}
        keyExtractor={(item, index) => item?.name ?? `spacer-${index}`}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Warhammer 40K Army Builder</Text>
            <Text style={styles.subtitle}>Choose a faction to browse its units</Text>

            <ArmySummary onOpenArmy={() => navigation.navigate("Army")} />

            <Pressable
              style={({ pressed }) => [styles.allUnits, pressed && styles.pressed]}
              onPress={() => navigation.navigate("Units", {})}
              accessibilityRole="button">
              <MaterialCommunityIcons name="magnify" size={22} color={GOLD} />
              <Text style={styles.allUnitsText}>
                Search all {totalUnits} units across {factions.length} factions
              </Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          if (!item) return <View style={styles.cardWide} />;
          const info = getFactionInfo(item.name);
          return (
            <Pressable
              style={({ pressed }) => [
                styles.card,
                numColumns > 1 && styles.cardWide,
                { borderTopColor: info.color },
                pressed && styles.pressed,
              ]}
              onPress={() => navigation.navigate("Units", { faction: item.name })}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.unitCount} units`}>
              <View style={[styles.iconCircle, { borderColor: info.color }]}>
                <MaterialCommunityIcons name={info.icon} size={30} color={info.color} />
              </View>
              <Text style={styles.factionName}>{item.name}</Text>
              <Text style={styles.tagline}>{info.tagline}</Text>
              <Text style={[styles.unitCount, { color: info.color }]}>
                {item.unitCount} units
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f1012",
  },
  list: {
    flex: 1,
    width: "100%",
  },
  listContent: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 30,
    color: GOLD,
    textAlign: "center",
    fontWeight: "800",
    letterSpacing: 2,
  },
  subtitle: {
    color: "#9e9788",
    textAlign: "center",
    fontSize: 14,
    marginBottom: 12,
  },
  allUnits: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#1a1b1f",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  allUnitsText: {
    color: "#c1bbaf",
    fontSize: 15,
  },
  row: {
    gap: 16,
  },
  card: {
    marginBottom: 16,
    backgroundColor: "#1a1b1f",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderTopWidth: 4,
    padding: 20,
    alignItems: "center",
  },
  cardWide: {
    flex: 1,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: "#111215",
  },
  factionName: {
    color: "#f3f0e8",
    fontSize: 19,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 6,
  },
  tagline: {
    color: "#a8a295",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 10,
  },
  unitCount: {
    fontSize: 14,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    backgroundColor: "#0f1012",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: GOLD,
    fontSize: 15,
  },
  errorText: {
    color: "#e6e6e6",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  retryButton: {
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: "#000",
    fontWeight: "700",
  },
});
