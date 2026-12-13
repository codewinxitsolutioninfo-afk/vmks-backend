import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();

// GET /api/medicines — each medicine with total stock, nearest expiry and warnings
r.get("/", permit("medicines", "view"), async (_req, res) => {
  const meds = await prisma.medicine.findMany({ include: { stock: { where: { quantity: { gt: 0 } }, orderBy: { expiry: "asc" } } }, orderBy: { name: "asc" } });
  const soon = Date.now() + 45 * 864e5;
  res.json(meds.map((m) => {
    const total = m.stock.reduce((s, b) => s + b.quantity, 0);
    const nextExpiry = m.stock[0]?.expiry ?? null;
    return { ...m, total, nextExpiry, lowStock: total < m.reorderAt, expiringSoon: !!nextExpiry && nextExpiry.getTime() < soon };
  }));
});

r.post("/", permit("medicines", "full"), async (req, res) => {
  const d = z.object({ name: z.string().min(2), form: z.string(), strength: z.string().optional(), unit: z.string().default("tab"), reorderAt: z.coerce.number().int().default(20) }).parse(req.body);
  const m = await prisma.medicine.create({ data: { ...tenant(), ...d } });
  await audit(req.user!.id, "CREATE", "Medicine", m.id);
  res.status(201).json(m);
});

// POST /api/medicines/stock — receive a batch
r.post("/stock", permit("medicines", "edit"), async (req, res) => {
  const d = z.object({ medicineId: z.string(), batchNo: z.string(), quantity: z.coerce.number().int().positive(), expiry: z.coerce.date() }).parse(req.body);
  const s = await prisma.medicineStock.create({ data: { ...tenant(), ...d } });
  await audit(req.user!.id, "CREATE", "MedicineStock", s.id);
  res.status(201).json(s);
});

// Prescriptions (doctor)
r.get("/prescriptions", permit("medicines", "view"), async (req, res) => {
  res.json(await prisma.prescription.findMany({
    where: { active: true, ...(req.query.patientId ? { patientId: String(req.query.patientId) } : {}) },
    include: { medicine: true, patient: { select: { id: true, name: true } }, doses: { where: { givenAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } } },
  }));
});

r.post("/prescriptions", permit("medicines", "edit"), async (req, res) => {
  if (req.user!.role !== "DOCTOR" && req.user!.role !== "ADMIN") return res.status(403).json({ error: "Only a doctor can prescribe" });
  const d = z.object({ patientId: z.string(), medicineId: z.string(), dose: z.string(), days: z.coerce.number().int().positive() }).parse(req.body);
  const p = await prisma.prescription.create({ data: { ...tenant(), ...d, doctorId: req.user!.id } });
  await audit(req.user!.id, "CREATE", "Prescription", p.id);
  res.status(201).json(p);
});

// POST /api/medicines/prescriptions/:id/dose — nurse marks a dose as given; stock goes down by 1 (earliest expiry first)
r.post("/prescriptions/:id/dose", permit("medicines", "edit"), async (req, res) => {
  const { slot } = z.object({ slot: z.enum(["Morning", "Afternoon", "Night"]) }).parse(req.body);
  const id = param(req, "id");
  const dose = await prisma.$transaction(async (tx) => {
    const rx = await tx.prescription.findUniqueOrThrow({ where: { id } });
    const batch = await tx.medicineStock.findFirst({ where: { medicineId: rx.medicineId, quantity: { gt: 0 } }, orderBy: { expiry: "asc" } });
    if (batch) await tx.medicineStock.update({ where: { id: batch.id }, data: { quantity: { decrement: 1 } } });
    return tx.doseGiven.create({ data: { ...tenant(), prescriptionId: id, slot, givenById: req.user!.id } });
  });
  await audit(req.user!.id, "CREATE", "DoseGiven", dose.id);
  res.status(201).json(dose);
});

export default r;
