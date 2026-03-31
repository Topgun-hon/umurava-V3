"use client";
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
} from "chart.js";
import { Radar, Bar } from "react-chartjs-2";
import { CandidateResult } from "@/store/slices/screeningSlice";

ChartJS.register(
  RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend,
  BarElement, CategoryScale, LinearScale
);

// ── Top Candidates Radar Chart ────────────────────────────────────────────────
interface RadarChartProps {
  candidates: CandidateResult[];
  maxCandidates?: number;
}

const COLORS = [
  "rgba(99,102,241,0.8)",
  "rgba(52,211,153,0.8)",
  "rgba(251,191,36,0.8)",
  "rgba(248,113,113,0.8)",
  "rgba(167,139,250,0.8)",
];

export function CandidateRadarChart({ candidates, maxCandidates = 5 }: RadarChartProps) {
  const top = candidates.slice(0, maxCandidates);

  const data = {
    labels: ["Skills", "Experience", "Education", "Certifications"],
    datasets: top.map((c, i) => ({
      label: c.name,
      data: [c.skillScore, c.experienceScore, c.educationScore, c.certificationScore],
      backgroundColor: COLORS[i % COLORS.length].replace("0.8", "0.12"),
      borderColor: COLORS[i % COLORS.length],
      pointBackgroundColor: COLORS[i % COLORS.length],
      borderWidth: 2,
      pointRadius: 4,
    })),
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: "rgba(255,255,255,0.5)",
          font: { family: "'DM Sans'", size: 11 },
          boxWidth: 10,
          padding: 14,
        },
      },
      tooltip: {
        backgroundColor: "rgba(26,26,46,0.95)",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        titleColor: "#fff",
        bodyColor: "rgba(255,255,255,0.6)",
        padding: 10,
      },
    },
    scales: {
      r: {
        min: 0,
        max: 100,
        grid: { color: "rgba(255,255,255,0.05)" },
        angleLines: { color: "rgba(255,255,255,0.08)" },
        pointLabels: {
          color: "rgba(255,255,255,0.45)",
          font: { family: "'Syne'", size: 11, weight: "600" as const },
        },
        ticks: {
          color: "rgba(255,255,255,0.2)",
          backdropColor: "transparent",
          font: { size: 9, family: "'JetBrains Mono'" },
          stepSize: 25,
        },
      },
    },
  };

  return <Radar data={data} options={options} />;
}

// ── Score Distribution Bar Chart ─────────────────────────────────────────────
interface BarChartProps {
  candidates: CandidateResult[];
}

export function ScoreBarChart({ candidates }: BarChartProps) {
  const sorted = [...candidates].sort((a, b) => a.rank - b.rank);

  const getBarColor = (score: number) => {
    if (score >= 80) return "rgba(52,211,153,0.85)";
    if (score >= 65) return "rgba(99,102,241,0.85)";
    if (score >= 50) return "rgba(251,191,36,0.85)";
    return "rgba(248,113,113,0.85)";
  };

  const data = {
    labels: sorted.map((c) => c.name.split(" ")[0]),
    datasets: [
      {
        label: "Composite Score",
        data: sorted.map((c) => c.score),
        backgroundColor: sorted.map((c) => getBarColor(c.score)),
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(26,26,46,0.95)",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        titleColor: "#fff",
        bodyColor: "rgba(255,255,255,0.6)",
        callbacks: {
          title: (ctx: any) => sorted[ctx[0].dataIndex]?.name,
          label: (ctx: any) => ` Score: ${ctx.raw}/100`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: "rgba(255,255,255,0.35)",
          font: { family: "'DM Sans'", size: 11 },
          maxRotation: 45,
        },
        border: { color: "rgba(255,255,255,0.05)" },
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: "rgba(255,255,255,0.04)" },
        ticks: {
          color: "rgba(255,255,255,0.25)",
          font: { family: "'JetBrains Mono'", size: 10 },
          stepSize: 20,
        },
        border: { color: "rgba(255,255,255,0.05)" },
      },
    },
  };

  return (
    <div style={{ height: 220 }}>
      <Bar data={data} options={options} />
    </div>
  );
}

// ── Recommendation Distribution Donut ─────────────────────────────────────────
import { Doughnut } from "react-chartjs-2";
import { ArcElement } from "chart.js";
ChartJS.register(ArcElement);

interface DonutChartProps {
  candidates: CandidateResult[];
}

export function RecommendationDonut({ candidates }: DonutChartProps) {
  const counts = {
    strong_yes: candidates.filter((c) => c.recommendation === "strong_yes").length,
    yes: candidates.filter((c) => c.recommendation === "yes").length,
    maybe: candidates.filter((c) => c.recommendation === "maybe").length,
    no: candidates.filter((c) => c.recommendation === "no").length,
  };

  const data = {
    labels: ["Strong Yes", "Yes", "Maybe", "No"],
    datasets: [
      {
        data: [counts.strong_yes, counts.yes, counts.maybe, counts.no],
        backgroundColor: [
          "rgba(99,102,241,0.85)",
          "rgba(52,211,153,0.85)",
          "rgba(251,191,36,0.85)",
          "rgba(248,113,113,0.85)",
        ],
        borderColor: "transparent",
        borderRadius: 4,
        spacing: 3,
      },
    ],
  };

  const options = {
    responsive: true,
    cutout: "72%",
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: "rgba(255,255,255,0.45)",
          font: { family: "'DM Sans'", size: 11 },
          boxWidth: 10,
          padding: 12,
        },
      },
      tooltip: {
        backgroundColor: "rgba(26,26,46,0.95)",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        titleColor: "#fff",
        bodyColor: "rgba(255,255,255,0.6)",
      },
    },
  };

  return <Doughnut data={data} options={options} />;
}
