"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchJobs } from "@/store/slices/jobsSlice";
import { BrainCircuit, Briefcase, Users, Plus, ArrowRight, Zap, Shield, BarChart3 } from "lucide-react";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { formatDate, cn } from "@/lib/utils";

export default function HomePage() {
  const dispatch = useAppDispatch();
  const { items: jobs, loading, total } = useAppSelector((s) => s.jobs);

  useEffect(() => {
    dispatch(fetchJobs());
  }, [dispatch]);

  const activeJobs = jobs.filter((j) => j.status === "active").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <div className="mb-14 animate-fade-up">
        <div className="section-tag mb-5">
          <span className="glow-dot" />
          Umurava AI Hackathon · HR Track
        </div>
        <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-tight leading-tight mb-4">
          Screen candidates{" "}
          <span className="text-gradient">10× faster</span>
          <br />with Gemini AI
        </h1>
        <p className="text-white/45 font-body text-lg max-w-xl leading-relaxed mb-8">
          Post a job, upload resumes or structured profiles, and let AI rank, score, and explain
          every candidate — with full transparency and bias awareness.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/jobs/create" className="btn-primary">
            <Plus size={16} />
            Create Job Posting
          </Link>
          <Link href="/jobs" className="btn-secondary">
            View All Jobs
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* ── Stats ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4 mb-12">
        {[
          { icon: Briefcase, label: "Total Jobs", value: total, color: "text-brand-400" },
          { icon: Users, label: "Active Postings", value: activeJobs, color: "text-accent-400" },
          { icon: BrainCircuit, label: "AI Model", value: "Gemini 1.5", color: "text-warn-400" },
        ].map(({ icon: Icon, label, value, color }, i) => (
          <div
            key={label}
            className="card p-5 animate-fade-up"
            style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
          >
            <Icon size={18} className={cn("mb-3", color)} />
            <div className="text-2xl font-display font-bold text-white">{value}</div>
            <div className="text-xs text-white/35 font-body mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Recent Jobs ───────────────────────────────────────────────── */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-display font-semibold text-white">Recent Jobs</h2>
          <Link href="/jobs" className="text-xs text-brand-400 hover:text-brand-300 font-mono flex items-center gap-1 transition-colors">
            View all <ArrowRight size={12} />
          </Link>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : jobs.length === 0 ? (
          <div className="card p-12 text-center">
            <Briefcase size={32} className="text-white/15 mx-auto mb-3" />
            <p className="text-white/40 font-body mb-4">No jobs yet. Create your first posting.</p>
            <Link href="/jobs/create" className="btn-primary mx-auto w-fit">
              <Plus size={15} /> Create Job
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {jobs.slice(0, 6).map((job, i) => (
              <Link
                key={job._id}
                href={`/candidates/${job._id}`}
                className="card-hover p-5 block animate-fade-up"
                style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-display font-semibold text-white text-sm leading-snug mb-1">
                      {job.title}
                    </h3>
                    <p className="text-xs text-white/40 font-body">{job.company} · {job.department}</p>
                  </div>
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full font-mono font-medium border shrink-0",
                    job.status === "active"
                      ? "bg-accent-500/15 text-accent-400 border-accent-500/20"
                      : "bg-white/[0.04] text-white/30 border-white/[0.06]"
                  )}>
                    {job.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {job.requiredSkills.slice(0, 3).map((s) => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-md bg-white/[0.04] text-white/40 font-mono border border-white/[0.04]">
                      {s}
                    </span>
                  ))}
                  {job.requiredSkills.length > 3 && (
                    <span className="text-xs text-white/25 font-mono">+{job.requiredSkills.length - 3}</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-white/25 font-mono">
                  <span>{job.minExperienceYears}+ yrs exp</span>
                  <span>{formatDate(job.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* ── Feature highlights ───────────────────────────────────────── */}
      <div className="grid sm:grid-cols-3 gap-4 mt-14">
        {[
          {
            icon: Zap,
            title: "Batch AI Evaluation",
            body: "Screen 100+ candidates in one click using Gemini's multi-candidate reasoning engine.",
            color: "text-warn-400",
          },
          {
            icon: BarChart3,
            title: "Visual Rankings",
            body: "Radar charts, score bars, and donut breakdowns for instant suitability at a glance.",
            color: "text-brand-400",
          },
          {
            icon: Shield,
            title: "Bias Awareness",
            body: "The AI flags potential evaluation biases, keeping your screening fair and compliant.",
            color: "text-accent-400",
          },
        ].map(({ icon: Icon, title, body, color }, i) => (
          <div
            key={title}
            className="card p-5 animate-fade-up"
            style={{ animationDelay: `${300 + i * 80}ms`, animationFillMode: "both" }}
          >
            <Icon size={20} className={cn("mb-3", color)} />
            <h3 className="font-display font-semibold text-white text-sm mb-1.5">{title}</h3>
            <p className="text-xs text-white/40 font-body leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
