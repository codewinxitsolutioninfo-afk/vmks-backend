import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();

const schema = z.object({
  patientId: z.string().optional(),
  counsellorId: z.string(),
  type: z.enum(["INDIVIDUAL", "GROUP", "FAMILY"]),
  title: z.string().optional(),
  startsAt: z.coerce.date(),
  durationMin: z.coerce.number().int().min(15).max(240).default(45),
  notes: z.string().optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "MISSED"]).optional(),
});

// GET /api/sessions?from=2026-12-07&to=2026-12-13&counsellorId=
r.get("/", permit("counselling", "view"), async (req, res) => {
  const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 7 * 864e5);
  const to = req.query.to ? new Date(String(req.query.to)) : new Date(Date.now() + 14 * 864e5);
  const sessions = await prisma.counsellingSession.findMany({
    where: { startsAt: { gte: from, lte: to }, ...(req.query.counsellorId ? { counsellorId: String(req.query.counsellorId) } : {}) },
    include: { patient: { select: { id: true, name: true } }, counsellor: { select: { id: true, name: true } } },
    orderBy: { startsAt: "asc" },
  });
  // Doctors can see the schedule but not the private notes
  const canSeeNotes = req.user!.role === "ADMIN" || req.user!.role === "COUNSELLOR";
  res.json(canSeeNotes ? sessions : sessions.map(({ notes: _n, ...s }) => s));
});

r.post("/", permit("counselling", "edit"), async (req, res) => {
  const s = await prisma.counsellingSession.create({ data: { ...tenant(), ...schema.parse(req.body) } });
  await audit(req.user!.id, "CREATE", "CounsellingSession", s.id);
  res.status(201).json(s);
});

// PATCH is also used by drag-to-reschedule (send only startsAt)
r.patch("/:id", permit("counselling", "edit"), async (req, res) => {
  const s = await prisma.counsellingSession.update({ where: { id: param(req, "id") }, data: schema.partial().parse(req.body) });
  await audit(req.user!.id, "UPDATE", "CounsellingSession", s.id);
  res.json(s);
});

r.delete("/:id", permit("counselling", "full"), async (req, res) => {
  await prisma.counsellingSession.delete({ where: { id: param(req, "id") } });
  await audit(req.user!.id, "DELETE", "CounsellingSession", param(req, "id"));
  res.json({ ok: true });
});

export default r;
