import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  useWindowDimensions,
} from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useArmy } from "../context/ArmyContext";
import { API_URL } from "../config";
import { GOLD, getFactionColor, getFactionInfo } from "../theme/factions";
import ArmySummary from "../components/ArmySummary";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import { EMPTY_FILTER, filterUnits, uniqueValues, type UnitFilter } from "../logic/army";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, Unit } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Units">;

const CARD_MAX_WIDTH = 520;
const GRID_GAP = 16;
const CONTENT_MAX_WIDTH = CARD_MAX_WIDTH * 2 + GRID_GAP;

// Lists one faction's units, or every unit when no faction is given
export default function UnitsScreen({ navigation, route }: Props) {
  const faction = route.params?.faction;
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<UnitFilter>(EMPTY_FILTER);
  const { addUnit, removeUnit } = useArmy();
  const { width } = useWindowDimensions();
  const numColumns = width > 900 ? 2 : 1;

  const factions = useMemo(() => uniqueValues(units, "faction"), [units]);
  const roles = useMemo(() => uniqueValues(units, "role"), [units]);
  const visibleUnits = useMemo(() => filterUnits(units, filter), [units, filter]);
  const isFiltered =
    filter.query !== "" || filter.faction !== null || filter.role !== null;

  // Tapping the selected chip again clears that filter
  const toggle = (field: "faction" | "role", value: string) =>
    setFilter((prev) => ({ ...prev, [field]: prev[field] === value ? null : value }));

  const loadUnits = useCallback(() => {
    setLoading(true);
    setError(null);
    axios
      .get<Unit[]>(`${API_URL}/api/units`, {
        params: faction ? { faction } : undefined,
        timeout: 60000,
      })
      .then((res) => setUnits(res.data))
      .catch(() => setError("Could not load units. Is the API running?"))
      .finally(() => setLoading(false));
  }, [faction]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={GOLD} />
        <Text style={styles.loadingText}>Loading units...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.builderButton} onPress={loadUnits}>
          <Text style={styles.builderButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const info = faction ? getFactionInfo(faction) : null;

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            {info && <MaterialCommunityIcons name={info.icon} size={28} color={info.color} />}
            <Text style={[styles.title, info && { color: info.color }]}>
              {faction ?? "All Units"}
            </Text>
          </View>
          <Text style={styles.subtitle}>
            {info ? info.tagline : "Search and filter every unit in every faction"}
          </Text>
        </View>
      </View>

      <ArmySummary onOpenArmy={() => navigation.navigate("Army")} />

      <View style={styles.filters}>
        <TextInput
          value={filter.query}
          onChangeText={(query) => setFilter((prev) => ({ ...prev, query }))}
          placeholder={faction ? `Search ${faction} units...` : "Search units, factions or keywords..."}
          placeholderTextColor="#6f6a60"
          style={styles.search}
          accessibilityLabel="Search units"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {!faction && (
          <View style={styles.chipRow}>
            {factions.map((name) => (
              <Chip
                key={name}
                label={name}
                color={getFactionColor(name)}
                selected={filter.faction === name}
                onPress={() => toggle("faction", name)}
              />
            ))}
          </View>
        )}
        <View style={styles.chipRow}>
          {roles.map((role) => (
            <Chip
              key={role}
              label={role}
              color={info?.color}
              selected={filter.role === role}
              onPress={() => toggle("role", role)}
            />
          ))}
          {isFiltered && (
            <Pressable onPress={() => setFilter(EMPTY_FILTER)}>
              <Text style={styles.clearFilters}>Clear filters</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.resultCount}>
          {visibleUnits.length} of {units.length} units
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleUnits}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No units match your filters.</Text>
        }
        key={numColumns}
        numColumns={numColumns}
        keyExtractor={(item) => item._id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const factionColor = getFactionColor(item.faction);

          return (
            <View
              style={[
                styles.cardWrapper,
                numColumns > 1 && styles.cardWrapperWide,
              ]}>
              <View style={[styles.card, { borderLeftColor: factionColor }]}>
                <Pressable
                  onPress={() =>
                    navigation.navigate("UnitDetails", {
                      id: item._id,
                      name: item.name,
                      faction: item.faction,
                      role: item.role,
                      points: item.points,
                      keywords: item.keywords ?? [],
                      image: item.image,
                      storeUrl: item.storeUrl,
                    })
                  }
                  style={({ pressed }) => [
                    styles.cardInfo,
                    pressed && styles.cardPressed,
                  ]}>
                  <Text style={styles.name}>{item.name}</Text>
                  {!faction && <Text style={styles.meta}>{item.faction}</Text>}
                  <Text style={styles.meta}>{item.role}</Text>
                  <Text style={[styles.points, { color: factionColor }]}>
                    {item.points} pts
                  </Text>
                </Pressable>

                <View style={styles.buttonRow}>
                  <Pressable
                    style={[styles.actionButton, { borderColor: factionColor }]}
                    onPress={() =>
                      addUnit({
                        id: item._id,
                        name: item.name,
                        faction: item.faction,
                        role: item.role,
                        points: Number(item.points),
                      })
                    }>
                    <Text
                      style={[
                        styles.actionButtonText,
                        { color: factionColor },
                      ]}>
                      Add to Army
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionButton, styles.removeButton]}
                    onPress={() => removeUnit(item._id)}>
                    <Text
                      style={[
                        styles.actionButtonText,
                        styles.removeButtonText,
                      ]}>
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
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
  header: {
    gap: 12,
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  titleBlock: {
    flex: 1,
  },
  titleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 28,
    color: GOLD,
    fontWeight: "800",
    letterSpacing: 1,
    flexShrink: 1,
  },
  subtitle: {
    color: "#9e9788",
    fontSize: 14,
    marginTop: 4,
  },
  filters: {
    width: "100%",
    gap: 10,
  },
  resultCount: {
    color: "#6f6a60",
    fontSize: 12,
  },
  search: {
    backgroundColor: "#1a1b1f",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: "#f3f0e8",
    fontSize: 15,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  clearFilters: {
    color: "#d4af37",
    fontWeight: "700",
    fontSize: 13,
    marginLeft: 4,
  },
  emptyText: {
    color: "#9e9788",
    textAlign: "center",
    marginTop: 32,
    fontSize: 15,
  },
  builderButton: {
    backgroundColor: "#d4af37",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  builderButtonText: {
    color: "#000",
    fontWeight: "700",
  },
  // The list spans the full width so it scrolls wherever the pointer is;
  // only its content is limited in width and centred.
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
  row: {
    justifyContent: "space-between",
  },
  cardWrapper: {
    marginBottom: 16,
  },
  cardWrapperWide: {
    flex: 1,
    maxWidth: CARD_MAX_WIDTH,
  },
  card: {
    minHeight: 210,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 18,
    justifyContent: "space-between",
    backgroundColor: "#1a1b1f",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderLeftWidth: 4,
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  cardInfo: {
    alignItems: "center",
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
  name: {
    color: "#f3f0e8",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },
  meta: {
    color: "#c1bbaf",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 2,
  },
  points: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: "800",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    minWidth: 110,
    alignItems: "center",
  },
  actionButtonText: {
    fontWeight: "700",
    fontSize: 14,
  },
  removeButton: {
    borderColor: "#7d8794",
    backgroundColor: "#252931",
  },
  removeButtonText: {
    color: "#d7dde5",
  },
  center: {
    flex: 1,
    backgroundColor: "#0f1012",
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "#e6e6e6",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 12,
    color: "#d4af37",
    fontSize: 15,
  },
});
