import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import axios from "axios";
import * as Clipboard from "expo-clipboard";
import { shareUrl } from "../config";
import { useAuth } from "../auth/AuthContext";
import { accountsApi, errorMessage, isUnauthorized } from "../auth/accountsApi";
import { useArmy } from "../context/ArmyContext";
import { GOLD } from "../theme/factions";
import { COLORS, withAlpha } from "../theme/colors";

type Props = {
  onLogin: () => void;
  onOpenAccount: () => void;
};

// Saves the current army to the user's account: a new army the first
// time, then updates to the same army after that.
export default function SaveArmyPanel({ onLogin, onOpenAccount }: Props) {
  const { user, token, logout } = useAuth();
  const { armyUnits, pointLimit, linkedArmy, setLinkedArmy } = useArmy();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    if (!linkCopied) return;
    const timer = setTimeout(() => setLinkCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [linkCopied]);

  // Show "Saved" for a moment after saving
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  if (!user || !token) {
    return (
      <View style={styles.panel}>
        <MaterialCommunityIcons name="content-save-outline" size={20} color={GOLD} />
        <Text style={styles.text}>Log in to save this army and open it on any device.</Text>
        <Pressable onPress={onLogin} accessibilityRole="button" style={styles.outlineButton}>
          <Text style={styles.outlineText}>Log in</Text>
        </Pressable>
      </View>
    );
  }

  const save = async (armyName: string) => {
    setSaving(true);
    setError(null);
    const input = { name: armyName, units: armyUnits, pointLimit };
    try {
      const result = linkedArmy
        ? await accountsApi.updateArmy(token, linkedArmy.id, input)
        : await accountsApi.createArmy(token, input);
      setLinkedArmy({ id: result.id, name: result.name });
      setNaming(false);
      setSaved(true);
    } catch (err) {
      if (isUnauthorized(err)) {
        await logout();
        setError("Your session has expired. Please log in again.");
      } else if (linkedArmy && axios.isAxiosError(err) && err.response?.status === 404) {
        // Deleted on another device: offer to save it as a new army instead
        setLinkedArmy(null);
        setName(linkedArmy.name);
        setNaming(true);
        setError("That army no longer exists. Save it as a new one.");
      } else {
        setError(errorMessage(err, "Could not save the army"));
      }
    } finally {
      setSaving(false);
    }
  };

  // Turns on the saved army's share link and copies it
  const share = async () => {
    if (!linkedArmy) return;
    setError(null);
    try {
      const { shareId } = await accountsApi.shareArmy(token, linkedArmy.id);
      await Clipboard.setStringAsync(shareUrl(shareId));
      setLinkCopied(true);
    } catch (err) {
      setError(errorMessage(err, "Could not create a share link"));
    }
  };

  const disabled = armyUnits.length === 0 || saving;

  return (
    <View style={styles.wrapper}>
      {naming ? (
        <View style={styles.panel}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Army name, e.g. Hive Fleet Kraken"
            placeholderTextColor="#6f6a60"
            accessibilityLabel="Army name"
            autoFocus
            maxLength={60}
            onSubmitEditing={() => save(name)}
            style={styles.input}
          />
          <Pressable
            onPress={() => save(name)}
            disabled={disabled}
            accessibilityRole="button"
            style={[styles.solidButton, disabled && styles.disabled]}>
            {saving ? <ActivityIndicator color="#0f1012" /> : <Text style={styles.solidText}>Save</Text>}
          </Pressable>
          <Pressable
            onPress={() => {
              setNaming(false);
              setError(null);
            }}
            accessibilityRole="button"
            style={styles.outlineButton}>
            <Text style={styles.outlineText}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.panel}>
          <MaterialCommunityIcons
            name={saved ? "check-circle-outline" : "content-save-outline"}
            size={20}
            color={GOLD}
          />
          <Text style={styles.text} numberOfLines={2}>
            {saved
              ? "Saved to your armies"
              : linkedArmy
                ? `Saved as “${linkedArmy.name}”`
                : "Not saved to your account yet"}
          </Text>
          <Pressable
            onPress={() => (linkedArmy ? save(linkedArmy.name) : setNaming(true))}
            disabled={disabled}
            accessibilityRole="button"
            style={[styles.solidButton, disabled && styles.disabled]}>
            {saving ? (
              <ActivityIndicator color="#0f1012" />
            ) : (
              <Text style={styles.solidText}>{linkedArmy ? "Save changes" : "Save to my armies"}</Text>
            )}
          </Pressable>
          {linkedArmy && (
            <Pressable
              onPress={share}
              accessibilityRole="button"
              accessibilityLabel="Share link"
              style={[styles.outlineButton, styles.iconButton]}>
              <MaterialCommunityIcons
                name={linkCopied ? "check" : "share-variant"}
                size={15}
                color={GOLD}
              />
              <Text style={styles.outlineText}>{linkCopied ? "Link copied!" : "Share link"}</Text>
            </Pressable>
          )}
          <Pressable onPress={onOpenAccount} accessibilityRole="button" style={styles.outlineButton}>
            <Text style={styles.outlineText}>My armies</Text>
          </Pressable>
        </View>
      )}
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: 18, gap: 8 },
  panel: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 16,
  },
  text: { flex: 1, minWidth: 160, color: COLORS.muted, fontSize: 14 },
  input: {
    flex: 1,
    minWidth: 200,
    backgroundColor: "rgba(15,16,18,0.7)",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.text,
    fontSize: 15,
  },
  solidButton: {
    backgroundColor: GOLD,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minWidth: 70,
    alignItems: "center",
  },
  solidText: { color: "#0f1012", fontWeight: "800", fontSize: 14 },
  outlineButton: {
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  outlineText: { color: GOLD, fontWeight: "700", fontSize: 14 },
  iconButton: { flexDirection: "row", alignItems: "center", gap: 6 },
  disabled: { opacity: 0.5 },
  error: { color: COLORS.danger, fontWeight: "700", fontSize: 13 },
});
