import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { authRoutes } from "./routes/authRoutes.js";
import { eventRoutes } from "./routes/eventRoutes.js";
import { bookingRoutes } from "./routes/bookingRoutes.js";
import { errorHandler, responseEnvelope } from "./middleware/errorHandler.js";
import { seedDemo } from "./seed.js";
import { startLockCleanup } from "./jobs/lockCleanup.js";
const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet());
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({ origin: (origin, done) => {
  if (!origin || allowedOrigins.includes(origin)) return done(null, true);
  return done(Object.assign(new Error("This frontend origin is not allowed"), { status: 403 }));
} }));
app.use(express.json({ limit: "1mb" }));
app.use((req, _res, next) => {
  console.info(`${req.method} ${req.path}`);
  next();
});
app.use(responseEnvelope);
app.get("/api/v1/health", (_req, res) => res.locals.ok({ status: "ok" }));
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1", bookingRoutes);
app.use(errorHandler);
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required. Add it to backend/.env");
await mongoose.connect(uri);
console.log("MongoDB connected");
await seedDemo();
startLockCleanup();
const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`TicketDrop API listening on :${port}`));
