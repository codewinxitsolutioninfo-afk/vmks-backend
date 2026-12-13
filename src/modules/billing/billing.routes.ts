import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { permit } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { tenant } from "../../lib/tenant.js";
import { param } from "../../lib/http.js";

const r = Router();

const item = z.object({ label: z.string(), qty: z.coerce.number().positive(), rate: z.coerce.number().min(0) });

async function nextNumber() {
  const count = await prisma.invoice.count();
  return `INV-${String(count + 1).padStart(4, "0")}`;
}

async function refreshStatus(invoiceId: string) {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { payments: true } });
  const paid = inv.payments.reduce((s, p) => s + Number(p.amount), 0);
  const due = Number(inv.total) - Number(inv.discount);
  const status = paid >= due ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID";
  return prisma.invoice.update({ where: { id: invoiceId }, data: { status }, include: { payments: true, patient: true } });
}

r.get("/invoices", permit("billing", "view"), async (req, res) => {
  res.json(await prisma.invoice.findMany({
    where: req.query.status ? { status: String(req.query.status) as never } : {},
    include: { patient: { select: { id: true, name: true, regNo: true } }, payments: true },
    orderBy: { createdAt: "desc" },
  }));
});

r.get("/invoices/:id", permit("billing", "view"), async (req, res) => {
  res.json(await prisma.invoice.findUniqueOrThrow({ where: { id: param(req, "id") }, include: { patient: true, payments: true } }));
});

r.post("/invoices", permit("billing", "edit"), async (req, res) => {
  const d = z.object({ patientId: z.string(), items: z.array(item).min(1), discount: z.coerce.number().min(0).default(0), dueDate: z.coerce.date().optional() }).parse(req.body);
  const total = d.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const inv = await prisma.invoice.create({ data: { ...tenant(), ...d, number: await nextNumber(), total } });
  await audit(req.user!.id, "CREATE", "Invoice", inv.id);
  res.status(201).json(inv);
});

// POST /api/billing/invoices/:id/payments — record cash / UPI / card / bank payment
r.post("/invoices/:id/payments", permit("billing", "edit"), async (req, res) => {
  const d = z.object({ amount: z.coerce.number().positive(), mode: z.enum(["CASH", "UPI", "CARD", "BANK"]), reference: z.string().optional() }).parse(req.body);
  const id = param(req, "id");
  const p = await prisma.payment.create({ data: { ...tenant(), ...d, invoiceId: id } });
  await audit(req.user!.id, "CREATE", "Payment", p.id, { amount: d.amount, mode: d.mode });
  res.status(201).json(await refreshStatus(id));
});

// Only Admin can delete a payment (refund / correction)
r.delete("/payments/:id", permit("billing", "full"), async (req, res) => {
  const p = await prisma.payment.delete({ where: { id: param(req, "id") } });
  await audit(req.user!.id, "DELETE", "Payment", p.id);
  res.json(await refreshStatus(p.invoiceId));
});

export default r;
