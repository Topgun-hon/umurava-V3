/**
 * Candidate Model
 * Stores applicant profiles linked to a specific job posting.
 * Supports both structured (CSV/JSON) and unstructured (PDF resume) ingestion.
 */

import mongoose, { Document, Schema } from "mongoose";

export interface WorkExperience {
  company: string;
  title: string;
  startDate?: string;
  endDate?: string;       // null = current
  description?: string;
  yearsInRole?: number;
}

export interface Education {
  institution: string;
  degree: string;         // e.g. "Bachelor of Science"
  field: string;          // e.g. "Computer Science"
  graduationYear?: number;
  gpa?: number;
}

export interface ICandidate extends Document {
  jobId: mongoose.Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  skills: string[];
  totalExperienceYears: number;
  workExperience: WorkExperience[];
  education: Education[];
  certifications: string[];
  languages?: string[];
  summary?: string;               // LinkedIn/profile summary or objective
  rawResumeText?: string;         // Full extracted text from PDF
  sourceType: "csv" | "excel" | "pdf" | "manual";
  sourceFileName?: string;
  createdAt: Date;
}

const WorkExperienceSchema = new Schema<WorkExperience>(
  {
    company: { type: String, required: true },
    title: { type: String, required: true },
    startDate: String,
    endDate: String,
    description: String,
    yearsInRole: Number,
  },
  { _id: false }
);

const EducationSchema = new Schema<Education>(
  {
    institution: { type: String, required: true },
    degree: { type: String, required: true },
    field: { type: String, required: true },
    graduationYear: Number,
    gpa: Number,
  },
  { _id: false }
);

const CandidateSchema = new Schema<ICandidate>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: String,
    location: String,
    skills: [{ type: String, trim: true }],
    totalExperienceYears: { type: Number, default: 0, min: 0 },
    workExperience: [WorkExperienceSchema],
    education: [EducationSchema],
    certifications: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],
    summary: { type: String, maxlength: 2000 },
    rawResumeText: { type: String, maxlength: 50000 },
    sourceType: {
      type: String,
      enum: ["csv", "excel", "pdf", "manual"],
      required: true,
    },
    sourceFileName: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for efficient per-job candidate retrieval
CandidateSchema.index({ jobId: 1, createdAt: -1 });

export const Candidate = mongoose.model<ICandidate>("Candidate", CandidateSchema);
