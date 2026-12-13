import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError, z } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const notFound: RequestHandler = (req, _res, next) => next(new HttpError(404, `Not found: ${req.method} ${req.path}`));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: "Please check the form", fields: z.flattenError(err).fieldErrors });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === "P2002") return res.status(409).json({ error: "This record already exists" });
  if (err?.code === "P2025") return res.status(404).json({ error: "Record not found" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
};
