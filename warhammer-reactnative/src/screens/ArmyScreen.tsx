import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ScrollView, useWindowDimensions } from "react-native";
import * as Clipboard from "expo-clipboard";
import MaterialCommunityIcons from "../components/Icon";
import { useArmy } from "../context/ArmyContext";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import FactionEmblem from "../components/FactionEmblem";
import ScreenBackground from "../components/ScreenBackground";
import TintedCard from "../components/TintedCard";
import SaveArmyPanel from "../components/SaveArmyPanel";
import ArmyCheck from "../components/ArmyCheck";
import { GOLD, getFactionColor } from "../theme/factions";
import { DISPLAY_FONT, HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import { POINT_LIMITS, formatArmyList, groupArmyUnits, isOverLimit } from "../logic/army";
import { checkArmy, maxCopies } from "../logic/armyRules";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Army">;

const CONTENT_MAX_WIDTH = 900;
// From this width the summary sits beside the units instead of above them
const WIDE_BREAKPOINT = 1100;
const WIDE_MAX_WIDTH = 1360;

export default function ArmyScreen({ navigation }: Props) {
  const {
    armyUnits,
    addUnit,
    removeUnit,
    clearArmy,
    totalPoints,
    pointLimit,
    setPointLimit,
    linkedArmy,
  } = useArmy();

  const [copied, setCopied] = useState(false);
  const wide = useWindowDimensions().width >= WIDE_BREAKPOINT;

  // Show "Copied!" for a moment after copying the list
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyList = async () => {
    await Clipboard.setStringAsync(formatArmyList(armyUnits, pointLimit));
    setCopied(true);
  };

  const groupedUnits = groupArmyUnits(armyUnits);
  const report = checkArmy(armyUnits, pointLimit);
  const overLimit = isOverLimit(totalPoints, pointLimit);
  const progress = pointLimit === null ? 0 : Math.min(totalPoints / pointLimit, 1);
  const pointsColor = overLimit ? COLORS.danger : COLORS.heading;

  const header = (
    <View style={styles.header}>
      <TintedCard color={overLimit ? COLORS.danger : GOLD} strength={0.16} style={styles.hero}>
        <View style={styles.heroTop}>
          <BackButton onPress={() => navigation.goBack()} />
          {armyUnits.length > 0 && (
            <View style={styles.heroActions}>
              <Pressable
                onPress={copyList}
                accessibilityRole="button"
                style={({ pressed }) => [styles.copyButton, pressed && { opacity: 0.8 }]}>
                <MaterialCommunityIcons
                  name={copied ? "check" : "content-copy"}
                  size={16}
                  color={GOLD}
                />
                <Text style={styles.copyText}>{copied ? "Copied!" : "Copy list"}</Text>
              </Pressable>
              <Pressable
                onPress={clearArmy}
                accessibilityRole="button"
                style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.8 }]}>
                <MaterialCommunityIcons name="trash-can-outline" size={16} color={COLORS.danger} />
                <Text style={styles.clearText}>Clear army</Text>
              </Pressable>
            </View>
          )}
        </View>

        <Text style={styles.title}>Army Builder</Text>
        <Text style={styles.subtitle}>
          {linkedArmy ? linkedArmy.name : "Your army, checked against the game size"}
        </Text>

        <View style={styles.totals}>
          <Text style={[styles.points, { color: pointsColor }]}>
            {totalPoints}
            {pointLimit !== null && <Text style={styles.limit}> / {pointLimit}</Text>}
            <Text style={styles.limit}> pts</Text>
          </Text>
          <Text style={styles.unitCount}>
            {armyUnits.length} {armyUnits.length === 1 ? "unit" : "units"} from {groupedUnits.length} {groupedUnits.length === 1 ? "datasheet" : "datasheets"}
          </Text>
        </View>

        {pointLimit !== null && (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress * 100}%`, backgroundColor: overLimit ? COLORS.danger : GOLD },
              ]}
            />
          </View>
        )}
        {overLimit && pointLimit !== null && (
          <Text style={styles.warning} accessibilityRole="alert">
            {totalPoints - pointLimit} pts over the {pointLimit} pt limit
          </Text>
        )}

        <View style={styles.limitRow}>
          <Text style={styles.limitLabel}>Game size</Text>
          <Chip label="No limit" selected={pointLimit === null} onPress={() => setPointLimit(null)} />
          {POINT_LIMITS.map((limit) => (
            <Chip
              key={limit}
              label={`${limit} pts`}
              selected={pointLimit === limit}
              onPress={() => setPointLimit(limit)}
            />
          ))}
        </View>

        {armyUnits.length > 0 && <ArmyCheck report={report} />}

        <SaveArmyPanel
          onLogin={() => navigation.navigate("Account")}
          onOpenAccount={() => navigation.navigate("Account")}
        />
      </TintedCard>
    </View>
  );

  const list = (
    <FlatList
      data={groupedUnits}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={wide ? undefined : header}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="sword-cross" size={48} color={withAlpha(GOLD, 0.5)} />
          <Text style={styles.emptyText}>No units added yet</Text>
          <Text style={styles.emptySub}>Pick a faction and add units to start building.</Text>
          <Pressable
            style={({ pressed }) => [styles.browseButton, pressed && { opacity: 0.85 }]}
            onPress={() => navigation.navigate("Factions")}>
            <Text style={styles.browseText}>Browse factions</Text>
          </Pressable>
        </View>
      }
      style={styles.list}
      contentContainerStyle={wide ? styles.listContentWide : styles.listContent}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => {
        const color = getFactionColor(item.faction);
        const { count, ...unit } = item;
        const tooMany = count > maxCopies(item);

        return (
          <TintedCard color={color} style={styles.row}>
            <FactionEmblem faction={item.faction} size={46} />

            <View style={styles.rowInfo}>
              <View style={styles.rowTitle} accessible accessibilityLabel={`${item.name}, ${count} ${count === 1 ? "copy" : "copies"}`}>
                <Text style={styles.rowName} numberOfLines={2}>
                  {item.name}
                </Text>
                {/* Plain font, so "x1" can't be read as the Roman numeral XI */}
                <Text style={[styles.rowCount, { color }]}>×{count}</Text>
              </View>
              <Text style={styles.rowMeta}>
                {item.faction}, {item.role}
              </Text>
              {tooMany && (
                <Text style={styles.rowWarning}>Max {maxCopies(item)} per army ({item.epicHero ? "Epic Hero" : "Rule of Three"})</Text>
              )}
            </View>

            <View style={styles.rowRight}>
              <Text style={[styles.rowPoints, { color }]}>{item.points * count} pts</Text>
              <View style={[styles.stepper, { borderColor: withAlpha(color, 0.5) }]}>
                <Pressable
                  onPress={() => removeUnit(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove one ${item.name}`}
                  style={({ pressed }) => [styles.stepButton, pressed && { opacity: 0.6 }]}>
                  <MaterialCommunityIcons name="minus" size={18} color={color} />
                </Pressable>
                <Text style={styles.stepCount}>{count}</Text>
                <Pressable
                  onPress={() => addUnit(unit)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add one ${item.name}`}
                  style={({ pressed }) => [styles.stepButton, pressed && { opacity: 0.6 }]}>
                  <MaterialCommunityIcons name="plus" size={18} color={color} />
                </Pressable>
              </View>
            </View>
          </TintedCard>
        );
      }}
    />
  );

  return (
    <View style={styles.container}>
      <ScreenBackground accent={overLimit ? COLORS.danger : GOLD} />
      {wide ? (
        <View style={styles.columns}>
          <ScrollView
            style={styles.sidebar}
            contentContainerStyle={styles.sidebarContent}
            showsVerticalScrollIndicator={false}>
            {header}
          </ScrollView>
          {list}
        </View>
      ) : (
        list
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  columns: {
    flex: 1,
    flexDirection: "row",
    width: "100%",
    maxWidth: WIDE_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 28,
    gap: 28,
  },
  sidebar: {
    width: 440,
    flexGrow: 0,
    flexShrink: 0,
  },
  sidebarContent: {
    paddingTop: 12,
    paddingBottom: 30,
  },
  listContentWide: {
    paddingTop: 12,
    paddingBottom: 30,
    gap: 12,
  },
  listContent: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    gap: 12,
  },
  header: {
    marginBottom: 6,
  },
  hero: {
    padding: 22,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: {
    color: COLORS.heading,
    fontFamily: DISPLAY_FONT,
    fontSize: 34,
    lineHeight: 42,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 2,
  },
  totals: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 18,
  },
  points: {
    fontSize: 40,
    fontWeight: "800",
  },
  limit: {
    color: COLORS.faint,
    fontSize: 20,
    fontWeight: "700",
  },
  unitCount: {
    color: COLORS.muted,
    fontSize: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  warning: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
  },
  limitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
  },
  limitLabel: {
    color: COLORS.faint,
    fontSize: 12,
    marginRight: 4,
  },
  heroActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
  },
  copyText: {
    color: GOLD,
    fontWeight: "700",
    fontSize: 13,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: withAlpha(COLORS.danger, 0.5),
  },
  clearText: {
    color: COLORS.danger,
    fontWeight: "700",
    fontSize: 13,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    color: COLORS.text,
    fontFamily: HEADING_FONT,
    fontSize: 17,
    lineHeight: 23,
  },
  rowTitle: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    columnGap: 8,
  },
  rowCount: {
    fontWeight: "800",
    fontSize: 16,
  },
  rowWarning: {
    color: "#f0b44c",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  rowMeta: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 4,
  },
  rowRight: {
    alignItems: "flex-end",
    gap: 8,
  },
  rowPoints: {
    fontSize: 20,
    fontWeight: "800",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 999,
  },
  stepButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  stepCount: {
    color: COLORS.text,
    fontWeight: "800",
    fontSize: 15,
    minWidth: 20,
    textAlign: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 8,
  },
  emptyText: {
    color: COLORS.text,
    fontFamily: HEADING_FONT,
    fontSize: 20,
    marginTop: 8,
  },
  emptySub: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: "center",
  },
  browseButton: {
    marginTop: 10,
    backgroundColor: GOLD,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  browseText: {
    color: "#0f1012",
    fontWeight: "800",
  },
});
