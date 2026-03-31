/**
 * Jobs API Routes
 * GET    /api/jobs           — List all jobs
 * POST   /api/jobs           — Create a new job
 * GET    /api/jobs/:id       — Get single job
 * PUT    /api/jobs/:id       — Update a job
 * DELETE /api/jobs/:id       — Delete a job (soft-closes)
 * PATCH  /api/jobs/:id/status — Change job status
 */

import { Router, Request, Response } from "express";
import { z } from "zod";
import { Job } from "../models/Job";
import { createError } from "../middleware/errorHandler";

const router = Router();

// ── Validation Schema ─────────────────────────────────────────────────────────
const ScoringWeightsSchema = z
  .object({
    skills: z.number().min(0).max(100),
    experience: z.number().min(0).max(100),
    education: z.number().min(0).max(100),
    certifications: z.number().min(0).max(100),
  })
  .refine(
    (w) => w.skills + w.experience + w.education + w.certifications === 100,
    { message: "Scoring weights must sum to exactly 100" }
  );

const JobSchema = z.object({
  title: z.string().min(2).max(200),
  company: z.string().min(1),
  department: z.string().min(1),
  location: z.string().min(1),
  employmentType: z
    .enum(["full-time", "part-time", "contract", "internship"])
    .default("full-time"),
  description: z.string().min(20).max(5000),
  requiredSkills: z.array(z.string()).min(1),
  niceToHaveSkills: z.array(z.string()).default([]),
  minExperienceYears: z.number().min(0),
  maxExperienceYears: z.number().optional(),
  educationRequirement: z.string().min(1),
  certifications: z.array(z.string()).default([]),
  salaryRange: z
    .object({ min: z.number(), max: z.number(), currency: z.string().default("USD") })
    .optional(),
  scoringWeights: ScoringWeightsSchema.default({
    skills: 40,
    experience: 35,
    education: 15,
    certifications: 10,
  }),
  status: z.enum(["draft", "active", "closed"]).default("active"),
});

// ── GET /api/jobs ─────────────────────────────────────────────────────────────
router.get("/", async (req: Request, res: Response) => {
  const { status, search, limit = "20", page = "1" } = req.query;

  const filter: Record<string, any> = {};
  if (status) filter.status = status;
  if (search) filter.$text = { $search: String(search) };

  const pageNum = Math.max(1, parseInt(String(page)));
  const limitNum = Math.min(50, parseInt(String(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Job.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: jobs,
    meta: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
  });
});

// ── POST /api/jobs ────────────────────────────────────────────────────────────
router.post("/", async (req: Request, res: Response) => {
  const validated = JobSchema.parse(req.body);
  const job = await Job.create(validated);

  res.status(201).json({
    success: true,
    message: "Job created successfully",
    data: job,
  });
});

// ── GET /api/jobs/:id ─────────────────────────────────────────────────────────
router.get("/:id", async (req: Request, res: Response) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw createError("Job not found", 404);

  res.json({ success: true, data: job });
});

// ── PUT /api/jobs/:id ─────────────────────────────────────────────────────────
router.put("/:id", async (req: Request, res: Response) => {
  const validated = JobSchema.partial().parse(req.body);
  const job = await Job.findByIdAndUpdate(req.params.id, validated, { new: true, runValidators: true });
  if (!job) throw createError("Job not found", 404);

  res.json({ success: true, message: "Job updated successfully", data: job });
});

// ── DELETE /api/jobs/:id ──────────────────────────────────────────────────────
router.delete("/:id", async (req: Request, res: Response) => {
  const job = await Job.findByIdAndUpdate(
    req.params.id,
    { status: "closed" },
    { new: true }
  );
  if (!job) throw createError("Job not found", 404);

  res.json({ success: true, message: "Job closed successfully" });
});

// ── PATCH /api/jobs/:id/status ────────────────────────────────────────────────
router.patch("/:id/status", async (req: Request, res: Response) => {
  const { status } = z
    .object({ status: z.enum(["draft", "active", "closed"]) })
    .parse(req.body);

  const job = await Job.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!job) throw createError("Job not found", 404);

  res.json({ success: true, data: job });
});

export default router;
