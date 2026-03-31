import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "@/lib/api";

export interface CandidateResult {
  candidateId: string;
  name: string;
  rank: number;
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

export interface ScreeningResult {
  _id: string;
  jobId: string;
  jobTitle: string;
  totalCandidatesEvaluated: number;
  shortlistSize: number;
  results: CandidateResult[];
  processingTimeMs: number;
  status: "pending" | "processing" | "completed" | "failed";
  error?: string;
  createdAt: string;
}

interface ScreeningState {
  result: ScreeningResult | null;
  loading: boolean;
  running: boolean;
  error: string | null;
  expandedCard: string | null;
}

const initialState: ScreeningState = {
  result: null,
  loading: false,
  running: false,
  error: null,
  expandedCard: null,
};

export const runScreening = createAsyncThunk(
  "screening/run",
  async ({ jobId, shortlistSize }: { jobId: string; shortlistSize?: number }) => {
    const { data } = await api.post(`/screening/${jobId}`, { shortlistSize: shortlistSize || 10 });
    return data.data;
  }
);

export const fetchScreeningResult = createAsyncThunk(
  "screening/fetch",
  async (jobId: string) => {
    const { data } = await api.get(`/screening/${jobId}`);
    return data.data;
  }
);

export const clearScreeningResults = createAsyncThunk(
  "screening/clear",
  async (jobId: string) => {
    await api.delete(`/screening/${jobId}`);
    return jobId;
  }
);

const screeningSlice = createSlice({
  name: "screening",
  initialState,
  reducers: {
    setExpandedCard(s, a) { s.expandedCard = s.expandedCard === a.payload ? null : a.payload; },
    clearResult(s) { s.result = null; s.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(runScreening.pending, (s) => { s.running = true; s.error = null; })
      .addCase(runScreening.fulfilled, (s, a) => { s.running = false; s.result = a.payload; })
      .addCase(runScreening.rejected, (s, a) => { s.running = false; s.error = a.error.message || "Screening failed"; })

      .addCase(fetchScreeningResult.pending, (s) => { s.loading = true; })
      .addCase(fetchScreeningResult.fulfilled, (s, a) => { s.loading = false; s.result = a.payload; })
      .addCase(fetchScreeningResult.rejected, (s, a) => { s.loading = false; s.error = a.error.message || "Failed to fetch results"; })

      .addCase(clearScreeningResults.fulfilled, (s) => { s.result = null; });
  },
});

export const { setExpandedCard, clearResult } = screeningSlice.actions;
export default screeningSlice.reducer;
