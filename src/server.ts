import { env } from "./config/env.js";
import { app } from "./app.js";
import { ensurePatientFileTables } from "./lib/ensure-tables.js";

app.listen(env.PORT, () => {
  console.log(`Vyasan Mukti API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// No top-level `await` in this file: Hostinger can load it with require(), which fails on a module that uses it.
// Never rejects; it logs its own errors.
void ensurePatientFileTables();
