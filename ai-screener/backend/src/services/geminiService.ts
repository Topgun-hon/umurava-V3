/**
 * Gemini Service — AI Candidate Evaluation Engine
 *
 * This is the brain of the application. It:
 * 1. Builds a rich, structured prompt for Gemini
 * 2. Sends all candidates + job requirements in a single batch call
 * 3. Parses and validates the structured JSON response
 * 4. Supports weighted scoring across skills, experience, education, certifications
 * 5. Includes bias-awareness hints in the prompt
 */

import { getGeminiModel } from "../config/gemini";
import { IJob } from "../models/Job";
import { ICandidate } from "../models/Candidate";
import { CandidateResult } from "../models/ScreeningResult";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface GeminiCandidateInput {
  id: string;
  name: string;
  skills: string[];
  totalExperienceYears: number;
  workExperience: Array<{
    company: string;
    title: string;
    yearsInRole?: number;
    description?: string;
  }>;
  education: Array<{
    degree: string;
    field: string;
    institution: string;
    graduationYear?: number;
  }>;
  certifications: string[];
  languages?: string[];
  summary?: string;
  rawResumeText?: string;
}

interface GeminiRawResult {
  id: string;
  name: string;
  score: number;
  skillScore: number;
  experienceScore: number;
  educationScore: number;
  certificationScore: number;
  strengths: string[];
  gaps: string[];
  reason: string;
  recommendation: "strong_yes" | "yes" | "maybe" | "no";
  biasFlag?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Prompt Builder
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Builds the master prompt sent to Gemini.
 * The prompt is carefully engineered to:
 * - Force structured JSON output
 * - Apply recruiter-defined scoring weights
 * - Encourage bias-aware evaluation
 * - Support both structured profiles and raw resume text
 */
function buildScreeningPrompt(
  job: IJob,
  candidates: GeminiCandidateInput[],
  shortlistSize: number
): string {
  const weightsDescription = `
  - Skills match: ${job.scoringWeights.skills}% of total score
  - Work experience quality & relevance: ${job.scoringWeights.experience}% of total score
  - Education alignment: ${job.scoringWeights.education}% of total score
  - Certifications: ${job.scoringWeights.certifications}% of total score
  `.trim();

  return `
You are an expert, unbiased AI talent screener for HR professionals. Your task is to evaluate and rank job candidates objectively based on job requirements.

=== JOB REQUIREMENTS ===
Title: ${job.title}
Company: ${job.company}
Department: ${job.department}
Location: ${job.location}
Employment Type: ${job.employmentType}

Job Description:
${job.description}

Required Skills: ${job.requiredSkills.join(", ")}
Nice-to-Have Skills: ${job.niceToHaveSkills.join(", ") || "None specified"}
Minimum Experience: ${job.minExperienceYears} years${job.maxExperienceYears ? ` (max: ${job.maxExperienceYears} years)` : ""}
Education Requirement: ${job.educationRequirement}
Required Certifications: ${job.certifications?.join(", ") || "None specified"}

=== SCORING WEIGHTS (must apply exactly) ===
${weightsDescription}

=== BIAS AWARENESS GUIDELINES ===
- Focus ONLY on skills, experience, and qualifications — NOT name, gender, nationality, or age
- Evaluate work experience quality (impact, responsibilities) over just company prestige
- Give equal weight to equivalent degrees from any accredited institution
- If a candidate has non-traditional experience (bootcamp, freelance, open source), evaluate the actual skills demonstrated
- If you detect a potential bias consideration, note it in the "biasFlag" field

=== CANDIDATES TO EVALUATE ===
${JSON.stringify(candidates, null, 2)}

=== INSTRUCTIONS ===
1. Evaluate EVERY candidate listed above against the job requirements
2. Apply the exact scoring weights provided
3. Score each sub-dimension (skillScore, experienceScore, educationScore, certificationScore) from 0–100
4. Calculate the COMPOSITE score using the weighted formula:
   score = (skillScore × ${job.scoringWeights.skills / 100}) + 
           (experienceScore × ${job.scoringWeights.experience / 100}) + 
           (educationScore × ${job.scoringWeights.education / 100}) + 
           (certificationScore × ${job.scoringWeights.certifications / 100})
5. Rank all candidates from 1 (best fit) to N (worst fit)
6. Identify at least 2–4 concrete STRENGTHS per candidate
7. Identify at least 1–3 specific GAPS per candidate
8. Write a concise, recruiter-friendly REASON (2–3 sentences) explaining the recommendation
9. Assign a RECOMMENDATION:
   - "strong_yes" if score ≥ 80
   - "yes" if score 65–79
   - "maybe" if score 50–64
   - "no" if score < 50
10. Return EXACTLY the top ${shortlistSize} candidates ordered by rank (1 = best)

=== OUTPUT FORMAT ===
Return ONLY a valid JSON array with no markdown, no explanation, no preamble:

[
  {
    "id": "<candidateId>",
    "name": "<candidateName>",
    "rank": 1,
    "score": 87,
    "skillScore": 90,
    "experienceScore": 85,
    "educationScore": 80,
    "certificationScore": 95,
    "strengths": ["Strong React.js experience", "Led team of 5 engineers", "Cloud architecture expertise"],
    "gaps": ["No direct fintech experience", "Missing AWS certification"],
    "reason": "Highly qualified full-stack engineer with 6 years of relevant experience. Demonstrates strong technical breadth and leadership capability. Minor gap in fintech domain knowledge, easily bridged.",
    "recommendation": "strong_yes",
    "biasFlag": null
  }
]
`.trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Evaluation Function
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Evaluates a batch of candidates against a job using Gemini AI.
 * Returns ranked CandidateResult objects ready for storage.
 */
export async function evaluateCandidatesWithGemini(
  job: IJob,
  candidates: ICandidate[],
  shortlistSize: number = 10
): Promise<{ results: Omit<CandidateResult, "candidateId">[]; tokensUsed?: number }> {
  const model = getGeminiModel();

  // Convert mongoose documents to plain objects for the prompt
  const candidateInputs: GeminiCandidateInput[] = candidates.map((c) => ({
    id: (c._id as mongoose.Types.ObjectId).toString(),
    name: c.name,
    skills: c.skills,
    totalExperienceYears: c.totalExperienceYears,
    workExperience: c.workExperience.map((w) => ({
      company: w.company,
      title: w.title,
      yearsInRole: w.yearsInRole,
      description: w.description,
    })),
    education: c.education.map((e) => ({
      degree: e.degree,
      field: e.field,
      institution: e.institution,
      graduationYear: e.graduationYear,
    })),
    certifications: c.certifications,
    languages: c.languages,
    summary: c.summary,
    // Include raw resume text only if structured data is sparse
    rawResumeText:
      c.skills.length < 3 && c.rawResumeText ? c.rawResumeText : undefined,
  }));

  const prompt = buildScreeningPrompt(job, candidateInputs, shortlistSize);

  console.log(`\n🤖 Sending ${candidates.length} candidates to Gemini for evaluation...`);
  console.log(`📋 Job: "${job.title}" | Shortlist size: ${shortlistSize}`);

  let rawText: string;
  let tokensUsed: number | undefined;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    rawText = response.text();
    tokensUsed = response.usageMetadata?.totalTokenCount;
  } catch (error: any) {
    console.error("❌ Gemini API error:", error.message);
    throw new Error(`Gemini API failed: ${error.message}`);
  }

  // Parse and validate Gemini JSON response
  let parsed: GeminiRawResult[];
  try {
    // Strip any accidental markdown fences from Gemini
    const cleaned = rawText
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/g, "")
      .trim();
    parsed = JSON.parse(cleaned);
  } catch (parseError) {
    console.error("❌ Failed to parse Gemini JSON response:", rawText.slice(0, 500));
    throw new Error("Gemini returned invalid JSON. Try again.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Gemini response is not an array of candidate results.");
  }

  console.log(`✅ Gemini evaluated ${parsed.length} candidates successfully`);

  // Map Gemini results back to our CandidateResult shape
  const results: Omit<CandidateResult, "candidateId">[] = parsed.map((r) => ({
    name: r.name,
    rank: r.rank,
    score: Math.round(Math.min(100, Math.max(0, r.score))),
    skillScore: Math.round(Math.min(100, Math.max(0, r.skillScore))),
    experienceScore: Math.round(Math.min(100, Math.max(0, r.experienceScore))),
    educationScore: Math.round(Math.min(100, Math.max(0, r.educationScore))),
    certificationScore: Math.round(Math.min(100, Math.max(0, r.certificationScore))),
    strengths: r.strengths || [],
    gaps: r.gaps || [],
    reason: r.reason || "",
    recommendation: r.recommendation || "maybe",
    biasFlag: r.biasFlag || undefined,
    // Store the original candidate ID so we can join later
    _geminiId: r.id,
  })) as any;

  return { results, tokensUsed };
}

// Needed for type reference in the service
import mongoose from "mongoose";
