// Shared colours, so every screen uses the same palette
export const COLORS = {
  background: "#0d0e10",
  surface: "#17181c",
  border: "rgba(255,255,255,0.07)",
  text: "#f3f0e8",
  heading: "#f3e7c3",
  muted: "#a8a295",
  faint: "#8f897c",
  points: "#e6dcc0",
  danger: "#ff5c5c",
  warn: "#f0b44c",
  ok: "#7bd88f",
};

// The lines of the ledger: gold over a list, faint between its rows
export const RULES = {
  gold: "rgba(212,175,55,0.45)",
  goldFaint: "rgba(212,175,55,0.25)",
  faint: "rgba(255,255,255,0.1)",
};

// "#rrggbb" + alpha, e.g. withAlpha("#ff0000", 0.2) -> "#ff000033"
export function withAlpha(hex: string, alpha: number): string {
  const value = Math.round(Math.min(Math.max(alpha, 0), 1) * 255);
  return hex + value.toString(16).padStart(2, "0");
}
