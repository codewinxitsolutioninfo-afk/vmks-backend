import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prismaBase } from "../../lib/prisma.js";
import { COOKIE_NAME, cookieOptions, signToken } from "../../lib/jwt.js";
import { PLANS, ROLE_ACCESS, ROLE_LABEL, type Role } from "../../lib/permissions.js";
import { requireAuth } from "../../middleware/auth.js";
import { HttpError } from "../../middleware/error.js";
import { audit } from "../../lib/audit.js";
import { runAsCenter } from "../../lib/tenant.js";
import { createCenter } from "../platform/center.service.js";

const r = Router();

const publicUser = (u: { id: string; name: string; role: Role }, center: { id: string; name: string; code: string; plan: string; paidUntil: Date | null } | null) => ({
  id: u.id, name: u.name, role: u.role, roleLabel: ROLE_LABEL[u.role], menus: ROLE_ACCESS[u.role],
  center: center ? { id: center.id, name: center.name, code: center.code, plan: center.plan, paidUntil: center.paidUntil } : null,
});

const loginSchema = z.object({
  login: z.string().trim().min(3, "Enter mobile number or email"),
  password: z.string().min(1, "Enter password"),
});

// POST /api/auth/login  { login: email or mobile, password }
r.post("/login", async (req, res) => {
  const { login, password } = loginSchema.parse(req.body);
  const phone = login.replace(/\s/g, "");
  const matches = await prismaBase.user.findMany({ where: { OR: [{ email: login.toLowerCase() }, { phone }] }, include: { center: true }, take: 2 });
  if (matches.length > 1) throw new HttpError(400, "This mobile number is used in more than one centre. Please sign in with your email.");
  const user = matches[0];
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, "Wrong mobile/email or password");
  if (user.role !== "SUPER_ADMIN" && (!user.center || !user.center.active)) throw new HttpError(403, "This centre's account is paused. Please contact support.");
  const token = signToken({ id: user.id, name: user.name, role: user.role, centerId: user.centerId });
  res.cookie(COOKIE_NAME, token, cookieOptions());
  if (user.centerId) await runAsCenter(user.centerId, () => audit(user.id, "LOGIN", "User", user.id));
  else await audit(user.id, "LOGIN", "User", user.id);
  res.json({ user: publicUser(user, user.center), token });
});

const signupSchema = z.object({
  centerName: z.string().trim().min(3, "Enter the centre name"),
  city: z.string().trim().min(2, "Enter the city"),
  phone: z.string().trim().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number")),
  adminName: z.string().trim().min(2, "Enter your name"),
  email: z.email("Enter a valid email").transform((s) => s.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

// POST /api/auth/signup — a new centre starts a 14-day free trial and its Admin is signed in
r.post("/signup", async (req, res) => {
  const d = signupSchema.parse(req.body);
  const { center, admin } = await createCenter({
    name: d.centerName, city: d.city, phone: d.phone, email: d.email, plan: "TRIAL",
    paidUntil: new Date(Date.now() + 14 * 864e5), adminName: d.adminName, adminEmail: d.email, adminPhone: d.phone, adminPassword: d.password,
  });
  const token = signToken({ id: admin.id, name: admin.name, role: admin.role, centerId: center.id });
  res.cookie(COOKIE_NAME, token, cookieOptions());
  res.status(201).json({ user: publicUser(admin, center), token, trialDays: 14, limits: PLANS.TRIAL });
});

r.post("/logout", requireAuth, async (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
  await audit(req.user!.id, "LOGOUT", "User", req.user!.id);
  res.json({ ok: true });
});

// GET /api/auth/me — who is signed in, their centre, and which menus to show
r.get("/me", requireAuth, async (req, res) => {
  const u = req.user!;
  const center = u.centerId ? await prismaBase.center.findUnique({ where: { id: u.centerId } }) : null;
  res.json({ user: publicUser(u, center) });
});

export default r;
