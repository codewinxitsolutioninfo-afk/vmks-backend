import type { RequestHandler } from "express";
import { COOKIE_NAME, verifyToken } from "../lib/jwt.js";
import { can, type Access, type ModuleKey } from "../lib/permissions.js";
import { prismaBase } from "../lib/prisma.js";
import { tenantStore } from "../lib/tenant.js";
import { HttpError } from "./error.js";

/**
 * Reads the login cookie (or a Bearer token), checks the centre is active and paid,
 * then runs the rest of the request "inside" that centre so every query is filtered to it.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  const token = req.cookies?.[COOKIE_NAME] ?? (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
  if (!token) return next(new HttpError(401, "Please sign in"));
  let user;
  try {
    const { id, name, role, centerId } = verifyToken(token);
    user = { id, name, role, centerId: centerId ?? null };
  } catch {
    return next(new HttpError(401, "Your session has expired. Please sign in again."));
  }
  if (user.role !== "SUPER_ADMIN") {
    if (!user.centerId) return next(new HttpError(401, "Please sign in again"));
    const center = await prismaBase.center.findUnique({ where: { id: user.centerId }, select: { active: true, paidUntil: true } });
    if (!center || !center.active) return next(new HttpError(403, "This centre's account is paused. Please contact support."));
    if (center.paidUntil && center.paidUntil < new Date()) return next(new HttpError(402, "Your plan has expired. Please renew to continue."));
  }
  req.user = user;
  tenantStore.run({ centerId: user.centerId, userId: user.id }, () => next());
};

/** Allow the request only if the user's role has at least `need` access to `module`. */
export const permit = (module: ModuleKey, need: Exclude<Access, "none"> = "view"): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, "Please sign in"));
  if (!can(req.user.role, module, need)) return next(new HttpError(403, "You do not have access to this"));
  next();
};

/** Only the SaaS owner. */
export const superAdminOnly: RequestHandler = (req, _res, next) =>
  req.user?.role === "SUPER_ADMIN" ? next() : next(new HttpError(403, "Only the Super Admin can do this"));
