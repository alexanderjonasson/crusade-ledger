import React, { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import TintedCard from "./TintedCard";
import { useAuth } from "../auth/AuthContext";
import { errorMessage } from "../auth/accountsApi";
import { useArmy } from "../context/ArmyContext";
import { GOLD } from "../theme/factions";
import { HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";

type Message = { kind: "error" | "success"; text: string } | null;

// Change password and delete account, folded away below the saved armies
export default function AccountSettings({ armyCount }: { armyCount: number }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <TintedCard color={GOLD} strength={0.06} style={styles.card}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel="Account settings"
        accessibilityState={{ expanded: open }}
        style={styles.toggle}>
        <MaterialCommunityIcons name="cog-outline" size={18} color={COLORS.muted} />
        <Text style={styles.toggleText}>Account settings</Text>
        <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={20} color={COLORS.muted} />
      </Pressable>

      {open &&
        (user?.isDemo ? (
          <Text style={styles.muted}>
            This is a shared demo account, so its password can&apos;t be changed and it can&apos;t be
            deleted. Create your own account to try these.
          </Text>
        ) : (
          <>
            <ChangePassword />
            <View style={styles.divider} />
            <DeleteAccount armyCount={armyCount} />
          </>
        ))}
    </TintedCard>
  );
}

function ChangePassword() {
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setMessage({ kind: "success", text: "Password changed" });
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err, "Could not change the password") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Change password</Text>
      <PasswordField label="Current password" value={current} onChangeText={setCurrent} autoComplete="current-password" />
      <PasswordField
        label="New password"
        value={next}
        onChangeText={setNext}
        autoComplete="new-password"
        hint="At least 8 characters"
      />
      <Feedback message={message} />
      <Pressable
        onPress={submit}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Change password"
        style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}>
        {busy ? <ActivityIndicator color={GOLD} /> : <Text style={styles.buttonText}>Change password</Text>}
      </Pressable>
    </View>
  );
}

function DeleteAccount({ armyCount }: { armyCount: number }) {
  const { deleteAccount } = useAuth();
  const { setLinkedArmy } = useArmy();
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const armies = armyCount === 1 ? "1 saved army" : `all ${armyCount} saved armies`;

  const submit = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await deleteAccount(password);
      // The army on screen no longer belongs to a saved army
      setLinkedArmy(null);
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err, "Could not delete the account") });
      setConfirming(false);
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: COLORS.danger }]}>Delete account</Text>
      <Text style={styles.muted}>
        Deletes your account and {armies}. Their share links stop working. This can&apos;t be undone.
      </Text>
      <PasswordField
        label="Password to confirm"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setConfirming(false);
        }}
        autoComplete="current-password"
      />
      <Feedback message={message} />
      <Pressable
        onPress={submit}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={confirming ? "Yes, delete my account" : "Delete my account"}
        style={({ pressed }) => [styles.dangerButton, confirming && styles.dangerButtonArmed, (pressed || busy) && styles.pressed]}>
        {busy ? (
          <ActivityIndicator color={COLORS.danger} />
        ) : (
          <Text style={[styles.dangerText, confirming && styles.dangerTextArmed]}>
            {confirming ? "Yes, delete my account" : "Delete my account"}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

type PasswordFieldProps = React.ComponentProps<typeof TextInput> & { label: string; hint?: string };

function PasswordField({ label, hint, ...input }: PasswordFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        secureTextEntry
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

function Feedback({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <Text
      style={message.kind === "error" ? styles.error : styles.success}
      accessibilityRole={message.kind === "error" ? "alert" : "text"}>
      {message.text}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 8 },
  toggleText: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: "700" },
  section: { gap: 10, maxWidth: 420 },
  sectionTitle: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 16 },
  muted: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  divider: { height: 1, backgroundColor: COLORS.border },
  field: { gap: 6 },
  label: { color: COLORS.faint, fontSize: 12, textTransform: "uppercase", letterSpacing: 1 },
  hint: { color: COLORS.faint, fontSize: 12 },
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
  button: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  buttonText: { color: GOLD, fontWeight: "800", fontSize: 14 },
  dangerButton: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: withAlpha(COLORS.danger, 0.5),
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dangerButtonArmed: { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  dangerText: { color: COLORS.danger, fontWeight: "800", fontSize: 14 },
  dangerTextArmed: { color: "#0f1012" },
  pressed: { opacity: 0.8 },
  error: { color: COLORS.danger, fontWeight: "700" },
  success: { color: "#7bd88f", fontWeight: "700" },
});
