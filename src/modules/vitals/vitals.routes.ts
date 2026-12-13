import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";

const r = Router();

const schema = z.object({
  patientId: z.string(),
  bpSys: z.coerce.number().int().min(50).max(260).optional(),
  bpDia: z.coerce.number().int().min(30).max(160).optional(),
  pulse: z.coerce.number().int().min(30).max(220).optional(),
  tempF: z.coerce.number().min(90).max(110).optional(),
  weightKg: z.coerce.number().min(20).max(250).optional(),
  sleepHrs: z.coerce.number().min(0).max(24).optional(),
  mood: z.coerce.number().int().min(1).max(5).optional(),
  craving: z.coerce.number().int().min(0).max(10).optional(),
  withdrawal: z.string().optional(),
  note: z.string().optional(),
});

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// GET /api/vitals/today — the nurse round: every admitted resident and today's note if any
r.get("/today", permit("dailyCare", "view"), async (_req, res) => {
  const residents = await prisma.patient.findMany({
    where: { status: "ADMITTED" },
    select: { id: true, name: true, regNo: true, dailyNotes: { where: { date: { gte: startOfToday() } }, take: 1 } },
    orderBy: { name: "asc" },
  });
  res.json(residents);
});

// GET /api/vitals/alerts — high pulse or craving today (for the dashboard)
r.get("/alerts", permit("dashboard", "view"), async (_req, res) => {
  res.json(await prisma.dailyNote.findMany({
    where: { date: { gte: startOfToday() }, OR: [{ pulse: { gt: 95 } }, { craving: { gte: 8 } }] },
    include: { patient: { select: { id: true, name: true } } },
  }));
});

r.post("/", permit("dailyCare", "edit"), async (req, res) => {
  const n = await prisma.dailyNote.create({ data: { ...tenant(), ...schema.parse(req.body), nurseId: req.user!.id } });
  await audit(req.user!.id, "CREATE", "DailyNote", n.id);
  res.status(201).json(n);
});

export default r;
