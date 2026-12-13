"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { ChevronDown } from "lucide-react";

export default function FAQPage() {
  const { data, isLoading, isError, refetch } = useCurrentEvent();
  const event = data?.event;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event?.announcement_banner} />
      {isLoading ? (
        <EventLoadingState />
      ) : isError || !event ? (
        <EventErrorState onRetry={() => void refetch()} />
      ) : (
        <main className="mx-auto max-w-4xl px-4 py-14 sm:py-16 sm:px-6 lg:px-8 2xl:max-w-5xl min-[2200px]:max-w-6xl min-[3200px]:max-w-7xl">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">Help & Policies</span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Frequently Asked Questions</h1>
          <p className="mt-3 text-sm text-[#AAB4C8]">
            Clear answers on eligibility, teams, deliverables, and policies configured by {event.organiser}.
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
      )}
      <Footer />
    </div>
  );
}
