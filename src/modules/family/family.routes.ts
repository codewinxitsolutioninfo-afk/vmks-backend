import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();
const schema = z.object({ patientId: z.string(), visitor: z.string().min(2), relation: z.string(), phone: z.string().optional(), visitAt: z.coerce.date(), notes: z.string().optional() });

r.get("/", permit("family", "view"), async (_req, res) => {
  res.json(await prisma.familyVisit.findMany({ include: { patient: { select: { id: true, name: true } } }, orderBy: { visitAt: "desc" }, take: 200 }));
});

r.post("/", permit("family", "edit"), async (req, res) => {
  const v = await prisma.familyVisit.create({ data: { ...tenant(), ...schema.parse(req.body) } });
  await audit(req.user!.id, "CREATE", "FamilyVisit", v.id);
  res.status(201).json(v);
});

r.patch("/:id", permit("family", "edit"), async (req, res) => {
  const v = await prisma.familyVisit.update({ where: { id: param(req, "id") }, data: schema.partial().parse(req.body) });
  await audit(req.user!.id, "UPDATE", "FamilyVisit", v.id);
  res.json(v);
});

export default r;
