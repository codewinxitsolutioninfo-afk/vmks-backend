import { env } from "./config/env.js";
import { app } from "./app.js";
import { ensurePatientFileTables } from "./lib/ensure-tables.js";

await ensurePatientFileTables();

app.listen(env.PORT, () => {
  console.log(`Vyasan Mukti API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
