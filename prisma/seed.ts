// npm run db:seed — creates the platform owner (Super Admin), a demo centre with one user per role,
// wards/beds, medicines and settings, plus a second demo centre to show that data stays separate.
// Change every password after the first login.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) });
const hash = (p: string) => bcrypt.hash(p, 10);

async function seedCenter(c: { name: string; code: string; city: string; upiId: string; plan: "TRIAL" | "BASIC" | "STANDARD" | "PREMIUM"; maxBeds: number; maxStaff: number },
  users: { name: string; email: string; phone: string; role: "ADMIN" | "ACCOUNTANT" | "DOCTOR" | "COUNSELLOR" | "NURSE"; password: string }[],
  wards: { name: string; gender: "MALE" | "FEMALE" | null; beds: number; prefix: string }[]) {
  const paidUntil = new Date(Date.now() + 365 * 864e5);
  const center = await prisma.center.upsert({ where: { code: c.code }, update: {}, create: { ...c, paidUntil } });
  const centerId = center.id;
  for (const { password, ...u } of users)
    await prisma.user.upsert({ where: { email: u.email }, update: {}, create: { ...u, centerId, passwordHash: await hash(password) } });

  if ((await prisma.ward.count({ where: { centerId } })) === 0) {
    for (const w of wards) {
      const ward = await prisma.ward.create({ data: { centerId, name: w.name, gender: w.gender } });
      await prisma.bed.createMany({ data: Array.from({ length: w.beds }, (_, i) => ({ centerId, wardId: ward.id, number: `${w.prefix}-${i + 1}` })) });
    }
  }
  if ((await prisma.medicine.count({ where: { centerId } })) === 0) {
    await prisma.medicine.createMany({ data: [
      { name: "Chlordiazepoxide", form: "Tablet", strength: "25 mg", reorderAt: 100 },
      { name: "Thiamine", form: "Tablet", strength: "100 mg", reorderAt: 150 },
      { name: "Naltrexone", form: "Tablet", strength: "50 mg", reorderAt: 60 },
      { name: "Buprenorphine", form: "Sublingual tab", strength: "2 mg", reorderAt: 40 },
      { name: "Multivitamin B-complex", form: "Tablet", reorderAt: 200 },
      { name: "Lorazepam", form: "Tablet", strength: "2 mg", reorderAt: 30 },
      { name: "Nicotine gum", form: "Gum", strength: "2 mg", reorderAt: 50 },
      { name: "Ondansetron", form: "Tablet", strength: "4 mg", reorderAt: 50 },
    ].map((m) => ({ ...m, centerId })) });
  }
  const settings: Record<string, string> = {
    centerName: c.name, upiId: c.upiId,
    feeAdmission: "2000", feeMonthlyStay: "18000", feeDetoxPerDay: "1200", feeOpdSession: "500",
  };
  for (const [key, value] of Object.entries(settings))
    await prisma.setting.upsert({ where: { centerId_key: { centerId, key } }, update: {}, create: { centerId, key, value } });
  return center;
}

async function main() {
  // Platform owner: sees only the "Centres" page, never patient data.
  await prisma.user.upsert({ where: { email: "owner@vyasanmukti.in" }, update: {},
    create: { name: "Platform Owner", email: "owner@vyasanmukti.in", phone: "9000000001", role: "SUPER_ADMIN", passwordHash: await hash("Owner@123") } });

  await seedCenter(
    { name: "Vyasan Mukti Kendra", code: "VMK", city: "Pune", upiId: "vyasanmukti@upi", plan: "STANDARD", maxBeds: 80, maxStaff: 25 },
    [
      { name: "Admin", email: "admin@vyasanmukti.in", phone: "9822011223", role: "ADMIN", password: "Admin@123" },
      { name: "Accountant / Partner", email: "accounts@vyasanmukti.in", phone: "9552013131", role: "ACCOUNTANT", password: "Accounts@123" },
      { name: "Doctor", email: "doctor@vyasanmukti.in", phone: "9822044556", role: "DOCTOR", password: "Doctor@123" },
      { name: "Counsellor", email: "counsellor@vyasanmukti.in", phone: "9730012121", role: "COUNSELLOR", password: "Counsellor@123" },
      { name: "Nurse", email: "nurse@vyasanmukti.in", phone: "9665078787", role: "NURSE", password: "Nurse@123" },
    ],
    [
      { name: "Men's Ward A", gender: "MALE", beds: 12, prefix: "A" },
      { name: "Men's Ward B", gender: "MALE", beds: 10, prefix: "B" },
      { name: "Women's Ward", gender: "FEMALE", beds: 6, prefix: "W" },
      { name: "Detox Unit", gender: null, beds: 4, prefix: "D" },
    ],
  );

  await seedCenter(
    { name: "Navjeevan Kendra", code: "NK", city: "Nashik", upiId: "navjeevan@upi", plan: "BASIC", maxBeds: 30, maxStaff: 8 },
    [{ name: "Navjeevan Admin", email: "admin@navjeevan.in", phone: "9822099999", role: "ADMIN", password: "Admin@123" }],
    [{ name: "General Ward", gender: null, beds: 10, prefix: "G" }],
  );

  console.log("Seed done.\n  Platform owner: owner@vyasanmukti.in / Owner@123\n  Centre 1 admin: admin@vyasanmukti.in / Admin@123\n  Centre 2 admin: admin@navjeevan.in / Admin@123\nChange the passwords after the first login.");
}

main().finally(() => prisma.$disconnect());
