import { z } from "zod";

// Limits match the database columns, so a value that is too long gets a clear message instead of a server error.
const text = (label: string, max = 191) => z.string().trim().max(max, `${label} is too long (maximum ${max} letters)`);
const day = (label: string) => z.coerce.date(`Check the ${label}`)
  .min(new Date("1900-01-01"), `Check the ${label}: the year is wrong`)
  .max(new Date("2100-01-01"), `Check the ${label}: the year is wrong`);

const phone = z.string().trim().transform((s) => s.replace(/\s/g, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"));

export const patientCreate = z.object({
  name: text("Name").min(2, "Enter full name"),
  dob: day("date of birth").refine((d) => d <= new Date(), "Date of birth cannot be in the future").optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  phone,
  address: text("Address", 10000).optional(),
  photoUrl: z.url().optional(),
  aadhaar: z.string().transform((s) => s.replace(/[\s-]/g, "")).pipe(z.string().regex(/^\d{12}$/, "Aadhaar number must be 12 digits")).optional(),
  aadhaarLast4: z.string().regex(/^\d{4}$/).optional(),
  addictionType: text("Main substance").min(2, "Select the main substance"),
  addictionYears: z.coerce.number().int().min(0).max(100, "Check the years of use").optional(),
  substances: text("Other substances", 10000).optional(),
  medicalHistory: text("Medical history", 10000).optional(),
  allergies: text("Allergies").optional(),
  guardianName: text("Guardian name").min(2, "Enter guardian name"),
  guardianRelation: text("Relation").optional(),
  guardianPhone: phone,
  status: z.enum(["ADMITTED", "OPD", "DISCHARGED", "RELAPSED", "FOLLOW_UP"]).default("OPD"),
  soberSince: day("sober since date").optional(),
});

export const patientUpdate = patientCreate.partial();
