"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { Calendar, Check, MapPin } from "lucide-react";

export default function HowItWorksPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  const rounds = [
    {
      code: "ROUND 1 — PROBLEM PITCH",
      window: "Days 1–7 | Virtual",
      desc: "Demonstrate deep problem understanding and a clear architectural & demo strategy before coding.",
      deliverables: [
        "One-page proposal",
        "Problem understanding",
        "Intended users",
        "Proposed solution",
        "Prototype approach",
        "Demo plan",
      ],
    },
    {
      code: "ROUND 2 — BUILD AND TEST",
      window: "Days 8–24 | Virtual",
      desc: "Shortlisted teams build the working system, run reproducible tests against edge cases, and submit a concise demo.",
      deliverables: [
        "Working prototype",
        "Setup notes",
        "Test results",
        "Three-minute demo video",
      ],
    },
    {
      code: "ROUND 3 — FINALE AND AWARDS",
      window: "Day 30 | In Person",
      desc: "Finalists present their working software live before the judging panel for final evaluation.",
      deliverables: [
        "Five-minute live demonstration",
        "Judges' questions",
        "Final evaluation",
        "Prize distribution",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
          30-Day Build Timeline
        </span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">How It Works</h1>
        <p className="mt-3 text-base text-[#AAB4C8]">
          A structured three-round evaluation model designed to reward clarity, working reliability, and real-world impact.
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-xs text-[#AAB4C8]">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2">
            <Calendar className="h-4 w-4 text-[#00D4FF]" />
            <span>
              Calendar Dates:{" "}
              <strong className="text-white">
                {event.event_start_date
                  ? new Date(event.event_start_date).toLocaleDateString("en-IN", { dateStyle: "medium" })
                  : "To be announced by PMRG Solutions"}
              </strong>
            </span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2">
            <MapPin className="h-4 w-4 text-[#8B5CF6]" />
            <span>
              Finale Venue:{" "}
              <strong className="text-white">
                {event.finale_venue || "To be announced (In-Person Finale)"}
              </strong>
            </span>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          {rounds.map((r, idx) => (
            <div key={r.code} className="glass-panel rounded-2xl p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-widest text-[#00D4FF]">{r.code}</span>
                <span className="rounded-full bg-[#4263FF]/20 px-3 py-1 text-xs font-semibold text-white">
                  {r.window}
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-white">Stage 0{idx + 1}</h2>
              <p className="mt-2 text-sm text-[#AAB4C8]">{r.desc}</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {r.deliverables.map((d) => (
                  <div key={d} className="flex items-center gap-2 text-sm text-white/90">
                    <Check className="h-4 w-4 text-[#00D4FF]" />
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/register"
            className="inline-block rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-8 py-3.5 text-sm font-bold text-white"
          >
            Start Your Registration
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
