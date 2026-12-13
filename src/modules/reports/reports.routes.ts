import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";

const r = Router();
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// GET /api/reports/dashboard — the six numbers on the dashboard
r.get("/dashboard", permit("dashboard", "view"), async (req, res) => {
  const today = startOfToday();
  const tomorrow = new Date(today.getTime() + 864e5);
  const [inCenter, beds, freeBeds, sessionsToday, followUpsDue, admittedToday, unpaid] = await Promise.all([
    prisma.patient.count({ where: { status: "ADMITTED" } }),
    prisma.bed.count(),
    prisma.bed.count({ where: { occupied: false } }),
    prisma.counsellingSession.count({ where: { startsAt: { gte: today, lt: tomorrow } } }),
    prisma.followUp.count({ where: { doneDate: null, dueDate: { lt: tomorrow } } }),
    prisma.admission.count({ where: { admitDate: { gte: today, lt: tomorrow } } }),
    prisma.invoice.findMany({ where: { status: { not: "PAID" } }, include: { payments: true } }),
  ]);
  // Money is shown only to roles that can see billing
  const showMoney = req.user!.role === "ADMIN" || req.user!.role === "ACCOUNTANT";
  const pendingAmount = unpaid.reduce((s, i) => s + Number(i.total) - Number(i.discount) - i.payments.reduce((a, p) => a + Number(p.amount), 0), 0);
  res.json({ inCenter, beds, freeBeds, sessionsToday, followUpsDue, admittedToday, ...(showMoney ? { pendingInvoices: unpaid.length, pendingAmount } : {}) });
});

// GET /api/reports/monthly?months=6 — admissions, discharges, relapses, revenue per month
r.get("/monthly", permit("reports", "view"), async (req, res) => {
  const months = Math.min(24, Number(req.query.months ?? 6));
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() - i);
    const end = new Date(d); end.setMonth(end.getMonth() + 1);
    const range = { gte: d, lt: end };
    const [admissions, discharges, relapses, pay] = await Promise.all([
      prisma.admission.count({ where: { admitDate: range } }),
      prisma.admission.count({ where: { dischargeDate: range } }),
      prisma.followUp.count({ where: { relapse: true, doneDate: range } }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: range } }),
    ]);
    const showMoney = req.user!.role !== "DOCTOR";
    out.push({ month: d.toISOString().slice(0, 7), admissions, discharges, relapses, ...(showMoney ? { revenue: Number(pay._sum.amount ?? 0) } : {}) });
  }
  res.json(out);
});

// GET /api/reports/substances — patients by main substance
r.get("/substances", permit("reports", "view"), async (_req, res) => {
  const rows = await prisma.patient.groupBy({ by: ["addictionType"], _count: { _all: true } });
  res.json(rows.map((x) => ({ label: x.addictionType, value: x._count._all })).sort((a, b) => b.value - a.value));
});

export default r;
