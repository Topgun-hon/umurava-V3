"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchScreeningResult, runScreening } from "@/store/slices/screeningSlice";
import { fetchJob } from "@/store/slices/jobsSlice";
import CandidateCard from "@/components/ui/CandidateCard";
import { CandidateRadarChart, ScoreBarChart, RecommendationDonut } from "@/components/charts/CandidateCharts";
import {
  ArrowLeft, Download, RefreshCw, BrainCircuit, Users, Clock,
  BarChart3, Trophy, Zap, Filter, AlertTriangle
} from "lucide-react";
import { cn, formatDuration, formatDate } from "@/lib/utils";
import { PageLoader, Skeleton } from "@/components/ui/Skeleton";
import toast from "react-hot-toast";
import api from "@/lib/api";

const FILTER_OPTIONS = ["all", "strong_yes", "yes", "maybe", "no"] as const;

export default function ResultsPage({ params }: { params: { jobId: string } }) {
  const dispatch = useAppDispatch();
  const { jobId } = params;

  const { result, loading, running } = useAppSelector((s) => s.screening);
  const { currentJob } = useAppSelector((s) => s.jobs);

  const [filter, setFilter] = useState<string>("all");
  const [activeView, setActiveView] = useState<"cards" | "table">("cards");

  useEffect(() => {
    dispatch(fetchJob(jobId));
    dispatch(fetchScreeningResult(jobId));
  }, [jobId, dispatch]);

  const handleRescreen = async () => {
    try {
      toast.loading("Re-running AI screening…", { id: "rescreen" });
      await dispatch(runScreening({ jobId, shortlistSize: result?.shortlistSize || 10 })).unwrap();
      toast.success("Re-screening complete!", { id: "rescreen" });
    } catch (err: any) {
      toast.error(err.message || "Re-screening failed", { id: "rescreen" });
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get(`/screening/${jobId}/export`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `screening-${jobId}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Results exported");
    } catch {
      toast.error("Export failed");
    }
  };

  const filteredResults = result?.results.filter(
    (r) => filter === "all" || r.recommendation === filter
  ) || [];

  const weights = currentJob?.scoringWeights || { skills: 40, experience: 35, education: 15, certifications: 10 };

  // ── No results yet ────────────────────────────────────────────────────────
  if (loading) return <PageLoader message="Loading results…" />;

  if (!result) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href={`/candidates/${jobId}`} className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/60 font-mono mb-6 transition-colors w-fit">
          <ArrowLeft size={13} /> Back to Candidates
        </Link>
        <div className="card p-16 text-center max-w-lg mx-auto">
          <BrainCircuit size={40} className="text-white/10 mx-auto mb-4" />
          <h2 className="font-display font-semibold text-white text-lg mb-2">No Screening Results Yet</h2>
          <p className="text-sm text-white/40 font-body mb-6">
            Upload candidates and run AI screening to see ranked results here.
          </p>
          <Link href={`/candidates/${jobId}`} className="btn-primary mx-auto w-fit">
            <Users size={15} /> Go to Candidates
          </Link>
        </div>
      </div>
    );
  }

  const topCandidate = result.results[0];
  const avgScore = result.results.length
    ? Math.round(result.results.reduce((acc, r) => acc + r.score, 0) / result.results.length)
    : 0;
  const strongYesCount = result.results.filter((r) => r.recommendation === "strong_yes").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 animate-fade-up">
        <div>
          <Link href={`/candidates/${jobId}`} className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/60 font-mono mb-3 transition-colors w-fit">
            <ArrowLeft size={13} /> Back to Candidates
          </Link>
          <h1 className="text-2xl font-display font-bold text-white mb-1">
            Screening Results
          </h1>
          <p className="text-sm text-white/40 font-body">
            {result.jobTitle} · {result.totalCandidatesEvaluated} evaluated · {formatDate(result.createdAt)}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary text-xs">
            <Download size={13} /> Export JSON
          </button>
          <button onClick={handleRescreen} disabled={running} className="btn-secondary text-xs">
            <RefreshCw size={13} className={running ? "animate-spin" : ""} />
            {running ? "Rescreening…" : "Re-screen"}
          </button>
        </div>
      </div>

      {/* ── Summary Stats ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { icon: Users, label: "Evaluated", value: result.totalCandidatesEvaluated, color: "text-white/70" },
          { icon: Trophy, label: "Avg Score", value: `${avgScore}/100`, color: "text-brand-400" },
          { icon: Zap, label: "Strong Yes", value: strongYesCount, color: "text-accent-400" },
          { icon: Clock, label: "Time", value: formatDuration(result.processingTimeMs), color: "text-warn-400" },
        ].map(({ icon: Icon, label, value, color }, i) => (
          <div
            key={label}
            className="card p-4 animate-fade-up"
            style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
          >
            <Icon size={16} className={cn("mb-2", color)} />
            <div className={cn("text-xl font-display font-bold", color)}>{value}</div>
            <div className="text-xs text-white/30 font-body">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Top candidate hero ──────────────────────────────────────── */}
      {topCandidate && (
        <div className="card p-5 mb-8 border-brand-600/30 relative overflow-hidden animate-fade-up" style={{ animationDelay: "100ms", animationFillMode: "both" }}>
          <div className="absolute inset-0 bg-gradient-to-r from-brand-600/10 to-transparent pointer-events-none" />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="section-tag mb-2">🥇 Top Match</div>
              <h2 className="text-xl font-display font-bold text-white">{topCandidate.name}</h2>
              <p className="text-sm text-white/50 font-body mt-1 max-w-lg">{topCandidate.reason}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-5xl font-display font-black text-gradient">{topCandidate.score}</div>
              <div className="text-xs text-white/30 font-mono">/100 composite score</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Charts Section ──────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-5 mb-8">
        {/* Score Bar Chart */}
        <div className="card p-5 lg:col-span-2 animate-fade-up" style={{ animationDelay: "120ms", animationFillMode: "both" }}>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={15} className="text-brand-400" />
            <h3 className="text-xs font-display font-semibold text-white/60 uppercase tracking-widest">Score Distribution</h3>
          </div>
          <ScoreBarChart candidates={result.results} />
        </div>

        {/* Recommendation Donut */}
        <div className="card p-5 animate-fade-up" style={{ animationDelay: "140ms", animationFillMode: "both" }}>
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={15} className="text-accent-400" />
            <h3 className="text-xs font-display font-semibold text-white/60 uppercase tracking-widest">Recommendation Mix</h3>
          </div>
          <RecommendationDonut candidates={result.results} />
        </div>

        {/* Radar Chart */}
        <div className="card p-5 lg:col-span-3 animate-fade-up" style={{ animationDelay: "160ms", animationFillMode: "both" }}>
          <div className="flex items-center gap-2 mb-4">
            <Zap size={15} className="text-warn-400" />
            <h3 className="text-xs font-display font-semibold text-white/60 uppercase tracking-widest">
              Top 5 Candidate Profiles (Radar)
            </h3>
          </div>
          <div className="max-w-md mx-auto">
            <CandidateRadarChart candidates={result.results} maxCandidates={5} />
          </div>
        </div>
      </div>

      {/* ── Filter + View Toggles ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-white/30" />
          <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setFilter(opt)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-mono transition-all capitalize",
                  filter === opt
                    ? "bg-brand-600/30 text-brand-300 border border-brand-500/30"
                    : "text-white/30 hover:text-white/60"
                )}
              >
                {opt.replace("_", " ")}
                <span className="ml-1.5 text-white/25">
                  ({opt === "all" ? result.results.length : result.results.filter((r) => r.recommendation === opt).length})
                </span>
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-white/25 font-mono">
          Showing {filteredResults.length} of {result.results.length} candidates
        </p>
      </div>

      {/* ── Candidate Cards ─────────────────────────────────────────── */}
      {filteredResults.length === 0 ? (
        <div className="card p-10 text-center">
          <AlertTriangle size={24} className="text-white/15 mx-auto mb-2" />
          <p className="text-white/35 text-sm font-body">No candidates match this filter</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredResults.map((candidate, i) => (
            <CandidateCard
              key={candidate.candidateId || candidate.name}
              result={candidate}
              weights={weights}
              delay={i * 40}
            />
          ))}
        </div>
      )}

      {/* ── AI Model footnote ────────────────────────────────────────── */}
      <div className="mt-10 pt-6 border-t border-white/[0.05] flex items-center justify-between">
        <p className="text-xs text-white/20 font-mono">
          Powered by {result.geminiModel || "Gemini 1.5 Pro"} · {result.promptTokensUsed?.toLocaleString() || "—"} tokens used
        </p>
        {result.results.some((r) => r.biasFlag) && (
          <div className="flex items-center gap-1.5 text-xs text-brand-400 font-mono">
            <AlertTriangle size={11} />
            Some candidates have bias awareness notes
          </div>
        )}
      </div>
    </div>
  );
}
