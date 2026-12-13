import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { api } from "./routes.js";
import { errorHandler, notFound } from "./middleware/error.js";

export const app = express();

app.set("trust proxy", 1); // behind Hostinger / Nginx proxy
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGINS, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use("/api", api);
app.use(notFound);
app.use(errorHandler);
