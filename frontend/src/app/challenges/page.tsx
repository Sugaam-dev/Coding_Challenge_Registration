"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ChallengeIcon } from "@/components/challenges/ChallengeIcon";
import { FALLBACK_CHALLENGES, FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { Challenge, EventConfig } from "@/types";
import { ArrowRight, Check } from "lucide-react";

export default function ChallengesPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [challenges, setChallenges] = useState<Challenge[]>(FALLBACK_CHALLENGES);

  useEffect(() => {
    fetchCurrentEvent().then((d) => {
      setEvent(d.event);
      setChallenges(d.challenges);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
          Four Real-World Challenges
        </span>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Problem Tracks
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#AAB4C8]">
          Select one societal challenge for your Solo entry or Team. Every track includes concrete engineering expectations and a live demonstration test.
        </p>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {challenges.map((ch) => (
            <div key={ch.slug} className="glass-panel flex flex-col justify-between rounded-2xl p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold tracking-wider"
                    style={{ backgroundColor: `${ch.accent_color}22`, color: ch.accent_color }}
                  >
                    {ch.code} — {ch.sector}
                  </span>
                  <div className="rounded-xl border border-white/10 p-2.5" style={{ color: ch.accent_color }}>
                    <ChallengeIcon slug={ch.slug} className="h-6 w-6" />
                  </div>
                </div>
                <h2 className="mt-4 text-2xl font-bold text-white">{ch.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#AAB4C8]">{ch.problem_statement}</p>

                <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-white">What to Build</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-[#AAB4C8]">
                  {ch.what_to_build.slice(0, 4).map((w) => (
                    <li key={w} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-5">
                <Link
                  href={`/challenges/${ch.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00D4FF] hover:underline"
                >
                  Full Challenge & Live Demo <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/register?challenge=${ch.slug}`}
                  className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-[#4263FF]"
                >
                  Register Track
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
