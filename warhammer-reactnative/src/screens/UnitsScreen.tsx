import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, SectionList, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import axios from "axios";
import { useArmy } from "../context/ArmyContext";
import { isEpicHero } from "../logic/armyRules";
import { API_URL } from "../config";
import { GOLD, getFactionColor, getFactionInfo } from "../theme/factions";
import { COLORS, RULES } from "../theme/colors";
import PageTitle from "../components/PageTitle";
import ScreenBackground from "../components/ScreenBackground";
import SearchStrip from "../components/SearchStrip";
import SectionHeader from "../components/SectionHeader";
import Skeleton from "../components/Skeleton";
import Tab from "../components/Tab";
import UnitRow from "../components/UnitRow";
import { EMPTY_FILTER, filterUnits, uniqueValues, type UnitFilter } from "../logic/army";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, Unit } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Units">;

const CONTENT_MAX_WIDTH = 1240;
const GAP = 40;

// Lists one faction's units under their roles, or every unit under its
// faction when no faction is given
export default function UnitsScreen({ navigation, route }: Props) {
  // String: an address like ?faction=a&faction=b gives a list
  const faction = route.params?.faction && String(route.params.faction);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // A search typed on the start page arrives as the first query
  const [filter, setFilter] = useState<UnitFilter>(() => ({ ...EMPTY_FILTER, query: String(route.params?.query ?? "") }));
  const { armyUnits, addUnit, removeUnit } = useArmy();
  const { width } = useWindowDimensions();
  const numColumns = width > 900 ? 2 : 1;

  const factions = useMemo(() => uniqueValues(units, "faction"), [units]);
  const roles = useMemo(() => uniqueValues(units, "role"), [units]);
  const visibleUnits = useMemo(() => filterUnits(units, filter), [units, filter]);

  // Each section's data is the rows on the page, one or two units wide
  const groupBy = faction ? "role" : "faction";
  const sections = uniqueValues(visibleUnits, groupBy).map((title) => {
    const members = visibleUnits.filter((unit) => unit[groupBy] === title);
    const rows = Array.from({ length: Math.ceil(members.length / numColumns) }, (_, i) =>
      members.slice(i * numColumns, (i + 1) * numColumns),
    );
    return { title, count: members.length, data: rows };
  });

  const choose = (field: "faction" | "role", value: string | null) =>
    setFilter((prev) => ({ ...prev, [field]: value }));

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
        <View style={[styles.listContent, styles.skeleton]}>
          <Skeleton width="60%" height={64} radius={8} />
          <Skeleton height={60} radius={4} />
          <Skeleton width="55%" height={24} radius={6} />
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={64} radius={4} />
          ))}
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <ScreenBackground accent={accent} />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={loadUnits} accessibilityRole="button">
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const header = (
    <View>
      <PageTitle
        title={faction ?? "All Units"}
        subtitle={faction ? getFactionInfo(faction).tagline : "Search and filter every unit in every faction."}
        faction={faction}
        onBack={() => navigation.goBack()}
      />
      <SearchStrip
        value={filter.query}
        onChangeText={(query) => setFilter((prev) => ({ ...prev, query }))}
        placeholder={faction ? `Search ${units.length} units` : "Search units, factions or keywords"}
        accessibilityLabel="Search units"
        onOpenArmy={() => navigation.navigate("Army")}
      />
      {/* One row to swipe through on a phone, where 19 factions would push the units off the screen */}
      {!faction && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.tabs, width > 700 && styles.tabsWrapped]}>
          <Tab label="All factions" selected={filter.faction === null} onPress={() => choose("faction", null)} />
          {factions.map((name) => (
            <Tab key={name} label={name} selected={filter.faction === name} onPress={() => choose("faction", name)} />
          ))}
        </ScrollView>
      )}
      <View style={[styles.tabs, styles.tabsWrapped]}>
        <Tab label="All roles" selected={filter.role === null} onPress={() => choose("role", null)} />
        {roles.map((role) => (
          <Tab key={role} label={role} selected={filter.role === role} onPress={() => choose("role", role)} />
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScreenBackground accent={accent} />
      <SectionList
        sections={sections}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No units match your filters.</Text>
            <Pressable onPress={() => setFilter(EMPTY_FILTER)} accessibilityRole="button" style={styles.clearFilters}>
              <Text style={styles.clearFiltersText}>Clear filters</Text>
            </Pressable>
          </View>
        }
        keyExtractor={(row) => row[0]._id}
        stickySectionHeadersEnabled={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <SectionHeader title={section.title}>
              {`${section.count} ${section.count === 1 ? "unit" : "units"}`}
            </SectionHeader>
          </View>
        )}
        renderItem={({ item: row, index }) => (
          <View style={styles.row}>
            {row.map((unit, column) => (
              <UnitRow
                key={unit._id}
                unit={unit}
                note={faction ? (unit.keywords ?? []).join(", ") : unit.role}
                index={index * numColumns + column}
                inArmy={armyUnits.filter(({ id }) => id === unit._id).length}
                onOpen={() => navigation.navigate("UnitDetails", { id: unit._id, unit })}
                onAdd={() =>
                  addUnit({
                    id: unit._id,
                    name: unit.name,
                    faction: unit.faction,
                    role: unit.role,
                    points: Number(unit.points),
                    ...(isEpicHero(unit.keywords ?? []) && { epicHero: true }),
                  })
                }
                onRemove={() => removeUnit(unit._id)}
              />
            ))}
            {/* A lone unit keeps its column */}
            {row.length < numColumns && <View style={styles.spacer} />}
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
  skeleton: {
    gap: 16,
  },
  tabs: {
    flexDirection: "row",
    columnGap: 22,
    marginTop: 8,
  },
  tabsWrapped: {
    flexWrap: "wrap",
    maxWidth: "100%",
  },
  sectionHeader: {
    marginTop: 26,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: RULES.gold,
  },
  empty: {
    alignItems: "flex-start",
    marginTop: 26,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 15,
  },
  clearFilters: {
    minHeight: 44,
    justifyContent: "center",
  },
  clearFiltersText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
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
    paddingBottom: 48,
  },
  row: {
    flexDirection: "row",
    gap: GAP,
  },
  spacer: {
    flex: 1,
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
