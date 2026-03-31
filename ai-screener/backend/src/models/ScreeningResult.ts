/**
 * ScreeningResult Model
 * Stores AI evaluation results returned by Gemini for each screening run.
 * One ScreeningResult document per job, containing ranked candidates array.
 */

import mongoose, { Document, Schema } from "mongoose";

// Per-candidate AI evaluation output (matches Gemini structured JSON output)
export interface CandidateResult {
  candidateId: mongoose.Types.ObjectId;
  name: string;
  rank: number;
  score: number;              // 0–100 composite score
  skillScore: number;         // Weighted sub-score for skills
  experienceScore: number;    // Weighted sub-score for experience
  educationScore: number;     // Weighted sub-score for education
  certificationScore: number; // Weighted sub-score for certifications
  strengths: string[];        // What makes this candidate stand out
  gaps: string[];             // What the candidate is missing
  reason: string;             // AI natural-language recommendation
  recommendation: "strong_yes" | "yes" | "maybe" | "no";
  biasFlag?: string;          // Optional bias awareness note from AI
}

export interface IScreeningResult extends Document {
  jobId: mongoose.Types.ObjectId;
  jobTitle: string;
  totalCandidatesEvaluated: number;
  shortlistSize: number;
  results: CandidateResult[];
  processingTimeMs: number;
  geminiModel: string;
  promptTokensUsed?: number;
  status: "pending" | "processing" | "completed" | "failed";
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateResultSchema = new Schema<CandidateResult>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    name: { type: String, required: true },
    rank: { type: Number, required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    skillScore: { type: Number, required: true, min: 0, max: 100 },
    experienceScore: { type: Number, required: true, min: 0, max: 100 },
    educationScore: { type: Number, required: true, min: 0, max: 100 },
    certificationScore: { type: Number, required: true, min: 0, max: 100 },
    strengths: [{ type: String }],
    gaps: [{ type: String }],
    reason: { type: String, required: true },
    recommendation: {
      type: String,
      enum: ["strong_yes", "yes", "maybe", "no"],
      required: true,
    },
    biasFlag: String,
  },
  { _id: false }
);

const ScreeningResultSchema = new Schema<IScreeningResult>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      index: true,
    },
    jobTitle: { type: String, required: true },
    totalCandidatesEvaluated: { type: Number, required: true },
    shortlistSize: { type: Number, required: true },
    results: [CandidateResultSchema],
    processingTimeMs: { type: Number, default: 0 },
    geminiModel: { type: String, default: "gemini-1.5-pro" },
    promptTokensUsed: Number,
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    error: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const ScreeningResult = mongoose.model<IScreeningResult>(
  "ScreeningResult",
  ScreeningResultSchema
);
