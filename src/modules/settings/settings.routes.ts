import { Router } from "express";
import { z } from "zod";
import { prisma, prismaBase } from "../../lib/prisma.js";
import { currentCenterId } from "../../lib/tenant.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { PERMISSIONS, PLANS, ROLES, ROLE_LABEL, ROLE_LEVEL } from "../../lib/permissions.js";

const r = Router();

// GET /api/settings — centre details, fees, UPI ID (key/value)
r.get("/", permit("settings", "view"), async (_req, res) => {
  const rows = await prisma.setting.findMany();
  res.json(Object.fromEntries(rows.map((s) => [s.key, s.value])));
});

r.put("/", permit("settings", "full"), async (req, res) => {
  const data = z.record(z.string(), z.string()).parse(req.body);
  const centerId = currentCenterId();
  for (const [key, value] of Object.entries(data)) {
    await prisma.setting.upsert({ where: { centerId_key: { centerId, key } }, update: { value }, create: { centerId, key, value } });
  }
  await audit(req.user!.id, "UPDATE", "Setting", undefined, Object.keys(data));
  res.json({ ok: true });
});

// GET /api/settings/roles — the role hierarchy and permission table (any signed-in user)
r.get("/roles", (_req, res) => {
  res.json({ roles: ROLES.map((r) => ({ role: r, label: ROLE_LABEL[r], level: ROLE_LEVEL[r] })), permissions: PERMISSIONS });
});

// GET /api/settings/audit-log — last 200 changes (Admin)
r.get("/audit-log", permit("settings", "full"), async (_req, res) => {
  res.json(await prismaBase.auditLog.findMany({ where: { centerId: currentCenterId() }, include: { user: { select: { name: true, role: true } } }, orderBy: { createdAt: "desc" }, take: 200 }));
});

// GET /api/settings/plan — this centre's plan, renewal date and usage
r.get("/plan", permit("settings", "view"), async (_req, res) => {
  const center = await prismaBase.center.findUniqueOrThrow({ where: { id: currentCenterId() } });
  const [beds, staff, patients] = await Promise.all([prisma.bed.count(), prisma.user.count({ where: { active: true } }), prisma.patient.count()]);
  res.json({ plan: center.plan, planLabel: PLANS[center.plan].label, pricePerMonth: PLANS[center.plan].pricePerMonth, paidUntil: center.paidUntil,
    usage: { beds, maxBeds: center.maxBeds, staff, maxStaff: center.maxStaff, patients } });
});

export default r;
