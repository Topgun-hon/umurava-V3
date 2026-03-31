"use client";
import { useEffect, useRef, useState } from "react";
import { getScoreBarColor, getScoreColor } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ScoreBarProps {
  score: number;
  label?: string;
  showValue?: boolean;
  size?: "sm" | "md" | "lg";
  animated?: boolean;
  className?: string;
}

export default function ScoreBar({
  score,
  label,
  showValue = true,
  size = "md",
  animated = true,
  className,
}: ScoreBarProps) {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!animated) { setWidth(score); return; }
    const timer = setTimeout(() => setWidth(score), 100);
    return () => clearTimeout(timer);
  }, [score, animated]);

  const heights = { sm: "h-1.5", md: "h-2", lg: "h-3" };

  return (
    <div className={cn("space-y-1", className)}>
      {(label || showValue) && (
        <div className="flex justify-between items-center">
          {label && <span className="text-xs text-white/40 font-body">{label}</span>}
          {showValue && (
            <span className={cn("text-xs font-mono font-semibold tabular-nums", getScoreColor(score))}>
              {score}
            </span>
          )}
        </div>
      )}
      <div className={cn("score-bar-track", heights[size])} ref={ref}>
        <div
          className={cn("score-bar-fill", getScoreBarColor(score))}
          style={{
            width: `${width}%`,
            transition: animated ? "width 1s cubic-bezier(0.4,0,0.2,1)" : "none",
          }}
        />
      </div>
    </div>
  );
}
