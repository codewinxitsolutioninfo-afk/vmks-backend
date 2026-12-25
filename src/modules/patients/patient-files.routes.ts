import express, { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { tenant } from "../../lib/tenant.js";
import { permit } from "../../middleware/auth.js";
import { HttpError } from "../../middleware/error.js";
import { audit } from "../../lib/audit.js";
import { param } from "../../lib/http.js";

// Mounted at /api/patients/:id/files
const r = Router({ mergeParams: true });

const uploadQuery = z.object({
  kind: z.enum(["PHOTO", "CONSENT"]),
  title: z.string().trim().min(1).max(150).default("Signed consent form"),
});

/** The real type, read from the first bytes. The type the browser sends can be wrong or faked. */
function fileType(b: Buffer) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("latin1", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

// POST /api/patients/:id/files?kind=PHOTO|CONSENT&title=  (body: the file itself)
r.post("/", permit("patients", "edit"), express.raw({ type: () => true, limit: "8mb" }), async (req, res) => {
  const { kind, title } = uploadQuery.parse(req.query);
  const patientId = param(req, "id");
  const data = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const mime = fileType(data);
  if (!mime) throw new HttpError(400, "Please choose a photo (JPG, PNG) or a PDF");
  if (kind === "PHOTO" && mime === "application/pdf") throw new HttpError(400, "The patient photo must be a picture, not a PDF");
  await prisma.patient.findUniqueOrThrow({ where: { id: patientId }, select: { id: true } }); // must be this centre's patient

  const file = await prisma.patientFile.create({ data: { ...tenant(), patientId, kind, mime, size: data.length, data: new Uint8Array(data) }, select: { id: true } });
  const url = `/api/patients/${patientId}/files/${file.id}`;
  if (kind === "PHOTO") {
    await prisma.patient.update({ where: { id: patientId }, data: { photoUrl: url } });
    await prisma.patientFile.deleteMany({ where: { patientId, kind, id: { not: file.id } } }); // only the newest photo is kept
  } else {
    await prisma.consent.create({ data: { ...tenant(), patientId, title, fileUrl: url, signedDate: new Date() } });
  }
  await audit(req.user!.id, "CREATE", "PatientFile", file.id, { patientId, kind });
  res.status(201).json({ id: file.id, url });
});

r.get("/:fileId", permit("patients", "view"), async (req, res) => {
  const file = await prisma.patientFile.findFirstOrThrow({ where: { id: param(req, "fileId"), patientId: param(req, "id") } });
  if (file.kind === "CONSENT") await audit(req.user!.id, "VIEW", "PatientFile", file.id);
  res.set({
    "Content-Type": file.mime,
    "Content-Disposition": "inline",
    "Cache-Control": "private, max-age=3600",
    // The website is on another domain than this API, so its <img> tags need this
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.send(Buffer.from(file.data));
});

// Remove a wrongly uploaded consent form
r.delete("/:fileId", permit("patients", "full"), async (req, res) => {
  const id = param(req, "fileId");
  const patientId = param(req, "id");
  await prisma.patientFile.delete({ where: { id, patientId, kind: "CONSENT" } });
  await prisma.consent.deleteMany({ where: { patientId, fileUrl: `/api/patients/${patientId}/files/${id}` } });
  await audit(req.user!.id, "DELETE", "PatientFile", id, { patientId });
  res.json({ ok: true });
});

export default r;
