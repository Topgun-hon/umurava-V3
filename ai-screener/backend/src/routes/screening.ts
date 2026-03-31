/**
 * Screening API Routes
 * POST /api/screening/:jobId        — Trigger AI screening for a job
 * GET  /api/screening/:jobId        — Get screening results for a job
 * GET  /api/screening/:jobId/export — Export results as JSON
 * DELETE /api/screening/:jobId      — Clear screening results
 */

import { Router, Request, Response } from "express";
import { z } from "zod";
import { ScreeningResult } from "../models/ScreeningResult";
import { Candidate } from "../models/Candidate";
import { runCandidateScreening } from "../services/screeningService";
import { createError } from "../middleware/errorHandler";

const router = Router();

// ── POST /api/screening/:jobId ────────────────────────────────────────────────
// Triggers the full AI screening pipeline
router.post("/:jobId", async (req: Request, res: Response) => {
  const { jobId } = req.params;

  const options = z
    .object({
      shortlistSize: z.number().min(1).max(50).default(10),
      forceRefresh: z.boolean().default(false),
    })
    .parse(req.body);

  // Quick pre-check: make sure there are candidates
  const candidateCount = await Candidate.countDocuments({ jobId });
  if (candidateCount === 0) {
    throw createError(
      "No candidates found for this job. Please upload candidates first.",
      400
    );
  }

  console.log(
    `🚀 Screening triggered for job ${jobId} | ${candidateCount} candidates | shortlist: ${options.shortlistSize}`
  );

  // Run the full AI pipeline (may take 10–60 seconds depending on candidate count)
  const result = await runCandidateScreening(jobId, options);

  res.status(200).json({
    success: true,
    message: `AI screening complete. Evaluated ${result.totalCandidatesEvaluated} candidates.`,
    data: result,
  });
});

// ── GET /api/screening/:jobId ─────────────────────────────────────────────────
router.get("/:jobId", async (req: Request, res: Response) => {
  const result = await ScreeningResult.findOne({
    jobId: req.params.jobId,
    status: "completed",
  })
    .sort({ createdAt: -1 })
    .populate("jobId", "title company scoringWeights");

  if (!result) {
    res.json({
      success: true,
      data: null,
      message: "No screening results found. Run AI screening first.",
    });
    return;
  }

  res.json({ success: true, data: result });
});

// ── GET /api/screening/:jobId/status ─────────────────────────────────────────
router.get("/:jobId/status", async (req: Request, res: Response) => {
  const result = await ScreeningResult.findOne({ jobId: req.params.jobId })
    .sort({ createdAt: -1 })
    .select("status error processingTimeMs totalCandidatesEvaluated");

  res.json({
    success: true,
    data: result || { status: "not_started" },
  });
});

// ── GET /api/screening/:jobId/export ─────────────────────────────────────────
// Download results as JSON
router.get("/:jobId/export", async (req: Request, res: Response) => {
  const result = await ScreeningResult.findOne({
    jobId: req.params.jobId,
    status: "completed",
  }).sort({ createdAt: -1 });

  if (!result) throw createError("No completed screening results found", 404);

  const exportData = {
    exportedAt: new Date().toISOString(),
    jobTitle: result.jobTitle,
    totalEvaluated: result.totalCandidatesEvaluated,
    shortlistSize: result.shortlistSize,
    processingTimeMs: result.processingTimeMs,
    candidates: result.results.map((r) => ({
      rank: r.rank,
      name: r.name,
      score: r.score,
      recommendation: r.recommendation,
      strengths: r.strengths,
      gaps: r.gaps,
      reason: r.reason,
      skillScore: r.skillScore,
      experienceScore: r.experienceScore,
      educationScore: r.educationScore,
      certificationScore: r.certificationScore,
    })),
  };

  res.setHeader("Content-Type", "application/json");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="screening-results-${req.params.jobId}.json"`
  );
  res.json(exportData);
});

// ── DELETE /api/screening/:jobId ──────────────────────────────────────────────
router.delete("/:jobId", async (req: Request, res: Response) => {
  const result = await ScreeningResult.deleteMany({ jobId: req.params.jobId });
  res.json({
    success: true,
    message: `Cleared ${result.deletedCount} screening result(s)`,
  });
});

export default router;
