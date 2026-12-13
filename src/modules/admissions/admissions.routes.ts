import { Router } from "express";
import { z } from "zod";
import { prisma, prismaBase } from "../../lib/prisma.js";
import { currentCenterId, tenant } from "../../lib/tenant.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { param } from "../../lib/http.js";
import { HttpError } from "../../middleware/error.js";

const r = Router();

// GET /api/admissions/beds — every ward with its beds and current resident
r.get("/beds", permit("admissions", "view"), async (_req, res) => {
  const wards = await prisma.ward.findMany({
    include: { beds: { orderBy: { number: "asc" }, include: { admissions: { where: { dischargeDate: null }, include: { patient: { select: { id: true, name: true, regNo: true } } } } } } },
    orderBy: { name: "asc" },
  });
  res.json(wards);
});

// POST /api/admissions/wards — add a ward with N beds (Admin); checks the plan's bed limit
r.post("/wards", permit("admissions", "full"), async (req, res) => {
  const d = z.object({ name: z.string().min(2), gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(), beds: z.coerce.number().int().min(1).max(100), prefix: z.string().min(1).max(3) }).parse(req.body);
  const center = await prismaBase.center.findUniqueOrThrow({ where: { id: currentCenterId() } });
  const existing = await prisma.bed.count();
  if (existing + d.beds > center.maxBeds) throw new HttpError(402, `Your plan allows ${center.maxBeds} beds (you have ${existing}). Please upgrade to add more.`);
  const ward = await prisma.ward.create({ data: { ...tenant(), name: d.name, gender: d.gender } as never });
  await prisma.bed.createMany({ data: Array.from({ length: d.beds }, (_, i) => ({ wardId: ward.id, number: `${d.prefix}-${i + 1}` })) as never });
  await audit(req.user!.id, "CREATE", "Ward", ward.id, { beds: d.beds });
  res.status(201).json(ward);
});

r.get("/", permit("admissions", "view"), async (_req, res) => {
  res.json(await prisma.admission.findMany({ include: { patient: true, bed: { include: { ward: true } } }, orderBy: { admitDate: "desc" }, take: 200 }));
});

const admitSchema = z.object({
  patientId: z.string(),
  bedId: z.string().optional(),
  type: z.enum(["IPD", "OPD"]).default("IPD"),
  admitDate: z.coerce.date().optional(),
  expectedDays: z.coerce.number().int().optional(),
  reason: z.string().optional(),
});

// POST /api/admissions — admit a patient to a free bed
r.post("/", permit("admissions", "edit"), async (req, res) => {
  const d = admitSchema.parse(req.body);
  const admission = await prisma.$transaction(async (tx) => {
    if (d.bedId) {
      const bed = await tx.bed.findUniqueOrThrow({ where: { id: d.bedId } });
      if (bed.occupied) throw new HttpError(409, "This bed is already occupied");
      await tx.bed.update({ where: { id: d.bedId }, data: { occupied: true } });
    }
    await tx.patient.update({ where: { id: d.patientId }, data: { status: d.type === "IPD" ? "ADMITTED" : "OPD", soberSince: d.admitDate ?? new Date() } });
    return tx.admission.create({ data: { ...tenant(), ...d } });
  });
  await audit(req.user!.id, "CREATE", "Admission", admission.id);
  res.status(201).json(admission);
});

const dischargeSchema = z.object({
  dischargeNote: z.string().optional(),
  dischargeDate: z.coerce.date().optional(),
  firstFollowUp: z.coerce.date().optional(),
});

// POST /api/admissions/:id/discharge — frees the bed and books the first follow-up
r.post("/:id/discharge", permit("admissions", "edit"), async (req, res) => {
  const d = dischargeSchema.parse(req.body);
  const id = param(req, "id");
  const admission = await prisma.$transaction(async (tx) => {
    const a = await tx.admission.update({ where: { id }, data: { dischargeDate: d.dischargeDate ?? new Date(), dischargeNote: d.dischargeNote } });
    if (a.bedId) await tx.bed.update({ where: { id: a.bedId }, data: { occupied: false } });
    await tx.patient.update({ where: { id: a.patientId }, data: { status: "FOLLOW_UP" } });
    if (d.firstFollowUp) await tx.followUp.create({ data: { ...tenant(), patientId: a.patientId, dueDate: d.firstFollowUp, mode: "Call" } });
    return a;
  });
  await audit(req.user!.id, "UPDATE", "Admission", id, { discharged: true });
  res.json(admission);
});

export default r;
