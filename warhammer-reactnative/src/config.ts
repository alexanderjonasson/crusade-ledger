import { Platform } from "react-native";

// API base URL. Set EXPO_PUBLIC_API_URL in warhammer-reactnative/.env
// (see .env.example). Falls back to a locally running API.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

// Where the web app lives, used in share links made from the phone app
const DEFAULT_APP_URL = "https://warhammer-army-builder-app.vercel.app";

function appUrl(): string {
  // On the web, link to whichever site the user is on (live, preview or local)
  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  return process.env.EXPO_PUBLIC_APP_URL || DEFAULT_APP_URL;
}

export function shareUrl(shareId: string): string {
  return `${appUrl()}/shared/${shareId}`;
}
