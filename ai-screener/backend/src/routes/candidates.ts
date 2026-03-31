/**
 * Candidates API Routes
 * POST /api/candidates/upload/:jobId  — Upload CSV/Excel/PDF file(s)
 * POST /api/candidates/manual/:jobId  — Add a single candidate manually
 * GET  /api/candidates/:jobId         — List candidates for a job
 * DELETE /api/candidates/:id          — Remove a candidate
 * DELETE /api/candidates/job/:jobId   — Remove all candidates for a job
 */

import { Router, Request, Response } from "express";
import path from "path";
import { z } from "zod";
import { Candidate } from "../models/Candidate";
import { Job } from "../models/Job";
import { uploadMiddleware, cleanupUploadedFile } from "../middleware/upload";
import { parseCSV, parseExcel, parsePDF, ParsedCandidate } from "../services/candidateParser";
import { createError } from "../middleware/errorHandler";

const router = Router();

// ── POST /api/candidates/upload/:jobId ────────────────────────────────────────
// Handles CSV, Excel (single file), or PDF (single or multiple files)
router.post(
  "/upload/:jobId",
  uploadMiddleware.array("files", 20),
  async (req: Request, res: Response) => {
    const { jobId } = req.params;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      throw createError("No files uploaded", 400);
    }

    // Validate job exists
    const job = await Job.findById(jobId);
    if (!job) throw createError("Job not found", 404);

    const parsedCandidates: ParsedCandidate[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase();
      try {
        if (ext === ".csv") {
          const results = parseCSV(file.path);
          parsedCandidates.push(...results);
        } else if (ext === ".xlsx" || ext === ".xls") {
          const results = parseExcel(file.path);
          parsedCandidates.push(...results);
        } else if (ext === ".pdf") {
          const results = await parsePDF(file.path);
          parsedCandidates.push(...results);
        } else {
          errors.push(`Unsupported file type: ${file.originalname}`);
        }
      } catch (err: any) {
        errors.push(`Error parsing ${file.originalname}: ${err.message}`);
      } finally {
        // Always clean up temp files
        cleanupUploadedFile(file.path);
      }
    }

    if (parsedCandidates.length === 0) {
      throw createError(
        `No valid candidates parsed. ${errors.join("; ")}`,
        400
      );
    }

    // Filter out candidates with no name
    const validCandidates = parsedCandidates.filter(
      (c) => c.name && c.name.trim().length > 0
    );

    // Bulk insert into MongoDB
    const sourceTypeMap: Record<string, "csv" | "excel" | "pdf" | "manual"> = {
      ".csv": "csv",
      ".xlsx": "excel",
      ".xls": "excel",
      ".pdf": "pdf",
    };

    const candidateDocs = validCandidates.map((c) => {
      const ext = path.extname(c.sourceFileName || "").toLowerCase();
      return {
        jobId,
        name: c.name,
        email: c.email,
        phone: c.phone,
        location: c.location,
        skills: c.skills,
        totalExperienceYears: c.totalExperienceYears,
        workExperience: c.workExperience,
        education: c.education,
        certifications: c.certifications,
        languages: c.languages,
        summary: c.summary,
        rawResumeText: c.rawResumeText,
        sourceType: sourceTypeMap[ext] || "csv",
        sourceFileName: c.sourceFileName,
      };
    });

    const inserted = await Candidate.insertMany(candidateDocs, { ordered: false });

    res.status(201).json({
      success: true,
      message: `Successfully imported ${inserted.length} candidate(s)`,
      data: {
        imported: inserted.length,
        skipped: parsedCandidates.length - inserted.length,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  }
);

// ── POST /api/candidates/manual/:jobId ───────────────────────────────────────
// Add a single candidate manually (useful for testing or small batches)
const ManualCandidateSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  skills: z.array(z.string()).default([]),
  totalExperienceYears: z.number().min(0).default(0),
  workExperience: z
    .array(
      z.object({
        company: z.string(),
        title: z.string(),
        yearsInRole: z.number().optional(),
        description: z.string().optional(),
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string(),
        field: z.string(),
        institution: z.string(),
        graduationYear: z.number().optional(),
      })
    )
    .default([]),
  certifications: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  summary: z.string().optional(),
});

router.post("/manual/:jobId", async (req: Request, res: Response) => {
  const { jobId } = req.params;

  const job = await Job.findById(jobId);
  if (!job) throw createError("Job not found", 404);

  const validated = ManualCandidateSchema.parse(req.body);
  const candidate = await Candidate.create({
    ...validated,
    jobId,
    sourceType: "manual",
  });

  res.status(201).json({
    success: true,
    message: "Candidate added successfully",
    data: candidate,
  });
});

// ── GET /api/candidates/:jobId ────────────────────────────────────────────────
router.get("/:jobId", async (req: Request, res: Response) => {
  const { jobId } = req.params;
  const { limit = "50", page = "1" } = req.query;

  const pageNum = Math.max(1, parseInt(String(page)));
  const limitNum = Math.min(200, parseInt(String(limit)));

  const [candidates, total] = await Promise.all([
    Candidate.find({ jobId }).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
    Candidate.countDocuments({ jobId }),
  ]);

  res.json({
    success: true,
    data: candidates,
    meta: { total, page: pageNum, limit: limitNum },
  });
});

// ── DELETE /api/candidates/:id ────────────────────────────────────────────────
router.delete("/:id", async (req: Request, res: Response) => {
  const candidate = await Candidate.findByIdAndDelete(req.params.id);
  if (!candidate) throw createError("Candidate not found", 404);

  res.json({ success: true, message: "Candidate deleted" });
});

// ── DELETE /api/candidates/job/:jobId ─────────────────────────────────────────
router.delete("/job/:jobId", async (req: Request, res: Response) => {
  const result = await Candidate.deleteMany({ jobId: req.params.jobId });
  res.json({
    success: true,
    message: `Deleted ${result.deletedCount} candidate(s)`,
  });
});

export default router;
