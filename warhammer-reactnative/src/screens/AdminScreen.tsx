import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import axios from "axios";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AdminStatsPanel from "../components/AdminStatsPanel";
import BackButton from "../components/BackButton";
import Chip from "../components/Chip";
import FactionEmblem from "../components/FactionEmblem";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import TintedCard from "../components/TintedCard";
import { useAuth } from "../auth/AuthContext";
import { accountsApi, errorMessage, type UnitInput } from "../auth/accountsApi";
import { API_URL } from "../config";
import { EMPTY_FILTER, UNIT_ROLES, filterUnits, uniqueValues } from "../logic/army";
import { GOLD, getFactionColor } from "../theme/factions";
import { DISPLAY_FONT, HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, Unit } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Admin">;

// The form's text fields; converted to a UnitInput on save
type Draft = {
  name: string;
  faction: string;
  role: string;
  points: string;
  keywords: string;
  storeUrl: string;
};

const EMPTY_DRAFT: Draft = { name: "", faction: "", role: "", points: "", keywords: "", storeUrl: "" };

function toDraft(unit: Unit): Draft {
  return {
    name: unit.name,
    faction: unit.faction,
    role: unit.role,
    points: String(unit.points),
    keywords: unit.keywords.join(", "),
    storeUrl: unit.storeUrl ?? "",
  };
}

function toInput(draft: Draft): UnitInput {
  return {
    name: draft.name.trim(),
    faction: draft.faction.trim(),
    role: draft.role,
    // Not-a-number goes to the API as-is, which explains the problem
    points: draft.points.trim() === "" ? NaN : Number(draft.points),
    keywords: draft.keywords
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean),
    storeUrl: draft.storeUrl.trim(),
  };
}

export default function AdminScreen({ navigation }: Props) {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "admin";

  const [units, setUnits] = useState<Unit[] | null>(null);
  const [query, setQuery] = useState("");
  // null: no form open; "new": adding a unit; otherwise the id being edited
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await axios.get<Unit[]>(`${API_URL}/api/units`, { timeout: 60000 });
      setUnits(res.data);
    } catch {
      setMessage({ kind: "error", text: "Could not load units" });
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const factions = useMemo(() => (units ? uniqueValues(units, "faction") : []), [units]);
  const visible = useMemo(
    () => (units ? filterUnits(units, { ...EMPTY_FILTER, query }) : []),
    [units, query],
  );

  if (!isAdmin || !token) {
    return (
      <View style={styles.container}>
        <ScreenBackground />
        <View style={styles.content}>
          <View style={styles.box}>
            <View style={styles.topRow}>
              <BackButton onPress={() => navigation.goBack()} />
            </View>
            <TintedCard color={COLORS.danger} style={styles.card}>
              <MaterialCommunityIcons name="shield-lock-outline" size={36} color={COLORS.danger} />
              <Text style={styles.title}>Admins only</Text>
              <Text style={styles.muted}>Log in with an admin account to manage units.</Text>
            </TintedCard>
          </View>
        </View>
      </View>
    );
  }

  const openForm = (unit?: Unit) => {
    setEditing(unit ? unit._id : "new");
    setDraft(unit ? toDraft(unit) : EMPTY_DRAFT);
    setMessage(null);
  };

  const closeForm = () => {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const input = toInput(draft);
      if (editing === "new") {
        const created = await accountsApi.createUnit(token, input);
        setUnits((prev) => [...(prev ?? []), created]);
        setMessage({ kind: "success", text: `Added ${created.name}` });
      } else if (editing) {
        const updated = await accountsApi.updateUnit(token, editing, input);
        setUnits((prev) => prev?.map((unit) => (unit._id === updated._id ? updated : unit)) ?? null);
        setMessage({ kind: "success", text: `Saved ${updated.name}` });
      }
      closeForm();
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err, "Could not save the unit") });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (unit: Unit) => {
    if (confirmDelete !== unit._id) {
      setConfirmDelete(unit._id);
      return;
    }
    setConfirmDelete(null);
    try {
      await accountsApi.deleteUnit(token, unit._id);
      setUnits((prev) => prev?.filter((u) => u._id !== unit._id) ?? null);
      setMessage({ kind: "success", text: `Deleted ${unit.name}` });
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err, "Could not delete the unit") });
    }
  };

  const set = (field: keyof Draft) => (value: string) => setDraft((prev) => ({ ...prev, [field]: value }));

  return (
    <View style={styles.container}>
      <ScreenBackground />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.box}>
          <View style={styles.topRow}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>

          <TintedCard color={GOLD} strength={0.16} style={styles.card}>
            <Text style={styles.overline}>ADMIN</Text>
            <Text style={styles.title}>Manage Units</Text>
            <Text style={styles.muted}>
              See how the app is used, and add, edit or delete units. Unit changes are live for everyone
              straight away, and the list is reset to the original units every night.
            </Text>
            {!editing && (
              <Pressable
                onPress={() => openForm()}
                accessibilityRole="button"
                accessibilityLabel="New unit"
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <MaterialCommunityIcons name="plus" size={18} color="#0f1012" />
                <Text style={styles.primaryText}>New unit</Text>
              </Pressable>
            )}
          </TintedCard>

          <Text style={styles.sectionTitle}>Overview</Text>
          <AdminStatsPanel token={token} />

          <Text style={styles.sectionTitle}>Units</Text>

          {message && (
            <Text
              style={message.kind === "error" ? styles.error : styles.success}
              accessibilityRole={message.kind === "error" ? "alert" : "text"}>
              {message.text}
            </Text>
          )}

          {editing && (
            <TintedCard color={draft.faction ? getFactionColor(draft.faction) : GOLD} style={styles.card}>
              <Text style={styles.formTitle}>{editing === "new" ? "New unit" : `Edit ${draft.name}`}</Text>

              <Field label="Name" value={draft.name} onChangeText={set("name")} />

              <Field label="Faction" value={draft.faction} onChangeText={set("faction")} />
              <View style={styles.chips}>
                {factions.map((faction) => (
                  <Chip
                    key={faction}
                    label={faction}
                    color={getFactionColor(faction)}
                    selected={draft.faction === faction}
                    onPress={() => set("faction")(faction)}
                  />
                ))}
              </View>

              <Text style={styles.label}>Role</Text>
              <View style={styles.chips}>
                {UNIT_ROLES.map((role) => (
                  <Chip key={role} label={role} selected={draft.role === role} onPress={() => set("role")(role)} />
                ))}
              </View>

              <Field label="Points" value={draft.points} onChangeText={set("points")} keyboardType="number-pad" />
              <Field
                label="Keywords"
                value={draft.keywords}
                onChangeText={set("keywords")}
                hint="Separate with commas, e.g. Infantry, Psyker"
              />
              <Field
                label="Store link (optional)"
                value={draft.storeUrl}
                onChangeText={set("storeUrl")}
                hint="A link to the unit on www.warhammer.com"
              />

              <View style={styles.formActions}>
                <Pressable
                  onPress={save}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Save unit"
                  style={({ pressed }) => [styles.primaryButton, (pressed || saving) && styles.pressed]}>
                  {saving ? <ActivityIndicator color="#0f1012" /> : <Text style={styles.primaryText}>Save unit</Text>}
                </Pressable>
                <Pressable onPress={closeForm} accessibilityRole="button" style={styles.secondaryButton}>
                  <Text style={styles.secondaryText}>Cancel</Text>
                </Pressable>
              </View>
            </TintedCard>
          )}

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search units..."
            placeholderTextColor="#6f6a60"
            accessibilityLabel="Search units"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          {units && <Text style={styles.count}>{visible.length} of {units.length} units</Text>}

          {!units && (
            <>
              <Skeleton height={70} radius={14} />
              <Skeleton height={70} radius={14} />
              <Skeleton height={70} radius={14} />
            </>
          )}

          {visible.map((unit) => (
            <TintedCard key={unit._id} color={getFactionColor(unit.faction)} strength={0.08} style={styles.row}>
              <FactionEmblem faction={unit.faction} size={38} />
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{unit.name}</Text>
                <Text style={styles.muted}>
                  {unit.faction} · {unit.role} · {unit.points} pts
                </Text>
              </View>
              <Pressable
                onPress={() => openForm(unit)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${unit.name}`}
                style={styles.smallButton}>
                <Text style={styles.smallText}>Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => remove(unit)}
                accessibilityRole="button"
                accessibilityLabel={confirmDelete === unit._id ? `Confirm delete ${unit.name}` : `Delete ${unit.name}`}
                style={styles.smallDanger}>
                <Text style={styles.dangerText}>{confirmDelete === unit._id ? "Confirm" : "Delete"}</Text>
              </Pressable>
            </TintedCard>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

type FieldProps = React.ComponentProps<typeof TextInput> & { label: string; hint?: string };

function Field({ label, hint, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        autoCorrect={false}
        placeholderTextColor="#6f6a60"
        style={styles.input}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, alignItems: "center" },
  box: { width: "100%", maxWidth: 820, gap: 12 },
  topRow: { flexDirection: "row" },
  card: { padding: 22, gap: 10 },
  overline: { color: GOLD, fontWeight: "800", letterSpacing: 3, fontSize: 12 },
  title: { color: COLORS.heading, fontFamily: DISPLAY_FONT, fontSize: 30, lineHeight: 38 },
  sectionTitle: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 20, marginTop: 8 },
  formTitle: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 22 },
  muted: { color: COLORS.muted, fontSize: 14 },
  label: { color: COLORS.faint, fontSize: 12, textTransform: "uppercase", letterSpacing: 1 },
  hint: { color: COLORS.faint, fontSize: 12 },
  field: { gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  input: {
    backgroundColor: "rgba(15,16,18,0.7)",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 15,
  },
  count: { color: COLORS.faint, fontSize: 12 },
  formActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginTop: 6,
  },
  primaryText: { color: "#0f1012", fontWeight: "800", fontSize: 15 },
  secondaryButton: {
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 6,
  },
  secondaryText: { color: GOLD, fontWeight: "700", fontSize: 15 },
  pressed: { opacity: 0.8 },
  error: { color: COLORS.danger, fontWeight: "700" },
  success: { color: "#7bd88f", fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { color: COLORS.text, fontFamily: HEADING_FONT, fontSize: 16 },
  smallButton: {
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  smallText: { color: GOLD, fontWeight: "700" },
  smallDanger: {
    borderWidth: 1,
    borderColor: withAlpha(COLORS.danger, 0.5),
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dangerText: { color: COLORS.danger, fontWeight: "700" },
});
