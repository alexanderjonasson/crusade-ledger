import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { connectDB } from "../db";
import { UserModel, isDemoEmail, publicUser } from "../models/user";
import { ArmyModel } from "../models/army";
import { signToken } from "../lib/tokens";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";
import { DEMO_ACCOUNT_NAMES, getDemoUser } from "../lib/demo";

const BCRYPT_COST = 10;

// Compared against when the email is unknown, so a login takes about as
// long whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

const newPassword = z.string().min(8, "Use at least 8 characters").max(128);

const registerSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: newPassword,
  displayName: z.string().trim().min(2, "Use at least 2 characters").max(40),
});

const demoSchema = z.object({
  account: z.enum(DEMO_ACCOUNT_NAMES, "Unknown demo account").default("user"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword,
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1),
});

// Slows down password guessing. Skipped in tests.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again in a few minutes" },
  skip: () => process.env.NODE_ENV === "test",
});

export const authRouter = Router();

authRouter.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password, displayName } = registerSchema.parse(req.body);
    await connectDB();

    if (await UserModel.exists({ email })) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    // The check above can't stop two sign-ups racing; the unique index does
    const user = await UserModel.create({ email, passwordHash, displayName }).catch((err) => {
      if ((err as { code?: number }).code === 11000) return null;
      throw err;
    });
    if (!user) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }
    res.status(201).json({ token: signToken({ sub: String(user._id), role: user.role }), user: publicUser(user) });
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    await connectDB();

    const user = await UserModel.findOne({ email });
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

    // Same message either way, so the API does not reveal which emails exist
    if (!user || !valid) {
      res.status(401).json({ error: "Wrong email or password" });
      return;
    }
    res.json({
      token: signToken({ sub: String(user._id), role: user.role, ver: user.tokenVersion }),
      user: publicUser(user),
    });
  }),
);

// Logs into a shared demo account, so visitors can try the app without
// registering: { "account": "user" } (the default) or { "account": "admin" }.
// The accounts are created with a sample army on first use.
authRouter.post(
  "/demo",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { account } = demoSchema.parse(req.body ?? {});
    await connectDB();
    const user = await getDemoUser(account);
    res.json({ token: signToken({ sub: String(user._id), role: user.role }), user: publicUser(user) });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    await connectDB();
    const user = await UserModel.findById(req.auth!.sub);
    if (!user) {
      res.status(401).json({ error: "Please log in" });
      return;
    }
    res.json({ user: publicUser(user) });
  }),
);

// Finds the logged-in user and checks their password. Answers the request
// itself (and returns null) when that fails.
async function confirmPassword(req: Request, res: Response, password: string) {
  await connectDB();
  const user = await UserModel.findById(req.auth!.sub);
  if (!user) {
    res.status(401).json({ error: "Please log in" });
    return null;
  }
  if (isDemoEmail(user.email)) {
    res.status(403).json({ error: "The demo accounts are shared, so they can't be changed" });
    return null;
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    res.status(400).json({ error: "Wrong password", details: [{ field: "password", message: "Wrong password" }] });
    return null;
  }
  return user;
}

// Change the password; the current one must be given again. Every other
// login of the account ends, and this one gets a fresh token.
authRouter.put(
  "/password",
  authLimiter,
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword: next } = changePasswordSchema.parse(req.body);
    const user = await confirmPassword(req, res, currentPassword);
    if (!user) return;

    user.passwordHash = await bcrypt.hash(next, BCRYPT_COST);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    res.json({ token: signToken({ sub: String(user._id), role: user.role, ver: user.tokenVersion }) });
  }),
);

// Delete the account and every army it saved (their share links stop
// working too). Asks for the password so a stolen login can't do it.
authRouter.delete(
  "/me",
  authLimiter,
  requireAuth,
  asyncHandler(async (req, res) => {
    const { password } = deleteAccountSchema.parse(req.body ?? {});
    const user = await confirmPassword(req, res, password);
    if (!user) return;

    await ArmyModel.deleteMany({ owner: user._id });
    await user.deleteOne();
    res.status(204).end();
  }),
);
