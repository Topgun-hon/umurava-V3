"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchJobs, deleteJob } from "@/store/slices/jobsSlice";
import {
  Plus, Briefcase, Search, Trash2, Users, ArrowRight,
  MapPin, Clock, Building2
} from "lucide-react";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { cn, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

const STATUS_TABS = ["all", "active", "draft", "closed"] as const;

export default function JobsPage() {
  const dispatch = useAppDispatch();
  const { items: jobs, loading, total } = useAppSelector((s) => s.jobs);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => { dispatch(fetchJobs()); }, [dispatch]);

  const filtered = jobs.filter((j) => {
    const matchStatus = activeTab === "all" || j.status === activeTab;
    const matchSearch =
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.company.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Close "${title}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await dispatch(deleteJob(id)).unwrap();
      toast.success("Job closed successfully");
    } catch {
      toast.error("Failed to close job");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 animate-fade-up">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Job Postings</h1>
          <p className="text-sm text-white/40 font-body mt-1">{total} total postings</p>
        </div>
        <Link href="/jobs/create" className="btn-primary">
          <Plus size={16} /> Create Job
        </Link>
      </div>

      {/* Search + Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6 animate-fade-up" style={{ animationDelay: "60ms", animationFillMode: "both" }}>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
          <input
            className="input pl-9"
            placeholder="Search jobs or companies…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all capitalize",
                activeTab === tab
                  ? "bg-brand-600/30 text-brand-300 border border-brand-500/30"
                  : "text-white/35 hover:text-white/60"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Job Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Briefcase size={36} className="text-white/10 mx-auto mb-4" />
          <p className="text-white/35 font-body text-sm mb-5">
            {search ? "No jobs match your search." : "No jobs found. Create your first posting."}
          </p>
          <Link href="/jobs/create" className="btn-primary mx-auto w-fit">
            <Plus size={15} /> New Job
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((job, i) => (
            <div
              key={job._id}
              className="card-hover p-5 flex flex-col gap-4 animate-fade-up"
              style={{ animationDelay: `${i * 50}ms`, animationFillMode: "both" }}
            >
              {/* Top */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-white text-sm leading-snug truncate">
                    {job.title}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-white/35 font-body">
                    <Building2 size={11} />
                    {job.company} · {job.department}
                  </div>
                </div>
                <span className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-mono border shrink-0",
                  job.status === "active" ? "bg-accent-500/15 text-accent-400 border-accent-500/20" :
                  job.status === "draft" ? "bg-warn-500/15 text-warn-400 border-warn-500/20" :
                  "bg-white/[0.04] text-white/30 border-white/[0.06]"
                )}>
                  {job.status}
                </span>
              </div>

              {/* Meta */}
              <div className="flex items-center gap-3 text-xs text-white/30 font-mono">
                <span className="flex items-center gap-1"><MapPin size={10} />{job.location}</span>
                <span className="flex items-center gap-1"><Clock size={10} />{job.minExperienceYears}+ yrs</span>
              </div>

              {/* Skills */}
              <div className="flex flex-wrap gap-1.5">
                {job.requiredSkills.slice(0, 4).map((s) => (
                  <span key={s} className="text-xs px-2 py-0.5 rounded-md bg-white/[0.03] text-white/40 font-mono border border-white/[0.04]">
                    {s}
                  </span>
                ))}
                {job.requiredSkills.length > 4 && (
                  <span className="text-xs text-white/20 font-mono self-center">+{job.requiredSkills.length - 4} more</span>
                )}
              </div>

              {/* Scoring weights preview */}
              <div className="grid grid-cols-4 gap-1 pt-2 border-t border-white/[0.04]">
                {[
                  { label: "Skills", val: job.scoringWeights.skills },
                  { label: "Exp", val: job.scoringWeights.experience },
                  { label: "Edu", val: job.scoringWeights.education },
                  { label: "Cert", val: job.scoringWeights.certifications },
                ].map(({ label, val }) => (
                  <div key={label} className="text-center">
                    <div className="text-xs font-mono font-bold text-brand-400">{val}%</div>
                    <div className="text-[10px] text-white/25 font-body">{label}</div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <Link
                  href={`/candidates/${job._id}`}
                  className="btn-primary flex-1 justify-center text-xs py-2"
                >
                  <Users size={13} /> Candidates
                </Link>
                <Link
                  href={`/jobs/${job._id}`}
                  className="btn-secondary text-xs py-2 px-3"
                >
                  Edit <ArrowRight size={12} />
                </Link>
                <button
                  onClick={() => handleDelete(job._id, job.title)}
                  disabled={deletingId === job._id}
                  className="btn-danger text-xs py-2 px-3"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="text-[10px] text-white/20 font-mono -mt-2">
                Created {formatDate(job.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
