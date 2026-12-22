import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from "react-native";
import axios from "axios";
import { useArmy } from "../context/ArmyContext";
import { isEpicHero } from "../logic/armyRules";
import { API_URL } from "../config";
import { GOLD, getFactionColor, getFactionInfo } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS } from "../theme/colors";
import ArmySummary from "../components/ArmySummary";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import FactionEmblem from "../components/FactionEmblem";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import TintedCard from "../components/TintedCard";
import UnitCard from "../components/UnitCard";
import { EMPTY_FILTER, filterUnits, uniqueValues, type UnitFilter } from "../logic/army";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, Unit } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Units">;

const CONTENT_MAX_WIDTH = 1240;
const GAP = 16;

function getColumns(width: number) {
  if (width > 1100) return 3;
  if (width > 700) return 2;
  return 1;
}

// Lists one faction's units, or every unit when no faction is given
export default function UnitsScreen({ navigation, route }: Props) {
  const faction = route.params?.faction;
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // A search typed on the start page arrives as the first query
  const [filter, setFilter] = useState<UnitFilter>(() => ({ ...EMPTY_FILTER, query: route.params?.query ?? "" }));
  const { armyUnits, addUnit, removeUnit } = useArmy();
  const { width } = useWindowDimensions();
  const numColumns = getColumns(width);

  const factions = useMemo(() => uniqueValues(units, "faction"), [units]);
  const roles = useMemo(() => uniqueValues(units, "role"), [units]);
  const visibleUnits = useMemo(() => filterUnits(units, filter), [units, filter]);
  const isFiltered =
    filter.query !== "" || filter.faction !== null || filter.role !== null;

  // Fill the last row with spacers so a lone card keeps its width
  const spacerCount = (numColumns - (visibleUnits.length % numColumns)) % numColumns;
  const gridItems: (Unit | null)[] = [...visibleUnits, ...Array(spacerCount).fill(null)];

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

  const accent = faction ? getFactionColor(faction) : GOLD;

  if (loading) {
    // Placeholders in the shape of the page while the units load
    return (
      <View
        style={styles.container}
        accessible
        accessibilityLabel="Loading units..."
        accessibilityRole="progressbar">
        <ScreenBackground accent={accent} />
        <View style={styles.listContent}>
          <View style={styles.header}>
            <Skeleton height={180} radius={16} />
            <Skeleton height={72} radius={16} />
            <Skeleton height={46} radius={10} />
            <Skeleton width="55%" height={34} radius={999} />
          </View>
          <View style={styles.skeletonGrid}>
            {Array.from({ length: numColumns * 2 }, (_, i) => (
              <View key={i} style={{ width: `${100 / numColumns - 2}%` }}>
                <Skeleton height={170} radius={16} />
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <ScreenBackground accent={accent} />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadUnits}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const info = faction ? getFactionInfo(faction) : null;

  const header = (
    <View style={styles.header}>
      <TintedCard color={accent} strength={0.18} style={styles.hero}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.heroBody}>
          {faction && <FactionEmblem faction={faction} size={72} />}
          <View style={styles.heroText}>
            <Text style={[styles.title, { color: info ? info.color : COLORS.heading }]}>
              {faction ?? "All Units"}
            </Text>
            <Text style={styles.subtitle}>
              {info ? info.tagline : "Search and filter every unit in every faction."}
            </Text>
            <Text style={styles.heroStats}>
              {units.length} units, {roles.length} roles
              {!faction && `, ${factions.length} factions`}
            </Text>
          </View>
        </View>
      </TintedCard>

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
              <Text style={[styles.clearFilters, { color: accent }]}>Clear filters</Text>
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
      <ScreenBackground accent={accent} />
      <FlatList
        data={gridItems}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.emptyText}>No units match your filters.</Text>}
        key={numColumns}
        numColumns={numColumns}
        keyExtractor={(item, index) => item?._id ?? `spacer-${index}`}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={numColumns > 1 ? styles.row : undefined}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <View style={styles.cell}>
            {item && (
              <UnitCard
                unit={item}
                index={index}
                showFaction={!faction}
                inArmy={armyUnits.filter((unit) => unit.id === item._id).length}
                onOpen={() =>
                  navigation.navigate("UnitDetails", {
                    id: item._id,
                    name: item.name,
                    faction: item.faction,
                    role: item.role,
                    points: item.points,
                    keywords: item.keywords ?? [],
                    storeUrl: item.storeUrl,
                  })
                }
                onAdd={() =>
                  addUnit({
                    id: item._id,
                    name: item.name,
                    faction: item.faction,
                    role: item.role,
                    points: Number(item.points),
                    ...(isEpicHero(item.keywords ?? []) && { epicHero: true }),
                  })
                }
                onRemove={() => removeUnit(item._id)}
              />
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    gap: 14,
    marginBottom: 18,
  },
  hero: {
    padding: 20,
    gap: 16,
    alignItems: "flex-start",
  },
  heroBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    alignSelf: "stretch",
  },
  heroText: {
    flex: 1,
  },
  title: {
    fontFamily: HEADING_FONT,
    fontSize: 32,
    lineHeight: 40,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 15,
    marginTop: 4,
  },
  heroStats: {
    color: COLORS.faint,
    fontSize: 13,
    marginTop: 8,
    letterSpacing: 0.5,
  },
  filters: {
    width: "100%",
    gap: 10,
  },
  search: {
    backgroundColor: "rgba(23,24,28,0.85)",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 15,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  clearFilters: {
    fontWeight: "700",
    fontSize: 13,
    marginLeft: 4,
  },
  resultCount: {
    color: "#6f6a60",
    fontSize: 12,
  },
  emptyText: {
    color: COLORS.faint,
    textAlign: "center",
    marginTop: 32,
    fontSize: 15,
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
  row: {
    gap: GAP,
  },
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: GAP,
  },
  cell: {
    flex: 1,
    marginBottom: GAP,
  },
  center: {
    flex: 1,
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
