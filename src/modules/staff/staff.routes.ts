import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma, prismaBase } from "../../lib/prisma.js";
import { currentCenterId, tenant } from "../../lib/tenant.js";
import { HttpError } from "../../middleware/error.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { param } from "../../lib/http.js";
import { ROLES } from "../../lib/permissions.js";

const r = Router();
const select = { id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true };

const staffSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email().transform((s) => s.toLowerCase()),
  phone: z.string().trim().transform((s) => s.replace(/\s/g, "")).optional(),
  role: z.enum(ROLES as [(typeof ROLES)[number], ...(typeof ROLES)[number][]]),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

r.get("/", permit("staff", "view"), async (_req, res) => {
  res.json(await prisma.user.findMany({ select, orderBy: [{ active: "desc" }, { name: "asc" }] }));
});

r.post("/", permit("staff", "full"), async (req, res) => {
  const { password, ...data } = staffSchema.parse(req.body);
  // Plan limit: number of active staff
  const center = await prismaBase.center.findUniqueOrThrow({ where: { id: currentCenterId() } });
  if ((await prisma.user.count({ where: { active: true } })) >= center.maxStaff) throw new HttpError(402, `Your plan allows ${center.maxStaff} staff. Please upgrade to add more.`);
  const user = await prisma.user.create({ data: { ...tenant(), ...data, passwordHash: await bcrypt.hash(password, 10) }, select });
  await audit(req.user!.id, "CREATE", "User", user.id, { role: user.role });
  res.status(201).json(user);
});

r.patch("/:id", permit("staff", "full"), async (req, res) => {
  const { password, ...data } = staffSchema.partial().extend({ active: z.boolean().optional() }).parse(req.body);
  const user = await prisma.user.update({
    where: { id: param(req, "id") },
    data: { ...data, ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}) },
    select,
  });
  await audit(req.user!.id, "UPDATE", "User", user.id, data);
  res.json(user);
});

export default r;
