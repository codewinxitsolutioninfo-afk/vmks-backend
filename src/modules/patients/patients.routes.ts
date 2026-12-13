import { Router } from "express";
import { prisma, prismaBase } from "../../lib/prisma.js";
import { currentCenterId, tenant } from "../../lib/tenant.js";
import { permit } from "../../middleware/auth.js";
import { can } from "../../lib/permissions.js";
import { audit } from "../../lib/audit.js";
import { listQuery, paging, param } from "../../lib/http.js";
import { patientCreate, patientUpdate } from "./patients.schema.js";

const r = Router();

// GET /api/patients?q=&status=ADMITTED&page=1
r.get("/", permit("patients", "view"), async (req, res) => {
  const { q, status, page, pageSize } = listQuery.parse(req.query);
  const where = {
    ...(status ? { status: status as never } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { regNo: { contains: q } }, { phone: { contains: q.replace(/\s/g, "") } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.patient.findMany({ where, orderBy: { createdAt: "desc" }, ...paging(page, pageSize) }),
    prisma.patient.count({ where }),
  ]);
  res.json({ items, total, page, pageSize });
});

r.get("/:id", permit("patients", "view"), async (req, res) => {
  const role = req.user!.role;
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const patient = await prisma.patient.findUniqueOrThrow({
    where: { id: param(req, "id") },
    include: {
      admissions: { include: { bed: { include: { ward: true } } }, orderBy: { admitDate: "desc" } },
      assessments: { include: { assessedBy: { select: { name: true } } }, orderBy: { date: "desc" } },
      treatmentPlans: { include: { doctor: { select: { name: true } } }, orderBy: { startDate: "desc" } },
      dailyNotes: { include: { nurse: { select: { name: true } } }, orderBy: { date: "desc" }, take: 30 },
      prescriptions: { where: { active: true }, include: { medicine: true, doses: { where: { givenAt: { gte: startOfDay } } } } },
      invoices: { include: { payments: true }, orderBy: { createdAt: "desc" } },
      followUps: { orderBy: { dueDate: "desc" } },
      familyVisits: { orderBy: { visitAt: "desc" } },
      sessions: { include: { counsellor: { select: { name: true } } }, orderBy: { startsAt: "desc" }, take: 30 },
      consents: true,
    },
  });
  // Each role only gets the parts of the record its permissions allow
  const { invoices, sessions, treatmentPlans, ...rest } = patient;
  const canSeeNotes = role === "ADMIN" || role === "COUNSELLOR";
  res.json({
    ...rest,
    invoices: can(role, "billing") ? invoices : [],
    treatmentPlans: can(role, "treatment") ? treatmentPlans : [],
    sessions: can(role, "counselling") ? sessions.map(({ notes, ...s }) => (canSeeNotes ? { ...s, notes } : s)) : [],
  });
});

r.post("/", permit("patients", "edit"), async (req, res) => {
  const data = patientCreate.parse(req.body);
  // Registration number per centre: <CENTRE CODE>-<YEAR>-<NUMBER>, e.g. VMK-2026-001
  const { code } = await prismaBase.center.findUniqueOrThrow({ where: { id: currentCenterId() }, select: { code: true } });
  const year = new Date().getFullYear();
  const count = await prisma.patient.count({ where: { regNo: { startsWith: `${code}-${year}-` } } });
  const patient = await prisma.patient.create({ data: { ...tenant(), ...data, regNo: `${code}-${year}-${String(count + 1).padStart(3, "0")}` } as never });
  await audit(req.user!.id, "CREATE", "Patient", patient.id);
  res.status(201).json(patient);
});

r.patch("/:id", permit("patients", "edit"), async (req, res) => {
  const data = patientUpdate.parse(req.body);
  const patient = await prisma.patient.update({ where: { id: param(req, "id") }, data });
  await audit(req.user!.id, "UPDATE", "Patient", patient.id, Object.keys(data));
  res.json(patient);
});

r.delete("/:id", permit("patients", "full"), async (req, res) => {
  await prisma.patient.delete({ where: { id: param(req, "id") } });
  await audit(req.user!.id, "DELETE", "Patient", param(req, "id"));
  res.json({ ok: true });
});

export default r;
