import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError, z } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const notFound: RequestHandler = (req, _res, next) => next(new HttpError(404, `Not found: ${req.method} ${req.path}`));

/** e.g. " (code P2039, database error 1265, column gender)". Only codes and column names, never values or patient details. */
function supportCode(err: { code?: unknown; meta?: { driverAdapterError?: { cause?: { originalCode?: unknown; originalMessage?: unknown } } } } | undefined) {
  if (typeof err?.code !== "string" || !/^[A-Z0-9_]{3,40}$/.test(err.code)) return "";
  const db = err.meta?.driverAdapterError?.cause;
  const errno = /^\d{1,5}$/.exec(String(db?.originalCode ?? ""))?.[0];
  const column = /for column ['`]?(?:`?\w+`?\.)*`?(\w+)/.exec(String(db?.originalMessage ?? ""))?.[1];
  return ` (code ${err.code}${errno ? `, database error ${errno}` : ""}${column ? `, column ${column}` : ""})`;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: "Please check the form", fields: z.flattenError(err).fieldErrors });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === "P2002") return res.status(409).json({ error: "This record already exists" });
  if (err?.code === "P2025") return res.status(404).json({ error: "Record not found" });
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "This file is too big. Please use a file under 8 MB." });
  // Only column names are safe to print here: Prisma's full message can contain patient details.
  if (err?.code === "P2000" || err?.code === "P2020") return res.status(400).json({ error: "One of the values is too long or not valid. Please check the form." });
  console.error(err);
  res.status(500).json({ error: `Something went wrong. Please try again.${supportCode(err)}` });
};
