import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "@/lib/api";

export interface Candidate {
  _id: string;
  jobId: string;
  name: string;
  email?: string;
  location?: string;
  skills: string[];
  totalExperienceYears: number;
  certifications: string[];
  sourceType: string;
  createdAt: string;
}

interface CandidatesState {
  items: Candidate[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
  total: number;
  uploadResult: { imported: number; skipped: number; errors?: string[] } | null;
}

const initialState: CandidatesState = {
  items: [],
  loading: false,
  uploading: false,
  error: null,
  total: 0,
  uploadResult: null,
};

export const fetchCandidates = createAsyncThunk(
  "candidates/fetchAll",
  async (jobId: string) => {
    const { data } = await api.get(`/candidates/${jobId}?limit=200`);
    return data;
  }
);

export const uploadCandidateFiles = createAsyncThunk(
  "candidates/upload",
  async ({ jobId, files }: { jobId: string; files: File[] }) => {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const { data } = await api.post(`/candidates/upload/${jobId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  }
);

export const deleteCandidates = createAsyncThunk(
  "candidates/deleteAll",
  async (jobId: string) => {
    await api.delete(`/candidates/job/${jobId}`);
    return jobId;
  }
);

const candidatesSlice = createSlice({
  name: "candidates",
  initialState,
  reducers: {
    clearUploadResult(s) { s.uploadResult = null; },
    clearCandidates(s) { s.items = []; s.total = 0; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCandidates.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchCandidates.fulfilled, (s, a) => {
        s.loading = false;
        s.items = a.payload.data;
        s.total = a.payload.meta?.total || a.payload.data.length;
      })
      .addCase(fetchCandidates.rejected, (s, a) => { s.loading = false; s.error = a.error.message || "Failed to fetch"; })

      .addCase(uploadCandidateFiles.pending, (s) => { s.uploading = true; s.error = null; s.uploadResult = null; })
      .addCase(uploadCandidateFiles.fulfilled, (s, a) => {
        s.uploading = false;
        s.uploadResult = a.payload.data;
      })
      .addCase(uploadCandidateFiles.rejected, (s, a) => { s.uploading = false; s.error = a.error.message || "Upload failed"; })

      .addCase(deleteCandidates.fulfilled, (s) => { s.items = []; s.total = 0; });
  },
});

export const { clearUploadResult, clearCandidates } = candidatesSlice.actions;
export default candidatesSlice.reducer;
