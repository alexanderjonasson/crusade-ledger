import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Linking,
  useWindowDimensions,
} from "react-native";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import FactionCard from "../components/FactionCard";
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

const CONTENT_MAX_WIDTH = 1240;
const PADDING = 20;
const GAP = 16;
const REPO_URL = "https://github.com/alexanderjonasson/warhammer-army-builder";

function getColumns(width: number) {
  if (width > 1000) return 3;
  if (width > 640) return 2;
  return 1;
}

export default function FactionsScreen({ navigation }: Props) {
  const [factions, setFactions] = useState<Faction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { armyUnits, totalPoints, pointLimit } = useArmy();
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH) - PADDING * 2;
  const numColumns = getColumns(width);
  const cardWidth = (contentWidth - GAP * (numColumns - 1)) / numColumns;
  const isWide = width > 700;

  const sections = useMemo(() => groupByAllegiance(factions), [factions]);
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
          <Skeleton height={isWide ? 380 : 440} radius={20} style={styles.skeletonHero} />
          <Skeleton width={220} height={28} radius={8} />
          <Skeleton width="60%" height={16} radius={6} style={styles.skeletonLine} />
          <View style={styles.grid}>
            {Array.from({ length: numColumns * 2 }, (_, i) => (
              <Skeleton key={i} width={cardWidth} height={150} radius={16} />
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

  const stats = [
    { value: factions.length, label: "Factions" },
    { value: totalUnits, label: "Units" },
    { value: POINT_LIMITS.length, label: "Game sizes" },
  ];

  return (
    <View style={styles.container}>
      <ScreenBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { maxWidth: CONTENT_MAX_WIDTH }]}
        showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <LinearGradient
            colors={["rgba(212,175,55,0.16)", "rgba(212,175,55,0.02)", "rgba(15,16,18,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <MaterialCommunityIcons
            name="sword-cross"
            size={isWide ? 260 : 180}
            color="rgba(212,175,55,0.06)"
            style={styles.watermark}
          />

          <Text style={[styles.overline, !isWide && styles.overlineNarrow]}>WARHAMMER 40K ARMY BUILDER</Text>
          <Text style={[styles.title, !isWide && styles.titleNarrow]}>Crusade Ledger</Text>
          <Text style={styles.lead}>
            Browse every faction, inspect their units and build an army that fits your
            game&apos;s points limit.
          </Text>

          <View style={styles.stats}>
            {stats.map((stat) => (
              <View key={stat.label} style={styles.stat}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.actions, !isWide && styles.actionsNarrow]}>
            <Pressable
              style={({ pressed }) => [styles.primaryButton, styles.actionButton, pressed && styles.pressed]}
              onPress={() => navigation.navigate("Units", {})}
              accessibilityRole="button">
              <MaterialCommunityIcons name="magnify" size={20} color="#0f1012" />
              <Text style={styles.primaryButtonText}>Search all {totalUnits} units</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.secondaryButton, styles.actionButton, pressed && styles.pressed]}
              onPress={() => navigation.navigate("Army")}
              accessibilityRole="button">
              <MaterialCommunityIcons name="sword" size={18} color={GOLD} />
              <Text style={styles.secondaryButtonText}>
                {armyUnits.length > 0
                  ? `Your army · ${armyUnits.length} units · ${totalPoints}${
                      pointLimit !== null ? ` / ${pointLimit}` : ""
                    } pts`
                  : "Open the army builder"}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.secondaryButton, styles.actionButton, pressed && styles.pressed]}
              onPress={() => navigation.navigate("Account")}
              accessibilityRole="button">
              <MaterialCommunityIcons
                name={user ? "account-circle-outline" : "login"}
                size={18}
                color={GOLD}
              />
              <Text style={styles.secondaryButtonText}>
                {user ? `My armies · ${user.displayName}` : "Log in to save armies"}
              </Text>
            </Pressable>

            {user?.role === "admin" && (
              <Pressable
                style={({ pressed }) => [styles.secondaryButton, styles.actionButton, pressed && styles.pressed]}
                onPress={() => navigation.navigate("Admin")}
                accessibilityRole="button"
                accessibilityLabel="Admin">
                <MaterialCommunityIcons name="shield-crown-outline" size={18} color={GOLD} />
                <Text style={styles.secondaryButtonText}>Admin</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Factions grouped by allegiance */}
        {sections.map(({ allegiance, factions: members }) => (
          <View key={allegiance.name} style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name={allegiance.icon} size={22} color={GOLD} />
              <Text style={styles.sectionTitle}>{allegiance.name}</Text>
              <View style={styles.sectionLine} />
              <Text style={styles.sectionCount}>{members.length} factions</Text>
            </View>
            <Text style={styles.sectionDescription}>{allegiance.description}</Text>

            <View style={styles.grid}>
              {members.map((faction) => (
                <FactionCard
                  key={faction.name}
                  name={faction.name}
                  unitCount={faction.unitCount}
                  width={cardWidth}
                  onPress={() => navigation.navigate("Units", { faction: faction.name })}
                />
              ))}
            </View>
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerStack}>
            React Native · Expo · TypeScript · Express · MongoDB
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
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.18)",
    paddingHorizontal: 28,
    paddingVertical: 32,
    overflow: "hidden",
    marginBottom: 36,
    backgroundColor: "rgba(19,19,22,0.7)",
  },
  watermark: {
    position: "absolute",
    right: -30,
    top: -20,
  },
  overline: {
    color: GOLD,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 4,
    marginBottom: 8,
  },
  overlineNarrow: {
    fontSize: 11,
    letterSpacing: 2,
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
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 560,
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 28,
    marginTop: 24,
  },
  stat: {
    borderLeftWidth: 2,
    borderLeftColor: GOLD,
    paddingLeft: 12,
  },
  statValue: {
    color: "#f3f0e8",
    fontSize: 26,
    fontWeight: "800",
  },
  statLabel: {
    color: "#8f897c",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 28,
  },
  actionsNarrow: {
    flexDirection: "column",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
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
  secondaryButton: {
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.5)",
    backgroundColor: "rgba(15,16,18,0.6)",
  },
  secondaryButtonText: {
    color: "#f3e7c3",
    fontWeight: "700",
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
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
    letterSpacing: 0.5,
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
