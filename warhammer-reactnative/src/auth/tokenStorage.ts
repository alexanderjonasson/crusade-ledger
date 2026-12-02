import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

// The login token is kept in the phone's encrypted keychain/keystore.
// Browsers have no such store, so the web app uses local storage.
const KEY = "warhammer-army-builder.token";
const useSecureStore = Platform.OS !== "web";

export async function getToken(): Promise<string | null> {
  try {
    return useSecureStore ? await SecureStore.getItemAsync(KEY) : await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  if (useSecureStore) await SecureStore.setItemAsync(KEY, token);
  else await AsyncStorage.setItem(KEY, token);
}

export async function clearToken(): Promise<void> {
  try {
    if (useSecureStore) await SecureStore.deleteItemAsync(KEY);
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // Nothing to clear
  }
}
