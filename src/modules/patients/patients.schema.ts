import { z } from "zod";

const phone = z.string().trim().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"));

export const patientCreate = z.object({
  name: z.string().trim().min(2, "Enter full name"),
  dob: z.coerce.date().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  phone,
  address: z.string().optional(),
  photoUrl: z.url().optional(),
  aadhaarLast4: z.string().regex(/^\d{4}$/).optional(),
  addictionType: z.string().min(2),
  addictionYears: z.coerce.number().int().min(0).optional(),
  substances: z.string().optional(),
  medicalHistory: z.string().optional(),
  allergies: z.string().optional(),
  guardianName: z.string().min(2),
  guardianRelation: z.string().optional(),
  guardianPhone: phone,
  status: z.enum(["ADMITTED", "OPD", "DISCHARGED", "RELAPSED", "FOLLOW_UP"]).default("OPD"),
  soberSince: z.coerce.date().optional(),
});

export const patientUpdate = patientCreate.partial();
