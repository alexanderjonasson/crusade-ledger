import mongoose from "mongoose";

// The shared demo accounts (see lib/demo.ts). Their password can't be
// changed and they can't be deleted, since everyone uses them.
export const DEMO_EMAILS = {
  user: "demo@warhammer-army-builder.app",
  admin: "demo-admin@warhammer-army-builder.app",
} as const;

export function isDemoEmail(email: string): boolean {
  return (Object.values(DEMO_EMAILS) as string[]).includes(email);
}

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  email: string;
  // Only a bcrypt hash is ever stored, never the password itself
  passwordHash: string;
  displayName: string;
  role: UserRole;
  // Raised when the password changes, which ends every login made before
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema<User>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, required: true, trim: true, maxlength: 40 },
    role: { type: String, enum: USER_ROLES, default: "user" },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

export const UserModel = mongoose.model<User>("User", userSchema);

// What the API sends back about a user: never the password hash
export function publicUser(user: { _id: unknown; email: string; displayName: string; role: UserRole }) {
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isDemo: isDemoEmail(user.email),
  };
}
