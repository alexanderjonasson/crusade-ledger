import React from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "./Icon";
import type { ArmyReport } from "../logic/armyRules";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, RULES } from "../theme/colors";

// Checklist of the army rules, with what to fix for each one that fails
export default function ArmyCheck({ report }: { report: ArmyReport }) {
  const status = report.battleReady
    ? "Battle-ready"
    : `${report.problemCount} ${report.problemCount === 1 ? "issue" : "issues"}`;

  return (
    <View accessibilityLabel="Army check">
      <View style={styles.header}>
        <Text style={styles.title}>Army check</Text>
        <Text
          style={[styles.status, { color: report.battleReady ? COLORS.ok : COLORS.warn }]}
          accessibilityLabel={`Army status: ${status}`}>
          {status}
        </Text>
      </View>

      {report.checks.map((check) => (
        <View key={check.id} style={styles.check}>
          <MaterialCommunityIcons
            name={check.passed ? "check" : "alert-circle-outline"}
            size={20}
            color={check.passed ? COLORS.ok : COLORS.warn}
          />
          <View style={styles.checkText}>
            <Text style={styles.checkTitle}>{check.title}</Text>
            {check.problems.map((problem) => (
              <Text key={problem} style={styles.problem}>
                {problem}
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 26,
    paddingBottom: 6,
    borderBottomWidth: 2,
    borderBottomColor: RULES.gold,
  },
  title: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 19 },
  status: { fontSize: 14, fontWeight: "700" },
  check: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: RULES.faint,
  },
  checkText: { flex: 1, gap: 2 },
  checkTitle: { color: COLORS.text, fontSize: 15 },
  problem: { color: COLORS.muted, fontSize: 13, lineHeight: 18 },
});
