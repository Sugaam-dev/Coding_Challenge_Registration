"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { getEventTimeline } from "@/services/eventService";
import { Calendar, MapPin } from "lucide-react";

export default function HowItWorksPage() {
  const { data, isLoading, isError, refetch } = useCurrentEvent();
  const event = data?.event;
  const timeline = getEventTimeline(event);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event?.announcement_banner} />
      {isLoading ? (
        <EventLoadingState />
      ) : isError || !event ? (
        <EventErrorState onRetry={() => void refetch()} />
      ) : (
        <main className="mx-auto max-w-5xl px-4 py-14 sm:py-16 sm:px-6 lg:px-8 2xl:max-w-6xl min-[2200px]:max-w-7xl min-[3200px]:max-w-[1600px]">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
            {event.tagline || "Challenge Timeline"}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">How It Works</h1>
          <p className="mt-3 text-base text-[#AAB4C8]">
            A structured {timeline.length}-stage evaluation model designed to reward clarity, working reliability, and real-world impact.
          </p>

          <div className="mt-6 flex flex-wrap gap-4 text-xs text-[#AAB4C8]">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2">
              <Calendar className="h-4 w-4 text-[#00D4FF]" />
              <span>
                Calendar Dates:{" "}
                <strong className="text-white">
                  {event.event_start_date
                    ? new Date(event.event_start_date).toLocaleDateString("en-IN", { dateStyle: "medium" })
                    : `To be announced by ${event.organiser}`}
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
            {timeline.map((r, idx) => (
              <div key={`${r.stage}-${idx}`} className="glass-panel rounded-2xl p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-widest text-[#00D4FF]">{r.stage}</span>
                  <span className="rounded-full bg-[#4263FF]/20 px-3 py-1 text-xs font-semibold text-white">
                    {r.title} • {r.window}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-white">Stage 0{idx + 1}</h2>
                <p className="mt-2 text-sm text-[#AAB4C8]">{r.description}</p>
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
      )}
      <Footer />
    </div>
  );
}
