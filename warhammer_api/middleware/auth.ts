import type { NextFunction, Request, Response } from "express";
import { verifyToken, type TokenPayload } from "../lib/tokens";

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
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  const payload = scheme === "Bearer" && token ? verifyToken(token) : null;

  if (!payload) {
    res.status(401).json({ error: "Please log in" });
    return;
  }
  req.auth = payload;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.auth?.role !== "admin") {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  next();
}
