/**
 * AI Candidate Screener — Backend Entry Point
 * Umurava AI Hackathon | Theme: AI Products for HR Industry
 *
 * Express + TypeScript server with:
 * - MongoDB via Mongoose
 * - Gemini API for AI scoring
 * - File upload handling (CSV, Excel, PDF)
 */

import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import { connectDB } from "./config/db";
import jobRoutes from "./routes/jobs";
import candidateRoutes from "./routes/candidates";
import screeningRoutes from "./routes/screening";
import { errorHandler } from "./middleware/errorHandler";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ── Security & Logging ──────────────────────────────────────────────────────
app.use(helmet());
app.use(morgan("dev"));

// ── Rate Limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: "Too many requests, please try again later." },
});
app.use("/api/", limiter);

// ── CORS ─────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ── Static File Serving (uploads) ────────────────────────────────────────────
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ── Health Check ─────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "AI Candidate Screener API",
    version: "1.0.0",
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/jobs", jobRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/screening", screeningRoutes);

// ── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────────────────────
async function bootstrap() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`\n🚀 AI Screener API running on port ${PORT}`);
      console.log(`📡 Health: http://localhost:${PORT}/api/health`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}\n`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

bootstrap();

export default app;
