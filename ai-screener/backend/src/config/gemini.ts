/**
 * Gemini API Configuration
 * Initializes Google Generative AI client with the configured API key.
 * Uses gemini-1.5-pro for maximum reasoning capability.
 */

import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";

let geminiModel: GenerativeModel | null = null;

export function getGeminiModel(): GenerativeModel {
  if (!geminiModel) {
    const apiKey = process.env.GEMINI_API_KEY;
     console.log(apiKey);
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Please add it to your .env file."
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // gemini-1.5-pro gives best structured reasoning for HR tasks
    geminiModel = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        temperature: 0.3,       // Lower temperature = more consistent, factual outputs
        topP: 0.8,
        topK: 40,
        maxOutputTokens: 8192,  // Allow detailed reasoning per candidate
        responseMimeType: "application/json", // Force JSON output from Gemini
      },
    });
  }
  return geminiModel;
}
