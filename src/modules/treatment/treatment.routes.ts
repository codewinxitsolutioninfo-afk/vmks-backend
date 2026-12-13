import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();

const schema = z.object({
  patientId: z.string(),
  doctorId: z.string(),
  goals: z.string().min(2),
  therapyType: z.string(),
  phase: z.enum(["Detox", "Rehabilitation", "Aftercare"]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  progress: z.coerce.number().int().min(0).max(100).default(0),
});

r.get("/", permit("treatment", "view"), async (req, res) => {
  res.json(await prisma.treatmentPlan.findMany({
    where: req.query.phase ? { phase: String(req.query.phase) } : {},
    include: { patient: { select: { id: true, name: true, addictionType: true } }, doctor: { select: { name: true } } },
    orderBy: { startDate: "desc" },
  }));
});

r.post("/", permit("treatment", "edit"), async (req, res) => {
  const p = await prisma.treatmentPlan.create({ data: { ...tenant(), ...schema.parse(req.body) } });
  await audit(req.user!.id, "CREATE", "TreatmentPlan", p.id);
  res.status(201).json(p);
});

r.patch("/:id", permit("treatment", "edit"), async (req, res) => {
  const p = await prisma.treatmentPlan.update({ where: { id: param(req, "id") }, data: schema.partial().parse(req.body) });
  await audit(req.user!.id, "UPDATE", "TreatmentPlan", p.id);
  res.json(p);
});

export default r;
