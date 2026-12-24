import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Linking,
  useWindowDimensions,
} from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "../components/Icon";
import FactionCard from "../components/FactionCard";
import DrawnLine from "../components/DrawnLine";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import { useArmy } from "../context/ArmyContext";
import { useAuth } from "../auth/AuthContext";
import { API_URL } from "../config";
import { GOLD, groupByAllegiance } from "../theme/factions";
import { DISPLAY_FONT, HEADING_FONT } from "../theme/fonts";
import { POINT_LIMITS } from "../logic/army";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { Faction, RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Factions">;

const CONTENT_MAX_WIDTH = 1560;
const PADDING = 20;
const GAP = 40;
const REPO_URL = "https://github.com/alexanderjonasson/crusade-ledger";

// Factions are entries in a ledger: ruled rows, in two columns on wide screens
function getColumns(width: number) {
  return width > 900 ? 2 : 1;
}

export default function FactionsScreen({ navigation }: Props) {
  const [factions, setFactions] = useState<Faction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { armyUnits, totalPoints, pointLimit } = useArmy();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");

  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH) - PADDING * 2;
  const numColumns = getColumns(width);
  const cardWidth = (contentWidth - GAP * (numColumns - 1)) / numColumns;
  const isWide = width > 700;

  const sections = useMemo(() => groupByAllegiance(factions), [factions]);
  // Where each section's entries start in the roster's running numbers
  const sectionStarts = sections.map((_, i) =>
    sections.slice(0, i).reduce((sum, section) => sum + section.factions.length, 0),
  );
  const totalUnits = factions.reduce((sum, faction) => sum + faction.unitCount, 0);

  const loadFactions = useCallback(() => {
    setLoading(true);
    setError(null);
    axios
      .get<Faction[]>(`${API_URL}/api/factions`, { timeout: 60000 })
      .then((res) => setFactions(res.data))
      .catch(() => setError("Could not load factions. Is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  const searchUnits = () => navigation.navigate("Units", { query: query.trim() || undefined });

  useEffect(() => {
    loadFactions();
  }, [loadFactions]);

  if (loading) {
    // Placeholders in the shape of the page while the factions load
    return (
      <View
        style={styles.container}
        accessible
        accessibilityLabel="Loading factions..."
        accessibilityRole="progressbar">
        <ScreenBackground />
        <View style={[styles.content, { maxWidth: CONTENT_MAX_WIDTH }]}>
          <Skeleton height={isWide ? 240 : 320} radius={10} style={styles.skeletonHero} />
          <Skeleton width={220} height={28} radius={8} />
          <Skeleton width="60%" height={16} radius={6} style={styles.skeletonLine} />
          <View style={styles.grid}>
            {Array.from({ length: numColumns * 2 }, (_, i) => (
              <Skeleton key={i} width={cardWidth} height={76} radius={4} style={styles.skeletonRow} />
            ))}
          </View>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.primaryButton} onPress={loadFactions}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  // "500, 1000 or 2000"
  const gameSizes = `${POINT_LIMITS.slice(0, -1).join(", ")} or ${POINT_LIMITS[POINT_LIMITS.length - 1]}`;

  return (
    <View style={styles.container}>
      <ScreenBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { maxWidth: CONTENT_MAX_WIDTH }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[styles.title, !isWide && styles.titleNarrow]}>Crusade Ledger</Text>
          <Text style={styles.lead}>
            A Warhammer 40,000 army builder. Look through {factions.length} factions and{" "}
            {totalUnits} units, then build an army for a {gameSizes} point game.
          </Text>

          {/* The head of the roster: search the units, and the army so far on one ruled line */}
          <View style={[styles.roster, !isWide && styles.rosterNarrow]}>
            <View style={styles.searchBox}>
              <MaterialCommunityIcons name="magnify" size={20} color="#8f897c" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={searchUnits}
                placeholder={`Search all ${totalUnits} units`}
                placeholderTextColor="#8f897c"
                accessibilityLabel={`Search all ${totalUnits} units`}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                style={styles.searchInput}
              />
              <Pressable
                onPress={searchUnits}
                accessibilityRole="button"
                style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}>
                <Text style={styles.searchButtonText}>Search</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => navigation.navigate("Army")}
              accessibilityRole="button"
              style={({ pressed }) => [styles.armyLine, !isWide && styles.armyLineNarrow, pressed && styles.pressed]}>
              <Text style={styles.armyLabel}>Army</Text>
              <Text style={styles.armyText} numberOfLines={1}>
                {armyUnits.length > 0
                  ? `Your army: ${armyUnits.length} ${armyUnits.length === 1 ? "unit" : "units"}, ${totalPoints}${
                      pointLimit !== null ? ` / ${pointLimit}` : ""
                    } pts`
                  : "Open the army builder"}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={GOLD} />
            </Pressable>
          </View>

          <View style={styles.accountLinks}>
            <Pressable onPress={() => navigation.navigate("Account")} accessibilityRole="link">
              <Text style={styles.accountLink}>{user ? "My armies" : "Log in to save armies"}</Text>
            </Pressable>
            {user?.role === "admin" && (
              <Pressable onPress={() => navigation.navigate("Admin")} accessibilityRole="link">
                <Text style={styles.accountLink}>Admin</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Factions grouped by allegiance */}
        {sections.map(({ allegiance, factions: members }, sectionIndex) => (
          <View key={allegiance.name} style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name={allegiance.icon} size={22} color={GOLD} />
              <Text style={styles.sectionTitle}>{allegiance.name}</Text>
              <DrawnLine style={styles.sectionLine} delay={200 + sectionIndex * 150} />
              <Text style={styles.sectionCount}>{members.length} factions</Text>
            </View>
            <Text style={styles.sectionDescription}>{allegiance.description}</Text>

            <View style={styles.grid}>
              {members.map((faction, i) => (
                <FactionCard
                  key={faction.name}
                  index={sectionIndex * 3 + i}
                  number={sectionStarts[sectionIndex] + i + 1}
                  name={faction.name}
                  unitCount={faction.unitCount}
                  width={cardWidth}
                  onPress={() => navigation.navigate("Units", { faction: faction.name })}
                />
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerStack}>
            Built with React Native, Expo, TypeScript, Express and MongoDB.
          </Text>
          <Pressable
            style={styles.footerLink}
            onPress={() => Linking.openURL(REPO_URL)}
            accessibilityRole="link">
            <MaterialCommunityIcons name="github" size={18} color={GOLD} />
            <Text style={styles.footerLinkText}>View the source on GitHub</Text>
          </Pressable>
          <Text style={styles.disclaimer}>
            Fan project made for learning. Not affiliated with Games Workshop. Points are
            approximate.
          </Text>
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
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: PADDING,
    paddingTop: 12,
    paddingBottom: 40,
  },
  skeletonHero: {
    marginBottom: 36,
  },
  skeletonLine: {
    marginTop: 10,
    marginBottom: 16,
  },
  hero: {
    paddingTop: 28,
    paddingBottom: 12,
    marginBottom: 36,
  },
  title: {
    color: "#f3e7c3",
    fontFamily: DISPLAY_FONT,
    fontSize: 52,
    lineHeight: 60,
    marginBottom: 12,
  },
  titleNarrow: {
    fontSize: 36,
    lineHeight: 44,
  },
  lead: {
    color: "#b9b2a3",
    fontSize: 18,
    lineHeight: 28,
    maxWidth: 560,
  },
  roster: {
    flexDirection: "row",
    alignItems: "stretch",
    marginTop: 28,
    borderTopWidth: 2,
    borderBottomWidth: 1,
    borderColor: "rgba(212,175,55,0.45)",
  },
  rosterNarrow: {
    flexDirection: "column",
  },
  searchBox: {
    flex: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingRight: 12,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: "#f3f0e8",
    fontSize: 17,
    paddingVertical: 8,
  },
  searchButton: {
    backgroundColor: GOLD,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  searchButtonText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 15,
  },
  armyLine: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
    paddingLeft: 16,
    borderLeftWidth: 1,
    borderLeftColor: "rgba(212,175,55,0.25)",
  },
  armyLineNarrow: {
    paddingLeft: 0,
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: "rgba(212,175,55,0.25)",
  },
  armyLabel: {
    color: "#8f897c",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  armyText: {
    flex: 1,
    color: "#f3e7c3",
    fontWeight: "700",
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  accountLinks: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
    marginTop: 10,
  },
  accountLink: {
    color: GOLD,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  primaryButton: {
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: "#0f1012",
    fontWeight: "800",
    fontSize: 15,
  },
  pressed: {
    opacity: 0.85,
  },
  section: {
    marginBottom: 36,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionTitle: {
    color: "#f3e7c3",
    fontFamily: HEADING_FONT,
    fontSize: 24,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(212,175,55,0.25)",
    marginHorizontal: 6,
  },
  sectionCount: {
    color: "#8f897c",
    fontSize: 13,
  },
  sectionDescription: {
    color: "#8f897c",
    fontSize: 14,
    marginTop: 6,
    marginBottom: 16,
  },
  skeletonRow: {
    marginTop: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: "rgba(212,175,55,0.45)",
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
    paddingTop: 24,
    alignItems: "center",
    gap: 10,
  },
  footerStack: {
    color: "#8f897c",
    fontSize: 13,
  },
  footerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerLinkText: {
    color: GOLD,
    fontWeight: "700",
    fontSize: 14,
  },
  disclaimer: {
    color: "#5f5b53",
    fontSize: 12,
    textAlign: "center",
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
});
