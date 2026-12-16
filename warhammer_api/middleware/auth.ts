import type { NextFunction, Request, Response } from "express";
import { verifyToken, type TokenPayload } from "../lib/tokens";
import { connectDB } from "../db";
import { UserModel } from "../models/user";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      // Set by requireAuth for logged-in requests
      auth?: TokenPayload;
    }
  }
}

// Lets the request through only with a valid "Authorization: Bearer <token>"
// whose account still exists and whose password has not changed since.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  const payload = scheme === "Bearer" && token ? verifyToken(token) : null;

  try {
    if (payload) await connectDB();
    const user = payload ? await UserModel.findById(payload.sub).select("tokenVersion") : null;
    if (!payload || !user || (user.tokenVersion ?? 0) !== payload.ver) {
      res.status(401).json({ error: "Please log in" });
      return;
    }
    req.auth = payload;
    next();
  } catch (err) {
    next(err);
  }
}

// Use after requireAuth. The role is read from the database on every
// request rather than trusted from the token, so taking someone's admin
// role away works immediately, even for a login that is already open.
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    await connectDB();
    const user = req.auth ? await UserModel.findById(req.auth.sub).select("role") : null;
    if (user?.role !== "admin") {
      res.status(403).json({ error: "Admins only" });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
