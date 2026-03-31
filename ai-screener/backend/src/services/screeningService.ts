/**
 * Screening Service — Orchestrates end-to-end candidate evaluation
 *
 * Responsibilities:
 * 1. Fetch job and candidates from MongoDB
 * 2. Chunk large candidate pools into batches (Gemini token limits)
 * 3. Call Gemini evaluator
 * 4. Merge batch results and re-rank globally
 * 5. Persist final ScreeningResult to MongoDB
 */

import mongoose from "mongoose";
import { Job, IJob } from "../models/Job";
import { Candidate, ICandidate } from "../models/Candidate";
import { ScreeningResult, CandidateResult } from "../models/ScreeningResult";
import { evaluateCandidatesWithGemini } from "./geminiService";

// Gemini can handle ~30 structured candidates per call before context bloat
const BATCH_SIZE = 25;

interface ScreeningOptions {
  shortlistSize?: number;   // How many top candidates to return (default: 10)
  forceRefresh?: boolean;   // Overwrite existing results (default: false)
}

/**
 * Main screening orchestrator.
 * Returns the persisted ScreeningResult document.
 */
export async function runCandidateScreening(
  jobId: string,
  options: ScreeningOptions = {}
): Promise<typeof ScreeningResult.prototype> {
  const { shortlistSize = 10, forceRefresh = false } = options;

  // ── Fetch Job ─────────────────────────────────────────────────────────────
  const job = await Job.findById(jobId);
  if (!job) throw new Error(`Job not found: ${jobId}`);

  // ── Fetch Candidates ──────────────────────────────────────────────────────
  const candidates = await Candidate.find({ jobId: new mongoose.Types.ObjectId(jobId) });
  if (candidates.length === 0) {
    throw new Error("No candidates found for this job. Please upload candidates first.");
  }

  console.log(`\n📊 Starting screening for "${job.title}"`);
  console.log(`👥 Total candidates: ${candidates.length}`);
  console.log(`🎯 Shortlist size: ${shortlistSize}`);

  // ── Create / Reset ScreeningResult record ─────────────────────────────────
  await ScreeningResult.deleteMany({ jobId: new mongoose.Types.ObjectId(jobId) });

  const screeningDoc = await ScreeningResult.create({
    jobId: job._id,
    jobTitle: job.title,
    totalCandidatesEvaluated: candidates.length,
    shortlistSize,
    status: "processing",
    results: [],
  });

  const startTime = Date.now();

  try {
    let allResults: (Omit<CandidateResult, "candidateId"> & { _geminiId?: string })[] = [];
    let totalTokens = 0;

    // ── Batch Processing ──────────────────────────────────────────────────────
    // Split into batches to stay within Gemini context limits
    const batches = chunkArray(candidates, BATCH_SIZE);
    console.log(`🔄 Processing ${batches.length} batch(es) of up to ${BATCH_SIZE} candidates`);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`  Batch ${i + 1}/${batches.length}: ${batch.length} candidates`);

      const batchShortlist = Math.min(shortlistSize, batch.length);
      const { results: batchResults, tokensUsed } = await evaluateCandidatesWithGemini(
        job,
        batch,
        batchShortlist
      );

      allResults = [...allResults, ...batchResults];
      if (tokensUsed) totalTokens += tokensUsed;

      // Throttle between batches to respect rate limits
      if (i < batches.length - 1) {
        await sleep(1500);
      }
    }

    // ── Global Re-Ranking (if multiple batches) ───────────────────────────────
    // Sort all results by score desc, assign new global ranks
    const sortedResults = allResults
      .sort((a, b) => b.score - a.score)
      .slice(0, shortlistSize)
      .map((r, idx) => ({ ...r, rank: idx + 1 }));

    // ── Resolve candidateId from Gemini's id field ────────────────────────────
    const idMap = new Map<string, mongoose.Types.ObjectId>();
    candidates.forEach((c) =>
      idMap.set((c._id as mongoose.Types.ObjectId).toString(), c._id as mongoose.Types.ObjectId)
    );

    const finalResults: CandidateResult[] = sortedResults.map((r: any) => {
      const candidateId =
        idMap.get(r._geminiId) ||
        candidates.find((c) => c.name.toLowerCase() === r.name.toLowerCase())?._id;

      return {
        candidateId: candidateId as mongoose.Types.ObjectId,
        name: r.name,
        rank: r.rank,
        score: r.score,
        skillScore: r.skillScore,
        experienceScore: r.experienceScore,
        educationScore: r.educationScore,
        certificationScore: r.certificationScore,
        strengths: r.strengths,
        gaps: r.gaps,
        reason: r.reason,
        recommendation: r.recommendation,
        biasFlag: r.biasFlag,
      };
    });

    // ── Persist Final Results ─────────────────────────────────────────────────
    const processingTimeMs = Date.now() - startTime;
    screeningDoc.results = finalResults;
    screeningDoc.status = "completed";
    screeningDoc.processingTimeMs = processingTimeMs;
    screeningDoc.promptTokensUsed = totalTokens;
    await screeningDoc.save();

    console.log(`\n✅ Screening complete in ${(processingTimeMs / 1000).toFixed(1)}s`);
    console.log(`📈 Top candidate: ${finalResults[0]?.name} (score: ${finalResults[0]?.score})`);

    return screeningDoc;
  } catch (error: any) {
    // Mark as failed and persist the error
    screeningDoc.status = "failed";
    screeningDoc.error = error.message;
    await screeningDoc.save();
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
