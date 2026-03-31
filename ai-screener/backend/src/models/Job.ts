/**
 * Job Model
 * Stores job postings created by recruiters.
 * Each job has weighted scoring criteria used by the AI evaluator.
 */

import mongoose, { Document, Schema } from "mongoose";

// Scoring weights for different candidate attributes (must sum to 100)
export interface ScoringWeights {
  skills: number;        // e.g. 40 — technical/domain skills match
  experience: number;    // e.g. 35 — years and quality of experience
  education: number;     // e.g. 15 — academic background
  certifications: number; // e.g. 10 — professional certs
}

export interface IJob extends Document {
  title: string;
  company: string;
  department: string;
  location: string;
  employmentType: "full-time" | "part-time" | "contract" | "internship";
  description: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  minExperienceYears: number;
  maxExperienceYears?: number;
  educationRequirement: string;
  certifications?: string[];
  salaryRange?: { min: number; max: number; currency: string };
  scoringWeights: ScoringWeights;
  status: "draft" | "active" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const ScoringWeightsSchema = new Schema<ScoringWeights>(
  {
    skills: { type: Number, required: true, min: 0, max: 100, default: 40 },
    experience: { type: Number, required: true, min: 0, max: 100, default: 35 },
    education: { type: Number, required: true, min: 0, max: 100, default: 15 },
    certifications: { type: Number, required: true, min: 0, max: 100, default: 10 },
  },
  { _id: false }
);

const JobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    company: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    employmentType: {
      type: String,
      enum: ["full-time", "part-time", "contract", "internship"],
      default: "full-time",
    },
    description: { type: String, required: true, maxlength: 5000 },
    requiredSkills: [{ type: String, trim: true }],
    niceToHaveSkills: [{ type: String, trim: true }],
    minExperienceYears: { type: Number, required: true, min: 0 },
    maxExperienceYears: { type: Number, min: 0 },
    educationRequirement: { type: String, required: true },
    certifications: [{ type: String, trim: true }],
    salaryRange: {
      min: Number,
      max: Number,
      currency: { type: String, default: "USD" },
    },
    scoringWeights: { type: ScoringWeightsSchema, required: true },
    status: {
      type: String,
      enum: ["draft", "active", "closed"],
      default: "active",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for fast querying by status
JobSchema.index({ status: 1, createdAt: -1 });
JobSchema.index({ title: "text", company: "text" });

export const Job = mongoose.model<IJob>("Job", JobSchema);
