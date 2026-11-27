"use client";

import React, { useEffect, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { ChevronDown } from "lucide-react";

export default function FAQPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">Help & Policies</span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Frequently Asked Questions</h1>
        <p className="mt-3 text-sm text-[#AAB4C8]">
          Clear answers on eligibility, teams, deliverables, and policies. Unfinalised operational details remain configurable by PMRG Solutions.
        </p>

        <div className="mt-10 space-y-3">
          {event.faqs.map((f, idx) => (
            <div key={f.q} className="glass-panel rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-white"
              >
                <span>{f.q}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openIdx === idx ? "rotate-180" : ""}`} />
              </button>
              {openIdx === idx && (
                <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-[#AAB4C8]">
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
