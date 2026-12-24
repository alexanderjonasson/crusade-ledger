import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useArmy } from "../context/ArmyContext";
import ArmyCheck from "../components/ArmyCheck";
import FactionEmblem from "../components/FactionEmblem";
import PageTitle from "../components/PageTitle";
import Points from "../components/Points";
import SaveArmyPanel from "../components/SaveArmyPanel";
import ScreenBackground from "../components/ScreenBackground";
import SectionHeader from "../components/SectionHeader";
import Tab from "../components/Tab";
import UnitStepper from "../components/UnitStepper";
import { GOLD } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, RULES } from "../theme/colors";
import { POINT_LIMITS, formatArmyList, groupArmyUnits, isOverLimit, roleRank } from "../logic/army";
import { checkArmy, maxCopies } from "../logic/armyRules";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Army">;

const CONTENT_MAX_WIDTH = 900;
// From this width the summary sits beside the units instead of above them
const WIDE_BREAKPOINT = 1100;
const WIDE_MAX_WIDTH = 1240;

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
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;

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

  const groupedUnits = groupArmyUnits(armyUnits).sort((a, b) => roleRank(a.role) - roleRank(b.role));
  const report = checkArmy(armyUnits, pointLimit);
  const overLimit = isOverLimit(totalPoints, pointLimit);
  const progress = pointLimit === null ? 0 : Math.min(totalPoints / pointLimit, 1);

  const title = (
    <PageTitle
      title="Army Builder"
      subtitle={linkedArmy ? linkedArmy.name : "Your army, checked against the game size"}
      onBack={() => navigation.goBack()}
    />
  );

  const summary = (
    <View>
      <Text style={[styles.points, overLimit && { color: COLORS.danger }]}>
        {totalPoints}
        <Text style={styles.limit}>{pointLimit !== null && ` / ${pointLimit}`} pts</Text>
      </Text>
      {/* The gold line under the points fills up towards the limit */}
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
        {POINT_LIMITS.map((limit) => (
          <Tab
            key={limit}
            label={String(limit)}
            accessibilityLabel={`${limit} pts`}
            selected={pointLimit === limit}
            onPress={() => setPointLimit(limit)}
          />
        ))}
        <Tab label="No limit" selected={pointLimit === null} onPress={() => setPointLimit(null)} />
      </View>

      {armyUnits.length > 0 && <ArmyCheck report={report} />}

      <SaveArmyPanel
        onLogin={() => navigation.navigate("Account")}
        onOpenAccount={() => navigation.navigate("Account")}
      />
    </View>
  );

  const list = (
    <View>
      <View style={styles.listHeader}>
        <SectionHeader title={`${armyUnits.length} ${armyUnits.length === 1 ? "unit" : "units"}`}>
          {armyUnits.length > 0 && (
            <>
              <Pressable onPress={copyList} accessibilityRole="button" style={styles.action}>
                <Text style={styles.actionText}>{copied ? "Copied!" : "Copy list"}</Text>
              </Pressable>
              <Pressable onPress={clearArmy} accessibilityRole="button" style={styles.action}>
                <Text style={[styles.actionText, { color: COLORS.danger }]}>Clear army</Text>
              </Pressable>
            </>
          )}
        </SectionHeader>
      </View>

      {groupedUnits.map(({ count, ...unit }) => (
        <View key={unit.id} style={styles.row}>
          {width > 700 && <FactionEmblem faction={unit.faction} size={40} />}
          <View style={styles.rowInfo}>
            <Text
              style={styles.rowName}
              accessibilityLabel={`${unit.name}, ${count} ${count === 1 ? "copy" : "copies"}`}>
              {unit.name}
            </Text>
            <Text style={styles.rowMeta}>
              {unit.faction}, {unit.role}
            </Text>
            {count > maxCopies(unit) && (
              <Text style={styles.rowWarning}>
                Max {maxCopies(unit)} per army ({unit.epicHero ? "Epic Hero" : "Rule of Three"})
              </Text>
            )}
          </View>
          <Points value={unit.points * count} note={count > 1 ? `${count} × ${unit.points}` : "pts"} />
          <UnitStepper
            name={unit.name}
            count={count}
            onAdd={() => addUnit(unit)}
            onRemove={() => removeUnit(unit.id)}
          />
        </View>
      ))}

      {armyUnits.length > 0 ? (
        <View style={styles.total}>
          <Text style={styles.totalLabel}>Total</Text>
          <Points value={totalPoints} />
          <View style={styles.totalEnd} />
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No units added yet</Text>
          <Text style={styles.emptySub}>Pick a faction and add units to start building.</Text>
          <Pressable
            style={({ pressed }) => [styles.browseButton, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            onPress={() => navigation.navigate("Factions")}>
            <Text style={styles.browseText}>Browse factions</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScreenBackground accent={overLimit ? COLORS.danger : GOLD} />
      {wide ? (
        <View style={styles.page}>
          {title}
          {/* Each column scrolls by itself, so the points stay in view beside a long army */}
          <View style={styles.columns}>
            <ScrollView
              style={styles.sidebar}
              contentContainerStyle={styles.columnContent}
              showsVerticalScrollIndicator={false}>
              {summary}
            </ScrollView>
            <ScrollView contentContainerStyle={styles.columnContent} showsVerticalScrollIndicator={false}>
              {list}
            </ScrollView>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {title}
          {summary}
          <View style={styles.listNarrow}>{list}</View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: WIDE_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  columns: {
    flex: 1,
    flexDirection: "row",
    gap: 56,
  },
  sidebar: {
    width: 400,
    flexGrow: 0,
    flexShrink: 0,
  },
  columnContent: {
    paddingBottom: 48,
  },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 48,
  },
  listNarrow: {
    marginTop: 34,
  },
  points: {
    color: COLORS.heading,
    fontSize: 44,
    lineHeight: 52,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  limit: {
    color: COLORS.faint,
    fontSize: 20,
    fontWeight: "600",
  },
  progressTrack: {
    height: 4,
    backgroundColor: RULES.goldFaint,
    marginTop: 12,
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
  },
  warning: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: "700",
  },
  limitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 18,
    borderBottomWidth: 1,
    borderBottomColor: RULES.faint,
  },
  limitLabel: {
    color: COLORS.faint,
    fontSize: 13,
  },
  listHeader: {
    minHeight: 52,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderBottomColor: RULES.gold,
  },
  action: {
    minHeight: 44,
    justifyContent: "center",
  },
  actionText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 76,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: RULES.faint,
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    color: COLORS.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "700",
  },
  rowMeta: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 2,
  },
  rowWarning: {
    color: COLORS.warn,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  total: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    marginTop: -1,
    borderTopWidth: 2,
    borderTopColor: RULES.gold,
  },
  totalLabel: {
    flex: 1,
    color: COLORS.heading,
    fontFamily: HEADING_FONT,
    fontSize: 18,
  },
  // As wide as the stepper in the rows above
  totalEnd: {
    width: 124,
  },
  emptyState: {
    alignItems: "flex-start",
    paddingVertical: 28,
    gap: 8,
  },
  emptyText: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "700",
  },
  emptySub: {
    color: COLORS.muted,
    fontSize: 14,
  },
  browseButton: {
    marginTop: 10,
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: GOLD,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  browseText: {
    color: "#0f1012",
    fontWeight: "800",
  },
});
