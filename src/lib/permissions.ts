// Single source of truth for roles, their order (hierarchy) and what each role can do in each module.
// Shared by backend (src/lib/permissions.ts) and frontend (src/lib/permissions.ts) — keep both copies the same.

/** SUPER_ADMIN is the SaaS owner (no centre). The other 5 roles work inside one centre. */
export type Role = "SUPER_ADMIN" | "ADMIN" | "ACCOUNTANT" | "DOCTOR" | "COUNSELLOR" | "NURSE";
export type CenterRole = Exclude<Role, "SUPER_ADMIN">;

/** Centre roles, top to bottom: Admin → Accountant / Partner → Doctor → Counsellor & Nurse (same level). */
export const ROLES: CenterRole[] = ["ADMIN", "ACCOUNTANT", "DOCTOR", "COUNSELLOR", "NURSE"];

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin (owner)", ADMIN: "Admin", ACCOUNTANT: "Accountant / Partner", DOCTOR: "Doctor", COUNSELLOR: "Counsellor", NURSE: "Nurse",
};

/** 0 = SaaS owner, 1 = centre Admin … Counsellor and Nurse share level 4. */
export const ROLE_LEVEL: Record<Role, number> = { SUPER_ADMIN: 0, ADMIN: 1, ACCOUNTANT: 2, DOCTOR: 3, COUNSELLOR: 4, NURSE: 4 };

/** full = view, add, edit, delete · edit = view, add, edit · view = read only · none = hidden */
export type Access = "full" | "edit" | "view" | "none";

export type ModuleKey =
  | "dashboard" | "patients" | "admissions" | "counselling" | "treatment" | "dailyCare"
  | "medicines" | "billing" | "followUps" | "family" | "reports" | "staff" | "settings";

//                                     Admin    Accountant  Doctor   Counsellor  Nurse
const M = (a: Access, b: Access, c: Access, d: Access, e: Access): Record<CenterRole, Access> =>
  ({ ADMIN: a, ACCOUNTANT: b, DOCTOR: c, COUNSELLOR: d, NURSE: e });

export const PERMISSIONS: Record<ModuleKey, Record<CenterRole, Access>> = {
  dashboard:   M("full", "view", "view", "view", "view"),
  patients:    M("full", "view", "edit", "edit", "view"),
  admissions:  M("full", "view", "edit", "none", "edit"),
  counselling: M("full", "none", "view", "edit", "none"),
  treatment:   M("full", "none", "edit", "edit", "none"),
  dailyCare:   M("full", "none", "view", "none", "edit"),
  medicines:   M("full", "view", "edit", "none", "edit"),
  billing:     M("full", "edit", "none", "none", "none"),
  followUps:   M("full", "none", "view", "edit", "none"),
  family:      M("full", "none", "none", "edit", "edit"),
  reports:     M("full", "view", "view", "none", "none"),
  staff:       M("full", "view", "none", "none", "none"),
  settings:    M("full", "none", "none", "none", "none"),
};

export const access = (role: Role, module: ModuleKey): Access => (role === "SUPER_ADMIN" ? "none" : PERMISSIONS[module][role]);

export const can = (role: Role, module: ModuleKey, need: Exclude<Access, "none"> = "view") => {
  const order: Access[] = ["none", "view", "edit", "full"];
  return order.indexOf(access(role, module)) >= order.indexOf(need);
};

/** Menu items each role sees. The Super Admin only sees the SaaS "Centres" page. */
export const ROLE_ACCESS: Record<Role, string[]> = {
  SUPER_ADMIN: ["centres"],
  ...(Object.fromEntries(ROLES.map((r) => [r, (Object.keys(PERMISSIONS) as ModuleKey[]).filter((m) => PERMISSIONS[m][r] !== "none")])) as Record<CenterRole, string[]>),
};

/** SaaS plans. Prices are examples — set your own. */
export const PLANS = {
  TRIAL:    { label: "Free trial (14 days)", maxBeds: 40,  maxStaff: 10,  pricePerMonth: 0 },
  BASIC:    { label: "Basic",               maxBeds: 30,  maxStaff: 8,   pricePerMonth: 1999 },
  STANDARD: { label: "Standard",            maxBeds: 80,  maxStaff: 25,  pricePerMonth: 3999 },
  PREMIUM:  { label: "Premium",             maxBeds: 300, maxStaff: 100, pricePerMonth: 7999 },
} as const;
export type PlanKey = keyof typeof PLANS;
