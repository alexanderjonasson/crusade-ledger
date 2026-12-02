import { UserModel, USER_ROLES, type UserRole } from "../models/user";

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

// Gives an existing account a new role. Returns null if no account has the email.
export async function setUserRole(email: string, role: UserRole) {
  return UserModel.findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { role },
    { new: true },
  );
}
