import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { connectDB } from "../db";
import { UserModel, publicUser } from "../models/user";
import { signToken } from "../lib/tokens";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";
import { DEMO_ACCOUNT_NAMES, getDemoUser } from "../lib/demo";

const BCRYPT_COST = 10;

// Compared against when the email is unknown, so a login takes about as
// long whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

const registerSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters").max(128),
  displayName: z.string().trim().min(2, "Use at least 2 characters").max(40),
});

const demoSchema = z.object({
  account: z.enum(DEMO_ACCOUNT_NAMES, "Unknown demo account").default("user"),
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
    const user = await UserModel.create({ email, passwordHash, displayName });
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
    res.json({ token: signToken({ sub: String(user._id), role: user.role }), user: publicUser(user) });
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
