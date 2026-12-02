import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";

// Express 4 does not catch errors from async handlers on its own
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

// Turns errors into JSON responses without leaking internal details
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Invalid request",
      details: err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  console.error("Request failed:", err);
  res.status(500).json({ error: "Something went wrong" });
}
