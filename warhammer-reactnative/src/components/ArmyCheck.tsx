import React from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ArmyReport } from "../logic/armyRules";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";

const OK = "#7bd88f";
const WARN = "#f0b44c";

// Checklist of the army rules, with what to fix for each one that fails
export default function ArmyCheck({ report }: { report: ArmyReport }) {
  const status = report.battleReady
    ? { text: "Battle-ready", color: OK, icon: "shield-check" as const }
    : { text: `${report.problemCount} ${report.problemCount === 1 ? "issue" : "issues"}`, color: WARN, icon: "alert" as const };

  return (
    <View style={styles.box} accessibilityLabel="Army check">
      <View style={styles.header}>
        <Text style={styles.title}>Army check</Text>
        <View
          style={[styles.status, { backgroundColor: withAlpha(status.color, 0.14), borderColor: withAlpha(status.color, 0.5) }]}
          accessible
          accessibilityLabel={`Army status: ${status.text}`}>
          <MaterialCommunityIcons name={status.icon} size={14} color={status.color} />
          <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
        </View>
      </View>

      <View style={styles.checks}>
        {report.checks.map((check) => (
          <View key={check.id} style={styles.check}>
            <MaterialCommunityIcons
              name={check.passed ? "check-circle-outline" : "alert-circle-outline"}
              size={18}
              color={check.passed ? OK : WARN}
            />
            <View style={styles.checkText}>
              <Text style={[styles.checkTitle, !check.passed && { color: WARN }]}>{check.title}</Text>
              {check.problems.map((problem) => (
                <Text key={problem} style={styles.problem}>
                  {problem}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: 18,
    padding: 14,
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "rgba(15,16,18,0.45)",
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 16 },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontSize: 12, fontWeight: "800" },
  checks: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  check: { flexDirection: "row", gap: 8, flexGrow: 1, flexBasis: 190 },
  checkText: { flex: 1, gap: 2 },
  checkTitle: { color: COLORS.text, fontSize: 14, fontWeight: "600" },
  problem: { color: COLORS.muted, fontSize: 12, lineHeight: 17 },
});
