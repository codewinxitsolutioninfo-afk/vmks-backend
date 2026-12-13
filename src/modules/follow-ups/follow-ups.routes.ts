import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();

// GET /api/follow-ups?view=due|upcoming|done
r.get("/", permit("followUps", "view"), async (req, res) => {
  const now = new Date();
  const view = String(req.query.view ?? "due");
  const where = view === "done" ? { doneDate: { not: null } } : view === "upcoming" ? { doneDate: null, dueDate: { gt: now } } : { doneDate: null, dueDate: { lte: now } };
  res.json(await prisma.followUp.findMany({ where, include: { patient: { select: { id: true, name: true, phone: true, guardianPhone: true, soberSince: true } } }, orderBy: { dueDate: "asc" } }));
});

r.post("/", permit("followUps", "edit"), async (req, res) => {
  const d = z.object({ patientId: z.string(), dueDate: z.coerce.date(), mode: z.enum(["Call", "Visit"]) }).parse(req.body);
  const f = await prisma.followUp.create({ data: { ...tenant(), ...d } });
  await audit(req.user!.id, "CREATE", "FollowUp", f.id);
  res.status(201).json(f);
});

// POST /api/follow-ups/:id/outcome — record result; relapse marks the patient as Relapsed
r.post("/:id/outcome", permit("followUps", "edit"), async (req, res) => {
  const d = z.object({ outcome: z.string().optional(), relapse: z.boolean(), nextDueDate: z.coerce.date().optional() }).parse(req.body);
  const id = param(req, "id");
  const f = await prisma.$transaction(async (tx) => {
    const f = await tx.followUp.update({ where: { id }, data: { outcome: d.outcome, relapse: d.relapse, doneDate: new Date() } });
    if (d.relapse) await tx.patient.update({ where: { id: f.patientId }, data: { status: "RELAPSED" } });
    if (d.nextDueDate) await tx.followUp.create({ data: { ...tenant(), patientId: f.patientId, dueDate: d.nextDueDate, mode: f.mode } });
    return f;
  });
  await audit(req.user!.id, "UPDATE", "FollowUp", id, { relapse: d.relapse });
  res.json(f);
});

export default r;
