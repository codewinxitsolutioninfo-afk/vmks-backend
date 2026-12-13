import bcrypt from "bcryptjs";
import { prismaBase } from "../../lib/prisma.js";
import { PLANS, type PlanKey } from "../../lib/permissions.js";
import { HttpError } from "../../middleware/error.js";

/** Short unique code from the centre name, used in registration numbers (e.g. "Navjeevan Kendra" → NK, NK2…). */
async function uniqueCode(name: string) {
  const base = name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).join("").toUpperCase().slice(0, 5) || "VMK";
  for (let i = 0; i < 100; i++) {
    const code = i === 0 ? base : `${base}${i + 1}`;
    if (!(await prismaBase.center.findUnique({ where: { code } }))) return code;
  }
  throw new HttpError(409, "Could not create a centre code");
}

export interface NewCenter {
  name: string; city?: string; phone?: string; email?: string; plan: PlanKey; paidUntil?: Date;
  adminName: string; adminEmail: string; adminPhone?: string; adminPassword: string;
}

/** Creates a centre, its first Admin and default settings in one transaction. */
export async function createCenter(d: NewCenter) {
  if (await prismaBase.user.findUnique({ where: { email: d.adminEmail } })) throw new HttpError(409, "This email is already registered");
  const code = await uniqueCode(d.name);
  const limits = PLANS[d.plan];
  const passwordHash = await bcrypt.hash(d.adminPassword, 10);
  return prismaBase.$transaction(async (tx) => {
    const center = await tx.center.create({
      data: { name: d.name, code, city: d.city, phone: d.phone, email: d.email, plan: d.plan, maxBeds: limits.maxBeds, maxStaff: limits.maxStaff, paidUntil: d.paidUntil },
    });
    const admin = await tx.user.create({ data: { centerId: center.id, name: d.adminName, email: d.adminEmail, phone: d.adminPhone, role: "ADMIN", passwordHash } });
    await tx.setting.createMany({ data: [
      { centerId: center.id, key: "centerName", value: d.name },
      { centerId: center.id, key: "feeAdmission", value: "2000" },
      { centerId: center.id, key: "feeMonthlyStay", value: "18000" },
      { centerId: center.id, key: "feeDetoxPerDay", value: "1200" },
      { centerId: center.id, key: "feeOpdSession", value: "500" },
    ] });
    return { center, admin };
  });
}
