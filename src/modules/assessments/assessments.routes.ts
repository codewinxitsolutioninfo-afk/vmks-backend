import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";

const r = Router();

/** Risk level from the tool's standard cut-offs. */
export function riskLevel(type: string, score: number) {
  const cut: Record<string, [number, number, number]> = {
    AUDIT: [8, 16, 20], "DAST-10": [3, 6, 9], FTND: [4, 6, 8], "CIWA-Ar": [8, 16, 20], COWS: [5, 13, 25],
  };
  const [m, h, s] = cut[type] ?? [8, 16, 20];
  return score >= s ? "Severe" : score >= h ? "High" : score >= m ? "Moderate" : "Low";
}

const schema = z.object({
  patientId: z.string(),
  type: z.enum(["AUDIT", "DAST-10", "FTND", "CIWA-Ar", "COWS"]),
  answers: z.array(z.number().int().min(0).max(10)).optional(),
  score: z.number().int().min(0).optional(),
  notes: z.string().optional(),
});

r.get("/", permit("patients", "view"), async (req, res) => {
  const patientId = String(req.query.patientId ?? "");
  res.json(await prisma.assessment.findMany({ where: patientId ? { patientId } : {}, orderBy: { date: "desc" } }));
});

r.post("/", permit("patients", "edit"), async (req, res) => {
  const d = schema.parse(req.body);
  const score = d.score ?? (d.answers ?? []).reduce((a, b) => a + b, 0);
  const a = await prisma.assessment.create({
    data: { ...tenant(), patientId: d.patientId, type: d.type, score, riskLevel: riskLevel(d.type, score), answers: d.answers, notes: d.notes, assessedById: req.user!.id },
  });
  await audit(req.user!.id, "CREATE", "Assessment", a.id);
  res.status(201).json(a);
});

export default r;
