import { Router } from "express";
import { requireAuth } from "./middleware/auth.js";
import auth from "./modules/auth/auth.routes.js";
import staff from "./modules/staff/staff.routes.js";
import patients from "./modules/patients/patients.routes.js";
import assessments from "./modules/assessments/assessments.routes.js";
import admissions from "./modules/admissions/admissions.routes.js";
import counselling from "./modules/counselling/counselling.routes.js";
import treatment from "./modules/treatment/treatment.routes.js";
import vitals from "./modules/vitals/vitals.routes.js";
import medicines from "./modules/medicines/medicines.routes.js";
import billing from "./modules/billing/billing.routes.js";
import followUps from "./modules/follow-ups/follow-ups.routes.js";
import family from "./modules/family/family.routes.js";
import reports from "./modules/reports/reports.routes.js";
import settings from "./modules/settings/settings.routes.js";
import platform from "./modules/platform/platform.routes.js";

export const api = Router();

api.use("/auth", auth);           // login is open; everything below needs a signed-in user
api.use(requireAuth);
api.use("/staff", staff);
api.use("/patients", patients);
api.use("/assessments", assessments);
api.use("/admissions", admissions);
api.use("/sessions", counselling);
api.use("/treatment-plans", treatment);
api.use("/vitals", vitals);
api.use("/medicines", medicines);
api.use("/billing", billing);
api.use("/follow-ups", followUps);
api.use("/family-visits", family);
api.use("/reports", reports);
api.use("/settings", settings);
api.use("/platform", platform);   // Super Admin only
