import jwt from "jsonwebtoken";
import type { UserRole } from "../models/user";

// ver matches the user's tokenVersion; tokens from before ver existed count as 0
export type TokenPayload = { sub: string; role: UserRole; ver?: number };

const TOKEN_LIFETIME = "7d";

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("JWT_SECRET is missing or shorter than 32 characters");
  }
  return value;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, secret(), { expiresIn: TOKEN_LIFETIME });
}

// Returns the payload, or null for a missing, expired or tampered token
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, secret());
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return null;
    return {
      sub: decoded.sub,
      role: decoded.role === "admin" ? "admin" : "user",
      ver: typeof decoded.ver === "number" ? decoded.ver : 0,
    };
  } catch {
    return null;
  }
}
