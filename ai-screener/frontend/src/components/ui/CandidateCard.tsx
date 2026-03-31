"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, ShieldAlert, TrendingUp, AlertTriangle } from "lucide-react";
import { CandidateResult } from "@/store/slices/screeningSlice";
import ScoreBar from "./ScoreBar";
import { cn, getRecommendationBadge, getRecommendationLabel, getRankEmoji, getScoreColor } from "@/lib/utils";

interface CandidateCardProps {
  result: CandidateResult;
  weights: { skills: number; experience: number; education: number; certifications: number };
  delay?: number;
}

export default function CandidateCard({ result, weights, delay = 0 }: CandidateCardProps) {
  const [expanded, setExpanded] = useState(false);

  const isTop3 = result.rank <= 3;

  return (
    <div
      className={cn(
        "card overflow-hidden transition-all duration-300 hover:border-white/10",
        isTop3 && "border-brand-600/30",
        "animate-fade-up"
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
    >
      {/* Top stripe for rank 1-3 */}
      {isTop3 && (
        <div className="h-0.5 bg-gradient-to-r from-brand-600 via-accent-500 to-transparent" />
      )}

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            {/* Rank badge */}
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-mono font-bold shrink-0",
              result.rank <= 3
                ? "bg-brand-600/20 text-brand-300 border border-brand-500/30"
                : "bg-white/[0.04] text-white/40 border border-white/[0.06]"
            )}>
              {result.rank <= 3 ? getRankEmoji(result.rank) : `#${result.rank}`}
            </div>

            <div>
              <h3 className="font-display font-semibold text-white text-base leading-tight">
                {result.name}
              </h3>
              <span className={cn("text-xs font-mono", getRecommendationBadge(result.recommendation), "mt-0.5 inline-flex")}>
                {getRecommendationLabel(result.recommendation)}
              </span>
            </div>
          </div>

          {/* Score circle */}
          <div className="text-right shrink-0">
            <div className={cn("text-3xl font-display font-bold tabular-nums", getScoreColor(result.score))}>
              {result.score}
            </div>
            <div className="text-xs text-white/30 font-mono">/100</div>
          </div>
        </div>

        {/* Main score bar */}
        <ScoreBar score={result.score} size="md" animated className="mb-4" />

        {/* Sub-scores grid */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
          <ScoreBar score={result.skillScore} label={`Skills (${weights.skills}%)`} size="sm" />
          <ScoreBar score={result.experienceScore} label={`Experience (${weights.experience}%)`} size="sm" />
          <ScoreBar score={result.educationScore} label={`Education (${weights.education}%)`} size="sm" />
          <ScoreBar score={result.certificationScore} label={`Certs (${weights.certifications}%)`} size="sm" />
        </div>

        {/* AI Reason summary */}
        <p className="mt-4 text-sm text-white/55 font-body leading-relaxed line-clamp-2">
          {result.reason}
        </p>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300 font-mono transition-colors"
        >
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          {expanded ? "Show less" : "View full analysis"}
        </button>

        {/* Expanded details */}
        {expanded && (
          <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-4 animate-fade-in">
            {/* Full AI reasoning */}
            <div>
              <p className="text-xs font-display font-semibold text-white/40 uppercase tracking-widest mb-2">
                AI Reasoning
              </p>
              <p className="text-sm text-white/65 font-body leading-relaxed">{result.reason}</p>
            </div>

            {/* Strengths */}
            {result.strengths.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp size={13} className="text-accent-400" />
                  <p className="text-xs font-display font-semibold text-accent-400 uppercase tracking-widest">
                    Strengths
                  </p>
                </div>
                <ul className="space-y-1.5">
                  {result.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-white/60 font-body">
                      <span className="text-accent-500 mt-0.5 shrink-0">✓</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Gaps */}
            {result.gaps.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <AlertTriangle size={13} className="text-warn-400" />
                  <p className="text-xs font-display font-semibold text-warn-400 uppercase tracking-widest">
                    Gaps
                  </p>
                </div>
                <ul className="space-y-1.5">
                  {result.gaps.map((g, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-white/60 font-body">
                      <span className="text-warn-500 mt-0.5 shrink-0">△</span>
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bias flag */}
            {result.biasFlag && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-brand-600/10 border border-brand-500/20">
                <ShieldAlert size={14} className="text-brand-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-display font-semibold text-brand-400 mb-0.5">Bias Awareness Note</p>
                  <p className="text-xs text-white/50 font-body">{result.biasFlag}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
