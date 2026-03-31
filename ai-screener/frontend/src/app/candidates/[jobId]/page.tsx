"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchCandidates, uploadCandidateFiles, deleteCandidates, clearUploadResult } from "@/store/slices/candidatesSlice";
import { fetchJob } from "@/store/slices/jobsSlice";
import { runScreening } from "@/store/slices/screeningSlice";
import FileDropzone from "@/components/ui/FileDropzone";
import {
  ArrowLeft, ArrowRight, BrainCircuit, Users, Trash2,
  FileText, UploadCloud, Play, Settings
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { PageLoader } from "@/components/ui/Skeleton";
import toast from "react-hot-toast";

export default function CandidatesPage({ params }: { params: { jobId: string } }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { jobId } = params;

  const { currentJob, loading: jobLoading } = useAppSelector((s) => s.jobs);
  const { items: candidates, loading, uploading, uploadResult, total } = useAppSelector((s) => s.candidates);
  const { running } = useAppSelector((s) => s.screening);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [shortlistSize, setShortlistSize] = useState(10);

  useEffect(() => {
    dispatch(fetchJob(jobId));
    dispatch(fetchCandidates(jobId));
    return () => { dispatch(clearUploadResult()); };
  }, [jobId, dispatch]);

  const handleUpload = async () => {
    if (selectedFiles.length === 0) { toast.error("Select files to upload first"); return; }
    try {
      await dispatch(uploadCandidateFiles({ jobId, files: selectedFiles })).unwrap();
      toast.success("Candidates imported successfully!");
      setSelectedFiles([]);
      dispatch(fetchCandidates(jobId));
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    }
  };

  const handleScreen = async () => {
    if (total === 0) { toast.error("Upload candidates first"); return; }
    try {
      toast.loading("AI screening in progress… this may take 30–90 seconds", { id: "screening" });
      await dispatch(runScreening({ jobId, shortlistSize })).unwrap();
      toast.success("Screening complete!", { id: "screening" });
      router.push(`/results/${jobId}`);
    } catch (err: any) {
      toast.error(err.message || "Screening failed", { id: "screening" });
    }
  };

  const handleClear = async () => {
    if (!confirm(`Delete all ${total} candidates for this job?`)) return;
    await dispatch(deleteCandidates(jobId));
    toast.success("Candidates cleared");
  };

  if (jobLoading && !currentJob) return <PageLoader message="Loading job…" />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8 animate-fade-up">
        <Link href="/jobs" className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/60 font-mono mb-4 transition-colors w-fit">
          <ArrowLeft size={13} /> Back to Jobs
        </Link>
        {currentJob && (
          <>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-display font-bold text-white">{currentJob.title}</h1>
              <Link href={`/jobs/${jobId}`} className="text-white/20 hover:text-white/50 transition-colors">
                <Settings size={14} />
              </Link>
            </div>
            <p className="text-sm text-white/40 font-body">
              {currentJob.company} · {currentJob.department} · {currentJob.location}
            </p>
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Upload Panel */}
        <div className="lg:col-span-3 space-y-5">
          <div className="card p-6 animate-fade-up" style={{ animationDelay: "60ms", animationFillMode: "both" }}>
            <div className="flex items-center gap-2 mb-5">
              <UploadCloud size={16} className="text-brand-400" />
              <h2 className="font-display font-semibold text-white text-sm">Upload Candidates</h2>
            </div>

            <FileDropzone
              onFilesSelected={setSelectedFiles}
              uploading={uploading}
              uploadResult={uploadResult}
            />

            {selectedFiles.length > 0 && (
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="btn-primary w-full mt-4 justify-center"
              >
                <UploadCloud size={15} />
                {uploading ? "Importing…" : `Import ${selectedFiles.length} File(s)`}
              </button>
            )}
          </div>

          {/* CSV Template info */}
          <div className="card p-5 animate-fade-up" style={{ animationDelay: "100ms", animationFillMode: "both" }}>
            <div className="flex items-center gap-2 mb-3">
              <FileText size={14} className="text-white/30" />
              <h3 className="text-xs font-display font-semibold text-white/50 uppercase tracking-widest">CSV Column Reference</h3>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                "name", "email", "phone", "location",
                "skills (comma-separated)", "experience_years",
                "current_title", "current_company",
                "education_degree", "education_field",
                "education_institution", "certifications (comma-sep)",
                "summary", "languages (comma-sep)"
              ].map((col) => (
                <span key={col} className="text-xs font-mono text-white/25 px-2 py-1 rounded-md bg-white/[0.02] border border-white/[0.04]">
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: Candidate Count + Screen Action */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats */}
          <div className="card p-5 animate-fade-up" style={{ animationDelay: "80ms", animationFillMode: "both" }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-accent-400" />
                <span className="text-sm font-display font-semibold text-white">Candidates</span>
              </div>
              {total > 0 && (
                <button onClick={handleClear} className="text-white/20 hover:text-danger-400 transition-colors">
                  <Trash2 size={13} />
                </button>
              )}
            </div>
            <div className="text-4xl font-display font-bold text-white mb-1">{total}</div>
            <p className="text-xs text-white/30 font-body">candidate profiles loaded</p>

            {/* Recent candidates mini-list */}
            {candidates.length > 0 && (
              <div className="mt-4 space-y-2 max-h-52 overflow-y-auto">
                {candidates.slice(0, 8).map((c) => (
                  <div key={c._id} className="flex items-center gap-2.5 py-1.5 border-b border-white/[0.04] last:border-0">
                    <div className="w-6 h-6 rounded-full bg-brand-600/20 flex items-center justify-center text-xs font-mono text-brand-400 shrink-0">
                      {c.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-body text-white/60 truncate">{c.name}</p>
                      <p className="text-[10px] text-white/25 font-mono">{c.totalExperienceYears}y exp · {c.skills.slice(0, 2).join(", ")}</p>
                    </div>
                    <span className={cn(
                      "text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0",
                      c.sourceType === "pdf" ? "text-danger-400 border-danger-500/20 bg-danger-500/10" :
                      c.sourceType === "csv" ? "text-accent-400 border-accent-500/20 bg-accent-500/10" :
                      "text-brand-400 border-brand-500/20 bg-brand-500/10"
                    )}>
                      {c.sourceType}
                    </span>
                  </div>
                ))}
                {total > 8 && (
                  <p className="text-xs text-white/20 font-mono text-center pt-1">+{total - 8} more</p>
                )}
              </div>
            )}
          </div>

          {/* Screen Action */}
          <div className="card p-5 animate-fade-up" style={{ animationDelay: "120ms", animationFillMode: "both" }}>
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit size={16} className="text-brand-400" />
              <h3 className="text-sm font-display font-semibold text-white">Run AI Screening</h3>
            </div>

            <div className="mb-4">
              <label className="input-label">Shortlist Size</label>
              <select
                value={shortlistSize}
                onChange={(e) => setShortlistSize(Number(e.target.value))}
                className="input"
              >
                {[5, 10, 15, 20, 25, 30].map((n) => (
                  <option key={n} value={n}>Top {n} candidates</option>
                ))}
              </select>
              <p className="text-xs text-white/25 font-body mt-1.5">
                AI will rank all {total} candidates and return the top {shortlistSize}
              </p>
            </div>

            <button
              onClick={handleScreen}
              disabled={running || total === 0}
              className={cn("btn-accent w-full justify-center", (running || total === 0) && "opacity-50 cursor-not-allowed")}
            >
              {running ? (
                <>
                  <div className="w-4 h-4 border-2 border-surface/30 border-t-surface rounded-full animate-spin" />
                  Screening with Gemini…
                </>
              ) : (
                <>
                  <Play size={15} />
                  Screen {total} Candidates
                </>
              )}
            </button>

            {total === 0 && (
              <p className="text-xs text-white/30 font-body text-center mt-2">Upload candidates first to enable screening</p>
            )}
          </div>

          {/* View Results shortcut */}
          <Link
            href={`/results/${jobId}`}
            className="card-hover p-4 flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-2">
              <BrainCircuit size={15} className="text-brand-400" />
              <span className="text-sm font-display font-medium text-white/60 group-hover:text-white transition-colors">
                View Screening Results
              </span>
            </div>
            <ArrowRight size={14} className="text-white/20 group-hover:text-brand-400 transition-colors" />
          </Link>
        </div>
      </div>
    </div>
  );
}
