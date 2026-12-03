"use client";

import React, { useEffect, useState } from "react";
import { Play, RotateCcw, CheckCircle2, FastForward } from "lucide-react";

interface LiveDemoScenario {
  title?: string;
  steps?: string[];
}

interface Props {
  scenario?: LiveDemoScenario;
  accentColor?: string;
}

/**
 * Fully DB-driven interactive walkthrough for any challenge's live_demo_scenario.
 * Works identically for seeded and admin-created challenges without frontend hardcoding.
 */
export function LiveDemoSimulator({ scenario, accentColor = "#00D4FF" }: Props) {
  const steps = scenario?.steps?.filter((s) => s.trim() !== "") || [];
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    setCompletedCount(0);
  }, [scenario?.title, steps.length]);

  if (steps.length === 0) {
    return null;
  }

  const allDone = completedCount >= steps.length;
  const pct = Math.round((completedCount / steps.length) * 100);

  const runNextStep = () => {
    setCompletedCount((prev) => Math.min(steps.length, prev + 1));
  };

  const runAll = () => {
    setCompletedCount(steps.length);
  };

  const reset = () => {
    setCompletedCount(0);
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accentColor }}>
            Interactive Demo Walkthrough
          </p>
          {scenario?.title && (
            <p className="mt-0.5 text-sm font-semibold text-white">{scenario.title}</p>
          )}
        </div>
        <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-[#AAB4C8]">
          {completedCount} / {steps.length} steps ({pct}%)
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${accentColor}, #4263FF)`,
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={allDone}
          onClick={runNextStep}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#4263FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3353ee] disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          {completedCount === 0 ? "Start Demo Step 1" : allDone ? "Completed" : `Run Step ${completedCount + 1}`}
        </button>
        {!allDone && steps.length > 1 && (
          <button
            type="button"
            onClick={runAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3.5 py-2 text-xs font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20"
          >
            <FastForward className="h-3.5 w-3.5" /> Run All Steps
          </button>
        )}
        {completedCount > 0 && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#AAB4C8] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        )}
      </div>

      {/* Step Execution Log */}
      <div className="space-y-2 rounded-lg bg-black/40 p-3.5 font-mono text-xs">
        {completedCount === 0 ? (
          <p className="text-[#6B7691]">Click &quot;Start Demo Step 1&quot; to step through the expected demo scenario.</p>
        ) : (
          steps.slice(0, completedCount).map((step, idx) => (
            <div key={idx} className="flex items-start gap-2 text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">[Step {idx + 1}/{steps.length}]</strong> {step}
              </span>
            </div>
          ))
        )}
        {allDone && (
          <div className="mt-2 border-t border-white/10 pt-2 text-cyan-300">
            All {steps.length} demo verification steps completed.
          </div>
        )}
      </div>
    </div>
  );
}
