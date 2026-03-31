import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-accent-400";
  if (score >= 65) return "text-brand-400";
  if (score >= 50) return "text-warn-400";
  return "text-danger-400";
}

export function getScoreBarColor(score: number): string {
  if (score >= 80) return "bg-gradient-to-r from-accent-500 to-accent-400";
  if (score >= 65) return "bg-gradient-to-r from-brand-600 to-brand-400";
  if (score >= 50) return "bg-gradient-to-r from-warn-500 to-warn-400";
  return "bg-gradient-to-r from-danger-500 to-danger-400";
}

export function getRecommendationBadge(rec: string): string {
  switch (rec) {
    case "strong_yes": return "badge-strong-yes";
    case "yes": return "badge-yes";
    case "maybe": return "badge-maybe";
    case "no": return "badge-no";
    default: return "badge-maybe";
  }
}

export function getRecommendationLabel(rec: string): string {
  switch (rec) {
    case "strong_yes": return "⭐ Strong Yes";
    case "yes": return "✓ Yes";
    case "maybe": return "≈ Maybe";
    case "no": return "✕ No";
    default: return rec;
  }
}

export function getRankEmoji(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
  });
}
