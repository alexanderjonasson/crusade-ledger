import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Skeleton from "./Skeleton";
import TintedCard from "./TintedCard";
import { accountsApi, errorMessage, type AdminStats } from "../auth/accountsApi";
import { GOLD, getFactionColor } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

// Totals and favourites across every saved army, for the admin page
export default function AdminStatsPanel({ token }: { token: string }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    accountsApi
      .adminStats(token)
      .then((result) => !cancelled && setStats(result))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load the statistics")));
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (error) {
    return (
      <Text style={styles.error} accessibilityRole="alert">
        {error}
      </Text>
    );
  }

  if (!stats) {
    return (
      <View style={styles.tiles}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.tileSlot}>
            <Skeleton height={92} radius={14} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.panel} accessibilityLabel="Statistics">
      <View style={styles.tiles}>
        <Tile
          icon="account-group-outline"
          label="Users"
          value={stats.users}
          detail={`+${stats.newUsersThisWeek} this week`}
        />
        <Tile icon="shield-sword-outline" label="Saved armies" value={stats.armies} />
        <Tile icon="link-variant" label="Shared armies" value={stats.sharedArmies} />
        <Tile
          icon="scale-balance"
          label="Average army"
          value={`${stats.averageArmyPoints} pts`}
          detail={`Largest ${stats.largestArmyPoints} pts`}
        />
      </View>

      <View style={styles.lists}>
        <Ranking
          title="Most picked units"
          empty="No units in saved armies yet"
          rows={stats.topUnits.map((unit) => ({
            key: `${unit.faction}/${unit.name}`,
            label: unit.name,
            detail: unit.faction,
            count: unit.count,
            color: getFactionColor(unit.faction),
          }))}
        />
        <Ranking
          title="Most picked factions"
          empty="No saved armies yet"
          rows={stats.topFactions.map((faction) => ({
            key: faction.name,
            label: faction.name,
            count: faction.count,
            color: getFactionColor(faction.name),
          }))}
        />
      </View>
    </View>
  );
}

function Tile({ icon, label, value, detail }: { icon: IconName; label: string; value: number | string; detail?: string }) {
  return (
    <View style={styles.tileSlot}>
      <TintedCard color={GOLD} strength={0.08} style={styles.tile}>
        <View style={styles.tileHead}>
          <MaterialCommunityIcons name={icon} size={16} color={GOLD} />
          <Text style={styles.tileLabel}>{label}</Text>
        </View>
        <Text style={styles.tileValue} accessibilityLabel={`${label}: ${value}`}>
          {value}
        </Text>
        {detail && <Text style={styles.tileDetail}>{detail}</Text>}
      </TintedCard>
    </View>
  );
}

type RankingRow = { key: string; label: string; detail?: string; count: number; color: string };

function Ranking({ title, empty, rows }: { title: string; empty: string; rows: RankingRow[] }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <TintedCard color={GOLD} strength={0.06} style={styles.ranking}>
      <Text style={styles.rankingTitle}>{title}</Text>
      {rows.length === 0 && <Text style={styles.tileDetail}>{empty}</Text>}
      {rows.map((row, i) => (
        <View key={row.key} style={styles.rankRow}>
          <View style={styles.rankText}>
            <Text style={styles.rankLabel} numberOfLines={1}>
              {i + 1}. {row.label}
              {row.detail ? <Text style={styles.rankDetail}>, {row.detail}</Text> : null}
            </Text>
            {/* "×" is read out as "times" or "multiplication sign", so say it in words */}
            <Text style={styles.rankCount} accessibilityLabel={`picked ${row.count} times`}>
              ×{row.count}
            </Text>
          </View>
          <View style={styles.barTrack}>
            <View
              style={[styles.bar, { width: `${(row.count / max) * 100}%`, backgroundColor: row.color }]}
            />
          </View>
        </View>
      ))}
    </TintedCard>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tileSlot: { flexGrow: 1, flexBasis: 160 },
  tile: { padding: 14, gap: 4 },
  tileHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  tileLabel: { color: COLORS.muted, fontSize: 12 },
  tileValue: { color: COLORS.heading, fontSize: 26, fontWeight: "800" },
  tileDetail: { color: COLORS.faint, fontSize: 12 },
  lists: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  ranking: { flexGrow: 1, flexBasis: 300, padding: 16, gap: 10 },
  rankingTitle: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 16 },
  rankRow: { gap: 5 },
  rankText: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  rankLabel: { flex: 1, color: COLORS.text, fontSize: 14, fontWeight: "600" },
  rankDetail: { color: COLORS.faint, fontWeight: "400" },
  rankCount: { color: GOLD, fontSize: 14, fontWeight: "800" },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: withAlpha("#ffffff", 0.06), overflow: "hidden" },
  bar: { height: 6, borderRadius: 3 },
  error: { color: COLORS.danger, fontWeight: "700" },
});
