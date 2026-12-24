import React, { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import * as Clipboard from "expo-clipboard";
import MaterialCommunityIcons from "../components/Icon";
import BackButton from "../components/BackButton";
import FactionEmblem from "../components/FactionEmblem";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import TintedCard from "../components/TintedCard";
import { accountsApi, errorMessage, type SharedArmyRecord } from "../auth/accountsApi";
import { useArmy } from "../context/ArmyContext";
import { formatArmyList, groupArmyUnits } from "../logic/army";
import { GOLD, getFactionColor } from "../theme/factions";
import { DISPLAY_FONT, HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "SharedArmy">;

// Read-only view of an army someone shared with a link
export default function SharedArmyScreen({ navigation, route }: Props) {
  const { shareId } = route.params;
  const { replaceArmy, hasUnsavedArmy } = useArmy();
  const [army, setArmy] = useState<SharedArmyRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setArmy(await accountsApi.getSharedArmy(shareId));
    } catch (err) {
      setError(errorMessage(err, "Could not load this army"));
    }
  }, [shareId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  // Opened straight from a link there is nothing to go back to
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("Factions"));

  const grouped = army ? groupArmyUnits(army.units) : [];
  const factions = [...new Set(grouped.map((unit) => unit.faction))];
  const accent = factions.length === 1 ? getFactionColor(factions[0]) : GOLD;

  return (
    <View style={styles.container}>
      <ScreenBackground accent={accent} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.box}>
          <View style={styles.topRow}>
            <BackButton onPress={goBack} />
          </View>

          {error && (
            <TintedCard color={COLORS.danger} style={styles.card}>
              <MaterialCommunityIcons name="link-variant-off" size={36} color={COLORS.danger} />
              <Text style={styles.errorTitle}>{error}</Text>
              <Text style={styles.muted}>The owner may have stopped sharing it.</Text>
              <Pressable
                onPress={() => navigation.navigate("Factions")}
                accessibilityRole="button"
                style={styles.primaryButton}>
                <Text style={styles.primaryText}>Browse factions</Text>
              </Pressable>
            </TintedCard>
          )}

          {!army && !error && (
            <View accessibilityLabel="Loading army..." style={styles.loading}>
              <Skeleton height={200} radius={16} />
              <Skeleton height={80} radius={16} />
              <Skeleton height={80} radius={16} />
            </View>
          )}

          {army && (
            <>
              <TintedCard color={accent} strength={0.18} style={styles.card}>
                <Text style={styles.overline}>Shared army</Text>
                <Text style={styles.title}>{army.name}</Text>
                <Text style={styles.muted}>
                  Built by <Text style={styles.strong}>{army.ownerName}</Text>
                </Text>

                <Text style={styles.points}>
                  {army.totalPoints}
                  {army.pointLimit !== null && <Text style={styles.limit}> / {army.pointLimit}</Text>}
                  <Text style={styles.limit}> pts</Text>
                </Text>
                <Text style={styles.muted}>
                  {army.units.length} units, {factions.join(", ")}
                </Text>

                {confirming && (
                  <Text style={styles.warning} accessibilityRole="alert">
                    The army you are building has changes that aren&apos;t saved. This one would replace it.
                  </Text>
                )}
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => {
                      if (hasUnsavedArmy && !confirming) {
                        setConfirming(true);
                        return;
                      }
                      setConfirming(false);
                      replaceArmy(army.units, army.pointLimit);
                      navigation.navigate("Army");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={confirming ? "Replace my army" : "Use this army"}
                    style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                    <MaterialCommunityIcons name="sword" size={18} color="#0f1012" />
                    <Text style={styles.primaryText}>{confirming ? "Replace my army" : "Use this army"}</Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      await Clipboard.setStringAsync(formatArmyList(army.units, army.pointLimit));
                      setCopied(true);
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                    <MaterialCommunityIcons name={copied ? "check" : "content-copy"} size={16} color={GOLD} />
                    <Text style={styles.secondaryText}>{copied ? "Copied!" : "Copy list"}</Text>
                  </Pressable>
                </View>
              </TintedCard>

              {grouped.map((unit) => {
                const color = getFactionColor(unit.faction);
                return (
                  <TintedCard key={unit.id} color={color} style={styles.row}>
                    <FactionEmblem faction={unit.faction} size={42} />
                    <View style={styles.rowInfo}>
                      <Text style={styles.rowName}>{unit.name}</Text>
                      <Text style={styles.muted}>
                        {unit.faction}, {unit.role}
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text
                        style={[styles.rowCount, { color }]}
                        accessibilityLabel={`${unit.count} ${unit.count === 1 ? "copy" : "copies"}`}>
                        ×{unit.count}
                      </Text>
                      <Text style={[styles.rowPoints, { color }]}>{unit.points * unit.count} pts</Text>
                    </View>
                  </TintedCard>
                );
              })}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, alignItems: "center" },
  box: { width: "100%", maxWidth: 720, gap: 12 },
  topRow: { flexDirection: "row" },
  loading: { gap: 12 },
  card: { padding: 22, gap: 8 },
  overline: { color: GOLD, fontWeight: "700", fontSize: 14 },
  title: { color: COLORS.heading, fontFamily: DISPLAY_FONT, fontSize: 32, lineHeight: 40 },
  muted: { color: COLORS.muted, fontSize: 14 },
  strong: { color: COLORS.text, fontWeight: "700" },
  points: { color: COLORS.heading, fontSize: 38, fontWeight: "800", marginTop: 10 },
  limit: { color: COLORS.faint, fontSize: 20, fontWeight: "700" },
  warning: { color: COLORS.danger, fontWeight: "700", marginTop: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignSelf: "flex-start",
  },
  primaryText: { color: "#0f1012", fontWeight: "800", fontSize: 15 },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondaryText: { color: GOLD, fontWeight: "700", fontSize: 15 },
  pressed: { opacity: 0.85 },
  errorTitle: { color: COLORS.text, fontFamily: HEADING_FONT, fontSize: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  rowInfo: { flex: 1, gap: 3 },
  rowName: { color: COLORS.text, fontFamily: HEADING_FONT, fontSize: 17 },
  rowRight: { alignItems: "flex-end" },
  rowCount: { fontWeight: "800", fontSize: 15 },
  rowPoints: { fontWeight: "800", fontSize: 18 },
});
