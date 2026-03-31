import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "@/lib/api";

export interface ScoringWeights {
  skills: number;
  experience: number;
  education: number;
  certifications: number;
}

export interface Job {
  _id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  employmentType: string;
  description: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  minExperienceYears: number;
  maxExperienceYears?: number;
  educationRequirement: string;
  certifications: string[];
  scoringWeights: ScoringWeights;
  status: "draft" | "active" | "closed";
  createdAt: string;
  updatedAt: string;
}

interface JobsState {
  items: Job[];
  currentJob: Job | null;
  loading: boolean;
  error: string | null;
  total: number;
}

const initialState: JobsState = {
  items: [],
  currentJob: null,
  loading: false,
  error: null,
  total: 0,
};

// ── Async Thunks ──────────────────────────────────────────────────────────────

export const fetchJobs = createAsyncThunk("jobs/fetchAll", async () => {
  const { data } = await api.get("/jobs?limit=50");
  return data;
});

export const fetchJob = createAsyncThunk("jobs/fetchOne", async (id: string) => {
  const { data } = await api.get(`/jobs/${id}`);
  return data.data;
});

export const createJob = createAsyncThunk("jobs/create", async (payload: Partial<Job>) => {
  const { data } = await api.post("/jobs", payload);
  return data.data;
});

export const updateJob = createAsyncThunk(
  "jobs/update",
  async ({ id, payload }: { id: string; payload: Partial<Job> }) => {
    const { data } = await api.put(`/jobs/${id}`, payload);
    return data.data;
  }
);

export const deleteJob = createAsyncThunk("jobs/delete", async (id: string) => {
  await api.delete(`/jobs/${id}`);
  return id;
});

// ── Slice ─────────────────────────────────────────────────────────────────────

const jobsSlice = createSlice({
  name: "jobs",
  initialState,
  reducers: {
    clearCurrentJob(state) {
      state.currentJob = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchJobs
      .addCase(fetchJobs.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchJobs.fulfilled, (s, a) => {
        s.loading = false;
        s.items = a.payload.data;
        s.total = a.payload.meta?.total || a.payload.data.length;
      })
      .addCase(fetchJobs.rejected, (s, a) => { s.loading = false; s.error = a.error.message || "Failed to fetch jobs"; })

      // fetchJob
      .addCase(fetchJob.pending, (s) => { s.loading = true; })
      .addCase(fetchJob.fulfilled, (s, a) => { s.loading = false; s.currentJob = a.payload; })
      .addCase(fetchJob.rejected, (s, a) => { s.loading = false; s.error = a.error.message || "Failed to fetch job"; })

      // createJob
      .addCase(createJob.fulfilled, (s, a) => {
        s.items.unshift(a.payload);
        s.total += 1;
      })

      // updateJob
      .addCase(updateJob.fulfilled, (s, a) => {
        const idx = s.items.findIndex((j) => j._id === a.payload._id);
        if (idx !== -1) s.items[idx] = a.payload;
        if (s.currentJob?._id === a.payload._id) s.currentJob = a.payload;
      })

      // deleteJob
      .addCase(deleteJob.fulfilled, (s, a) => {
        s.items = s.items.filter((j) => j._id !== a.payload);
        s.total -= 1;
      });
  },
});

export const { clearCurrentJob, clearError } = jobsSlice.actions;
export default jobsSlice.reducer;
