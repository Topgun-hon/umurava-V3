/**
 * Candidate Parser Service
 * Parses uploaded files (CSV, Excel, PDF) into structured ICandidate-like objects.
 *
 * Supported formats:
 * - CSV: Structured columns (name, skills, experience, etc.)
 * - Excel (.xlsx/.xls): Same structured format as CSV
 * - PDF: Text extraction → forwarded to Gemini for structure extraction
 */

import Papa from "papaparse";
import * as XLSX from "xlsx";
import pdfParse from "pdf-parse";
import fs from "fs";
import path from "path";
import { getGeminiModel } from "../config/gemini";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface ParsedCandidate {
  name: string;
  email?: string;
  phone?: string;
  location?: string;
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
  sourceFileName: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV Parser
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Expected CSV columns:
 * name, email, phone, location, skills (comma-separated), experience_years,
 * current_title, current_company, education_degree, education_field,
 * education_institution, certifications (comma-separated), summary
 */
export function parseCSV(filePath: string): ParsedCandidate[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const fileName = path.basename(filePath);

  const { data, errors } = Papa.parse(content, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
  });

  if (errors.length > 0) {
    console.warn(`⚠️  CSV parse warnings:`, errors.slice(0, 3));
  }

  return (data as Record<string, any>[])
    .filter((row) => row.name)
    .map((row) => mapRowToCandidate(row, fileName));
}

// ─────────────────────────────────────────────────────────────────────────────
// Excel Parser
// ─────────────────────────────────────────────────────────────────────────────

export function parseExcel(filePath: string): ParsedCandidate[] {
  const fileName = path.basename(filePath);
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Use first sheet
  const worksheet = workbook.Sheets[sheetName];

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 0,
    defval: "",
    raw: false,
  }) as Record<string, any>[];

  // Normalize headers the same way as CSV
  const normalizedRows = rows.map((row) => {
    const normalized: Record<string, any> = {};
    for (const [key, val] of Object.entries(row)) {
      normalized[key.trim().toLowerCase().replace(/\s+/g, "_")] = val;
    }
    return normalized;
  });

  return normalizedRows
    .filter((row) => row.name)
    .map((row) => mapRowToCandidate(row, fileName));
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF Parser
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Extracts raw text from PDF, then uses Gemini to parse the unstructured resume
 * into a structured candidate object.
 */
export async function parsePDF(filePath: string): Promise<ParsedCandidate[]> {
  const fileName = path.basename(filePath);
  const fileBuffer = fs.readFileSync(filePath);

  let rawText: string;
  try {
    const pdfData = await pdfParse(fileBuffer);
    rawText = pdfData.text;
  } catch (err) {
    throw new Error(`Failed to extract text from PDF ${fileName}: ${err}`);
  }

  if (!rawText || rawText.trim().length < 50) {
    throw new Error(`PDF ${fileName} appears to be empty or scanned without OCR text.`);
  }

  // Use Gemini to extract structured data from unstructured resume text
  const structuredData = await extractStructureFromResumeText(rawText, fileName);
  return [structuredData];
}

// ─────────────────────────────────────────────────────────────────────────────
// Gemini Resume Parser (for PDF unstructured text)
// ─────────────────────────────────────────────────────────────────────────────

async function extractStructureFromResumeText(
  resumeText: string,
  fileName: string
): Promise<ParsedCandidate> {
  const model = getGeminiModel();

  const prompt = `
You are a resume parser. Extract structured information from the following resume text.
Return ONLY valid JSON, no markdown, no explanation.

Resume text:
"""
${resumeText.slice(0, 8000)}
"""

Return this exact JSON structure:
{
  "name": "Full Name",
  "email": "email@example.com or null",
  "phone": "phone number or null",
  "location": "City, Country or null",
  "skills": ["skill1", "skill2"],
  "totalExperienceYears": 5,
  "workExperience": [
    {
      "company": "Company Name",
      "title": "Job Title",
      "yearsInRole": 2,
      "description": "Brief description of responsibilities"
    }
  ],
  "education": [
    {
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "institution": "University Name",
      "graduationYear": 2019
    }
  ],
  "certifications": ["AWS Solutions Architect", "PMP"],
  "languages": ["English", "French"],
  "summary": "Professional summary in 1-2 sentences"
}
`.trim();

  const result = await model.generateContent(prompt);
  const rawJson = result.response
    .text()
    .replace(/```json\n?/gi, "")
    .replace(/```\n?/g, "")
    .trim();

  let parsed: any;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error(`Gemini failed to parse resume: ${fileName}`);
  }

  return {
    name: parsed.name || "Unknown",
    email: parsed.email || undefined,
    phone: parsed.phone || undefined,
    location: parsed.location || undefined,
    skills: Array.isArray(parsed.skills) ? parsed.skills : [],
    totalExperienceYears: Number(parsed.totalExperienceYears) || 0,
    workExperience: Array.isArray(parsed.workExperience) ? parsed.workExperience : [],
    education: Array.isArray(parsed.education) ? parsed.education : [],
    certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
    languages: Array.isArray(parsed.languages) ? parsed.languages : [],
    summary: parsed.summary || undefined,
    rawResumeText: parsed.rawResumeText,
    sourceFileName: fileName,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Row → Candidate Mapper (shared between CSV & Excel)
// ─────────────────────────────────────────────────────────────────────────────

function mapRowToCandidate(
  row: Record<string, any>,
  fileName: string
): ParsedCandidate {
  const splitCSV = (val: any): string[] =>
    typeof val === "string"
      ? val
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  return {
    name: String(row.name || "").trim(),
    email: row.email ? String(row.email).trim() : undefined,
    phone: row.phone ? String(row.phone).trim() : undefined,
    location: row.location ? String(row.location).trim() : undefined,
    skills: splitCSV(row.skills),
    totalExperienceYears: parseFloat(row.experience_years || row.total_experience || 0) || 0,
    workExperience: row.current_company
      ? [
          {
            company: String(row.current_company || "").trim(),
            title: String(row.current_title || "").trim(),
            yearsInRole: parseFloat(row.years_at_current || 0) || undefined,
            description: row.job_description ? String(row.job_description).trim() : undefined,
          },
        ]
      : [],
    education:
      row.education_degree
        ? [
            {
              degree: String(row.education_degree || "").trim(),
              field: String(row.education_field || "").trim(),
              institution: String(row.education_institution || "").trim(),
              graduationYear: row.graduation_year
                ? parseInt(row.graduation_year)
                : undefined,
            },
          ]
        : [],
    certifications: splitCSV(row.certifications),
    languages: splitCSV(row.languages),
    summary: row.summary ? String(row.summary).trim() : undefined,
    sourceFileName: fileName,
  };
}
