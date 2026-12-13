// Super Admin (SaaS owner) only: manage client centres, plans and usage.
import { Router } from "express";
import { z } from "zod";
import { prismaBase } from "../../lib/prisma.js";
import { superAdminOnly } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { param } from "../../lib/http.js";
import { PLANS } from "../../lib/permissions.js";
import { createCenter } from "./center.service.js";

const r = Router();
r.use(superAdminOnly);

const planKeys = Object.keys(PLANS) as [keyof typeof PLANS, ...(keyof typeof PLANS)[]];

// GET /api/platform/stats
r.get("/stats", async (_req, res) => {
  const [centers, active, patients, users] = await Promise.all([
    prismaBase.center.count(), prismaBase.center.count({ where: { active: true } }),
    prismaBase.patient.count(), prismaBase.user.count({ where: { role: { not: "SUPER_ADMIN" } } }),
  ]);
  const byPlan = await prismaBase.center.groupBy({ by: ["plan"], where: { active: true }, _count: { _all: true } });
  const mrr = byPlan.reduce((s, p) => s + PLANS[p.plan].pricePerMonth * p._count._all, 0);
  res.json({ centers, active, patients, users, monthlyRevenue: mrr, byPlan: byPlan.map((p) => ({ plan: p.plan, count: p._count._all })) });
});

// GET /api/platform/centers — every client with usage
r.get("/centers", async (_req, res) => {
  const centers = await prismaBase.center.findMany({ orderBy: { createdAt: "desc" } });
  const [pat, usr, beds, occ] = await Promise.all([
    prismaBase.patient.groupBy({ by: ["centerId"], _count: { _all: true } }),
    prismaBase.user.groupBy({ by: ["centerId"], where: { active: true }, _count: { _all: true } }),
    prismaBase.bed.groupBy({ by: ["centerId"], _count: { _all: true } }),
    prismaBase.bed.groupBy({ by: ["centerId"], where: { occupied: true }, _count: { _all: true } }),
  ]);
  const n = (rows: { centerId: string | null; _count: { _all: number } }[], id: string) => rows.find((x) => x.centerId === id)?._count._all ?? 0;
  res.json(centers.map((c) => ({ ...c, patients: n(pat, c.id), staff: n(usr, c.id), beds: n(beds, c.id), occupiedBeds: n(occ, c.id) })));
});

// POST /api/platform/centers — add a client centre with its first Admin
r.post("/centers", async (req, res) => {
  const d = z.object({
    name: z.string().min(3), city: z.string().optional(), phone: z.string().optional(), email: z.email().optional(),
    plan: z.enum(planKeys).default("TRIAL"), paidUntil: z.coerce.date().optional(),
    adminName: z.string().min(2), adminEmail: z.email().transform((s) => s.toLowerCase()), adminPhone: z.string().optional(), adminPassword: z.string().min(8),
  }).parse(req.body);
  const { center } = await createCenter({ ...d, paidUntil: d.paidUntil ?? (d.plan === "TRIAL" ? new Date(Date.now() + 14 * 864e5) : undefined) });
  await audit(req.user!.id, "CREATE", "Center", center.id);
  res.status(201).json(center);
});

// PATCH /api/platform/centers/:id — change plan, limits, renewal date, or pause/resume
r.patch("/centers/:id", async (req, res) => {
  const d = z.object({
    plan: z.enum(planKeys).optional(), maxBeds: z.coerce.number().int().min(1).optional(), maxStaff: z.coerce.number().int().min(1).optional(),
    paidUntil: z.coerce.date().nullable().optional(), active: z.boolean().optional(), name: z.string().min(3).optional(),
  }).parse(req.body);
  const limits = d.plan ? { maxBeds: d.maxBeds ?? PLANS[d.plan].maxBeds, maxStaff: d.maxStaff ?? PLANS[d.plan].maxStaff } : {};
  const center = await prismaBase.center.update({ where: { id: param(req, "id") }, data: { ...d, ...limits } });
  await audit(req.user!.id, "UPDATE", "Center", center.id, d);
  res.json(center);
});

// GET /api/platform/plans
r.get("/plans", (_req, res) => res.json(PLANS));

export default r;
