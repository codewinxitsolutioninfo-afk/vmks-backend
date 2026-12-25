import { Router } from "express";
import { prisma, prismaBase } from "../../lib/prisma.js";
import { currentCenterId, tenant } from "../../lib/tenant.js";
import { permit } from "../../middleware/auth.js";
import { can } from "../../lib/permissions.js";
import { audit } from "../../lib/audit.js";
import { listQuery, paging, param } from "../../lib/http.js";
import { decryptAadhaar, encryptAadhaar } from "../../lib/aadhaar.js";
import files from "./patient-files.routes.js";
import { patientCreate, patientUpdate } from "./patients.schema.js";

const r = Router();

// Don't use Prisma's `contains` / `startsWith` in this app. They become LIKE CONCAT(?, '%'), and the Hostinger database
// refuses that with error 1267 (illegal mix of collations). A LIKE with one plain value works.

/** Ids of this centre's patients whose name, reg no or phone contains the text. Raw SQL, so it filters by centre itself. */
async function searchPatientIds(q: string) {
  const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;
  const text = like(q);
  const rows = await prismaBase.$queryRaw<{ id: string }[]>`
    SELECT id FROM Patient WHERE centerId = ${currentCenterId()}
      AND (name LIKE ${text} OR regNo LIKE ${text} OR phone LIKE ${like(q.replace(/\s/g, ""))})`;
  return rows.map((p) => p.id);
}

// GET /api/patients?q=&status=ADMITTED&page=1
r.get("/", permit("patients", "view"), async (req, res) => {
  const { q, status, page, pageSize } = listQuery.parse(req.query);
  const where = {
    ...(status ? { status: status as never } : {}),
    ...(q ? { id: { in: await searchPatientIds(q) } } : {}),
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

/** Next registration number of the centre: <CENTRE CODE>-<YEAR>-<NUMBER>, e.g. VMK-2026-001 */
async function nextRegNo() {
  const { code } = await prismaBase.center.findUniqueOrThrow({ where: { id: currentCenterId() }, select: { code: true } });
  const prefix = `${code}-${new Date().getFullYear()}-`;
  // Highest number so far, not a count: after a patient is deleted, a count would give a number that is already used
  const all = await prisma.patient.findMany({ select: { regNo: true } });
  const last = all.filter((p) => p.regNo.startsWith(prefix)).reduce((max, p) => Math.max(max, Number(p.regNo.slice(prefix.length)) || 0), 0);
  return prefix + String(last + 1).padStart(3, "0");
}

const saveAadhaar = (patientId: string, aadhaar: string) => {
  const aadhaarEnc = encryptAadhaar(aadhaar);
  return prisma.patientIdentity.upsert({ where: { patientId }, update: { aadhaarEnc }, create: { ...tenant(), patientId, aadhaarEnc } });
};

r.post("/", permit("patients", "edit"), async (req, res) => {
  const { aadhaar, ...data } = patientCreate.parse(req.body);
  if (aadhaar) data.aadhaarLast4 = aadhaar.slice(-4);
  let patient;
  for (let attempt = 1; !patient; attempt++) {
    try {
      patient = await prisma.patient.create({ data: { ...tenant(), ...data, regNo: await nextRegNo() } });
    } catch (e) {
      // Two people registering at the same moment get the same number: take the next one
      if ((e as { code?: string }).code !== "P2002" || attempt >= 10) throw e;
    }
  }
  // The patient is already saved here, so report a problem with the number instead of failing (a retry would add a duplicate)
  let aadhaarSaved = false;
  if (aadhaar) await saveAadhaar(patient.id, aadhaar).then(() => { aadhaarSaved = true; }, (e) => console.error("Aadhaar not saved", e?.code ?? e?.name));
  await audit(req.user!.id, "CREATE", "Patient", patient.id);
  res.status(201).json({ ...patient, aadhaarSaved });
});

r.patch("/:id", permit("patients", "edit"), async (req, res) => {
  const { aadhaar, ...data } = patientUpdate.parse(req.body);
  if (aadhaar) data.aadhaarLast4 = aadhaar.slice(-4);
  const patient = await prisma.patient.update({ where: { id: param(req, "id") }, data });
  if (aadhaar) await saveAadhaar(patient.id, aadhaar);
  await audit(req.user!.id, "UPDATE", "Patient", patient.id, Object.keys(aadhaar ? { ...data, aadhaar } : data));
  res.json(patient);
});

// GET /api/patients/:id/aadhaar — the full number. Admin only, and every view is written to the audit log.
r.get("/:id/aadhaar", permit("patients", "full"), async (req, res) => {
  const row = await prisma.patientIdentity.findUniqueOrThrow({ where: { patientId: param(req, "id") } });
  await audit(req.user!.id, "VIEW", "PatientAadhaar", row.patientId);
  res.set("Cache-Control", "no-store").json({ aadhaar: decryptAadhaar(row.aadhaarEnc) });
});

r.delete("/:id", permit("patients", "full"), async (req, res) => {
  await prisma.patient.delete({ where: { id: param(req, "id") } });
  await audit(req.user!.id, "DELETE", "Patient", param(req, "id"));
  res.json({ ok: true });
});

r.use("/:id/files", files);

export default r;
