import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import MaterialCommunityIcons from "../components/Icon";
import AccountSettings from "../components/AccountSettings";
import BackButton from "../components/BackButton";
import ScreenBackground from "../components/ScreenBackground";
import Skeleton from "../components/Skeleton";
import TintedCard from "../components/TintedCard";
import { useAuth } from "../auth/AuthContext";
import { accountsApi, errorMessage, type DemoAccount, type SavedArmyRecord } from "../auth/accountsApi";
import { useArmy } from "../context/ArmyContext";
import * as Clipboard from "expo-clipboard";
import { shareUrl } from "../config";
import { GOLD } from "../theme/factions";
import { DISPLAY_FONT, HEADING_FONT } from "../theme/fonts";
import { COLORS, withAlpha } from "../theme/colors";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Account">;

export default function AccountScreen({ navigation }: Props) {
  const { user, restoring } = useAuth();

  return (
    <View style={styles.container}>
      <ScreenBackground />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.box}>
          <View style={styles.topRow}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>
          {user ? <MyArmies navigation={navigation} /> : restoring ? <Skeleton height={320} radius={16} /> : <SignIn />}
        </View>
      </ScrollView>
    </View>
  );
}

const DEMO_OPTIONS = [
  {
    account: "user",
    label: "Demo user",
    detail: "Build, save and share armies",
    icon: "account-outline",
  },
  {
    account: "admin",
    label: "Demo admin",
    detail: "Also manage units and see stats",
    icon: "shield-crown-outline",
  },
] as const satisfies readonly {
  account: DemoAccount;
  label: string;
  detail: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
}[];

// Log in / create account form, with one-press demo accounts below it
function SignIn() {
  const { login, register, loginAsDemo } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"form" | DemoAccount | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy("form");
    setError(null);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, displayName);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  };

  const demo = async (account: DemoAccount) => {
    setBusy(account);
    setError(null);
    try {
      await loginAsDemo(account);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  };

  return (
    <TintedCard color={GOLD} strength={0.14} style={styles.card}>
      <Text style={styles.title}>{mode === "login" ? "Welcome back" : "Create account"}</Text>
      <Text style={styles.subtitle}>Save your armies and open them on any device.</Text>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(["login", "register"] as const).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => {
              setMode(tab);
              setError(null);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === tab }}
            style={[styles.tab, mode === tab && styles.tabActive]}>
            <Text style={[styles.tabText, mode === tab && styles.tabTextActive]}>
              {tab === "login" ? "Log in" : "Create account"}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === "register" && (
        <Field label="Display name" value={displayName} onChangeText={setDisplayName} autoComplete="name" />
      )}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        onSubmitEditing={submit}
        hint={mode === "register" ? "At least 8 characters" : undefined}
      />

      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}

      <Pressable
        onPress={submit}
        disabled={busy !== null}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primaryButton, (pressed || busy) && styles.pressed]}>
        {busy === "form" ? (
          <ActivityIndicator color="#0f1012" />
        ) : (
          <Text style={styles.primaryText}>{mode === "login" ? "Log in" : "Create account"}</Text>
        )}
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.demoBox}>
        <Text style={styles.demoTitle}>Demo accounts</Text>
        <Text style={styles.demoText}>
          Try the app without signing up. The demo accounts are shared, and everything is reset every night.
        </Text>
        <View style={styles.demoRow}>
          {DEMO_OPTIONS.map((option) => (
            <Pressable
              key={option.account}
              onPress={() => demo(option.account)}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel={`Try as ${option.label.toLowerCase()}`}
              style={({ pressed }) => [styles.demoButton, (pressed || busy) && styles.pressed]}>
              {busy === option.account ? (
                <ActivityIndicator color={GOLD} />
              ) : (
                <>
                  <View style={styles.demoLabelRow}>
                    <MaterialCommunityIcons name={option.icon} size={18} color={GOLD} />
                    <Text style={styles.secondaryText}>{option.label}</Text>
                  </View>
                  <Text style={styles.demoDetail}>{option.detail}</Text>
                </>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={styles.note}>
        Passwords are hashed with bcrypt on the server and are never stored as plain text.
      </Text>
    </TintedCard>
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
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={COLORS.faint}
        style={styles.input}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

// The logged-in user's saved armies
function MyArmies({ navigation }: { navigation: Props["navigation"] }) {
  const { user, token, logout } = useAuth();
  const { openArmy, linkedArmy, setLinkedArmy, hasUnsavedArmy } = useArmy();
  const [armies, setArmies] = useState<SavedArmyRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  // The army that will replace the unsaved one if its button is pressed again
  const [confirmOpen, setConfirmOpen] = useState<string | null>(null);
  // The army whose share link was just copied, to show "Link copied!"
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedId) return;
    const timer = setTimeout(() => setCopiedId(null), 2500);
    return () => clearTimeout(timer);
  }, [copiedId]);

  const setShareId = (id: string, shareId: string | null) =>
    setArmies((prev) => prev?.map((army) => (army.id === id ? { ...army, shareId } : army)) ?? null);

  // Turns sharing on (if needed) and copies the link
  const share = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      const { shareId } = await accountsApi.shareArmy(token, id);
      setShareId(id, shareId);
      await Clipboard.setStringAsync(shareUrl(shareId));
      setCopiedId(id);
    } catch (err) {
      setError(errorMessage(err, "Could not create a share link"));
    }
  };

  const stopSharing = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      await accountsApi.unshareArmy(token, id);
      setShareId(id, null);
    } catch (err) {
      setError(errorMessage(err, "Could not stop sharing"));
    }
  };

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      setArmies(await accountsApi.listArmies(token));
    } catch (err) {
      setError(errorMessage(err, "Could not load your armies"));
    }
  }, [token]);

  // Reload whenever the screen comes back into view, e.g. after saving
  useEffect(() => {
    load();
    return navigation.addListener("focus", load);
  }, [navigation, load]);

  const open = (army: SavedArmyRecord) => {
    if (hasUnsavedArmy && confirmOpen !== army.id) {
      setConfirmOpen(army.id);
      return;
    }
    setConfirmOpen(null);
    openArmy(army);
    navigation.navigate("Army");
  };

  const remove = async (id: string) => {
    if (!token) return;
    if (confirmDelete !== id) {
      setConfirmDelete(id);
      return;
    }
    setConfirmDelete(null);
    try {
      await accountsApi.deleteArmy(token, id);
      setArmies((prev) => prev?.filter((army) => army.id !== id) ?? null);
      if (linkedArmy?.id === id) setLinkedArmy(null);
    } catch (err) {
      setError(errorMessage(err, "Could not delete the army"));
    }
  };

  return (
    <View style={styles.list}>
      <TintedCard color={GOLD} strength={0.14} style={styles.card}>
        <Text style={styles.title}>My Armies</Text>
        <View style={styles.signedInRow}>
          <Text style={styles.subtitle}>
            Signed in as <Text style={styles.strong}>{user?.displayName}</Text>
          </Text>
          <Pressable
            onPress={logout}
            accessibilityRole="button"
            accessibilityLabel="Log out"
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="logout" size={16} color={COLORS.muted} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>
      </TintedCard>

      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}

      {armies === null && !error && (
        <>
          <Skeleton height={96} radius={16} />
          <Skeleton height={96} radius={16} />
        </>
      )}

      {armies?.length === 0 && (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="sword-cross" size={40} color={withAlpha(GOLD, 0.5)} />
          <Text style={styles.emptyTitle}>No saved armies yet</Text>
          <Text style={styles.emptyText}>Build an army and press Save in the army builder.</Text>
        </View>
      )}

      {armies?.map((army) => {
        const isOpen = linkedArmy?.id === army.id;
        return (
          <TintedCard key={army.id} color={GOLD} strength={isOpen ? 0.2 : 0.08} style={styles.armyRow}>
            <View style={styles.armyInfo}>
              <View style={styles.armyTitleRow}>
                <Text style={styles.armyName} numberOfLines={1}>
                  {army.name}
                </Text>
                {isOpen && <Text style={styles.openBadge}>Open now</Text>}
              </View>
              <Text style={styles.armyMeta}>
                {army.totalPoints}
                {army.pointLimit !== null ? ` / ${army.pointLimit}` : ""} pts, {army.units.length} units
              </Text>
              <Text style={styles.armyDate}>Updated {new Date(army.updatedAt).toLocaleDateString()}</Text>
              {confirmOpen === army.id && (
                <Text style={styles.error} accessibilityRole="alert">
                  The army you are building has changes that aren&apos;t saved. Press Replace to open this one
                  instead.
                </Text>
              )}
              <View style={styles.shareRow}>
                <Pressable
                  onPress={() => share(army.id)}
                  accessibilityRole="button"
                  accessibilityLabel={army.shareId ? `Copy link to ${army.name}` : `Share ${army.name}`}
                  style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}>
                  <MaterialCommunityIcons
                    name={copiedId === army.id ? "check" : army.shareId ? "link-variant" : "share-variant"}
                    size={15}
                    color={GOLD}
                  />
                  <Text style={styles.shareText}>
                    {copiedId === army.id ? "Link copied!" : army.shareId ? "Copy link" : "Share link"}
                  </Text>
                </Pressable>
                {army.shareId && (
                  <Pressable
                    onPress={() => stopSharing(army.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Stop sharing ${army.name}`}
                    style={({ pressed }) => [styles.stopShareButton, pressed && styles.pressed]}>
                    <Text style={styles.stopShareText}>Stop sharing</Text>
                  </Pressable>
                )}
              </View>
            </View>
            <View style={styles.armyActions}>
              <Pressable
                onPress={() => open(army)}
                accessibilityRole="button"
                accessibilityLabel={
                  confirmOpen === army.id ? `Replace your unsaved army with ${army.name}` : `Open ${army.name}`
                }
                style={({ pressed }) => [styles.openButton, pressed && styles.pressed]}>
                <Text style={styles.openText}>{confirmOpen === army.id ? "Replace" : "Open"}</Text>
              </Pressable>
              <Pressable
                onPress={() => remove(army.id)}
                accessibilityRole="button"
                accessibilityLabel={confirmDelete === army.id ? `Confirm delete ${army.name}` : `Delete ${army.name}`}
                style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                <Text style={styles.deleteText}>{confirmDelete === army.id ? "Confirm" : "Delete"}</Text>
              </Pressable>
            </View>
          </TintedCard>
        );
      })}

      <AccountSettings armyCount={armies?.length ?? 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, alignItems: "center" },
  box: { width: "100%", maxWidth: 560, gap: 16 },
  topRow: { flexDirection: "row" },
  card: { padding: 24, gap: 14 },
  title: { color: COLORS.heading, fontFamily: DISPLAY_FONT, fontSize: 30, lineHeight: 38 },
  subtitle: { color: COLORS.muted, fontSize: 15 },
  strong: { color: COLORS.text, fontWeight: "700" },
  tabs: {
    flexDirection: "row",
    backgroundColor: "rgba(15,16,18,0.6)",
    borderRadius: 10,
    padding: 4,
    marginTop: 4,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: "center" },
  tabActive: { backgroundColor: withAlpha(GOLD, 0.18) },
  tabText: { color: COLORS.faint, fontWeight: "700" },
  tabTextActive: { color: GOLD },
  field: { gap: 6 },
  label: { color: COLORS.faint, fontSize: 12 },
  input: {
    backgroundColor: "rgba(15,16,18,0.7)",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 15,
  },
  hint: { color: COLORS.faint, fontSize: 12 },
  error: { color: COLORS.danger, fontWeight: "700", fontSize: 14 },
  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryText: { color: "#0f1012", fontWeight: "800", fontSize: 15 },
  pressed: { opacity: 0.8 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { color: COLORS.faint, fontSize: 13 },
  secondaryButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 10,
    paddingVertical: 12,
  },
  secondaryText: { color: GOLD, fontWeight: "800", fontSize: 15 },
  demoBox: {
    gap: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: withAlpha(GOLD, 0.06),
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.22),
  },
  demoTitle: { color: COLORS.heading, fontFamily: HEADING_FONT, fontSize: 15 },
  demoText: { color: COLORS.muted, fontSize: 13, lineHeight: 18 },
  demoRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  demoButton: {
    flexGrow: 1,
    flexBasis: 180,
    minHeight: 64,
    justifyContent: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  demoLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  demoDetail: { color: COLORS.muted, fontSize: 12 },
  note: { color: COLORS.faint, fontSize: 12, textAlign: "center" },
  list: { gap: 12 },
  signedInRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  logoutText: { color: COLORS.muted, fontWeight: "700", fontSize: 13 },
  empty: { alignItems: "center", gap: 6, paddingVertical: 32 },
  emptyTitle: { color: COLORS.text, fontFamily: HEADING_FONT, fontSize: 19, marginTop: 6 },
  emptyText: { color: COLORS.muted, fontSize: 14, textAlign: "center" },
  armyRow: { padding: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  armyInfo: { flex: 1, gap: 3 },
  armyTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  armyName: { color: COLORS.text, fontFamily: HEADING_FONT, fontSize: 18, flexShrink: 1 },
  openBadge: {
    color: GOLD,
    fontSize: 11,
    fontWeight: "800",
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.5),
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: "hidden",
  },
  armyMeta: { color: COLORS.muted, fontSize: 14 },
  armyDate: { color: COLORS.faint, fontSize: 12 },
  armyActions: { gap: 8 },
  shareRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: withAlpha(GOLD, 0.4),
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  shareText: { color: GOLD, fontWeight: "700", fontSize: 13 },
  stopShareButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stopShareText: { color: COLORS.muted, fontWeight: "700", fontSize: 13 },
  openButton: { backgroundColor: GOLD, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8, alignItems: "center" },
  openText: { color: "#0f1012", fontWeight: "800" },
  deleteButton: {
    borderWidth: 1,
    borderColor: withAlpha(COLORS.danger, 0.5),
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
  },
  deleteText: { color: COLORS.danger, fontWeight: "700" },
});
