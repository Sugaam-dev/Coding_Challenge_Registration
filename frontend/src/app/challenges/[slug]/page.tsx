"use client";

import React, { useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LiveDemoSimulator } from "@/components/challenges/LiveDemoSimulator";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import {
  fetchChallengeBySlug,
  trackAnalyticsEvent,
} from "@/services/eventService";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, HeartHandshake } from "lucide-react";

export default function ChallengeDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const { data: evData } = useCurrentEvent();
  const {
    data: challenge,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["challenge", slug],
    queryFn: () => fetchChallengeBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (slug) {
      trackAnalyticsEvent("challenge_viewed", { challenge_slug: slug });
    }
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080D1B] text-white">
        <Navbar announcement={evData?.event?.announcement_banner} />
        <EventLoadingState message="Loading challenge track..." />
        <Footer />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-[#080D1B] text-white">
        <Navbar announcement={evData?.event?.announcement_banner} />
        <EventErrorState message="Unable to load challenge details from the server." onRetry={() => void refetch()} />
        <Footer />
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="min-h-screen bg-[#080D1B] text-white">
        <Navbar announcement={evData?.event?.announcement_banner} />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">Challenge not found</h1>
          <Link href="/challenges" className="mt-4 inline-block text-sm text-[#00D4FF] hover:underline">
            ← Back to Challenges
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={evData?.event?.announcement_banner} />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:py-14 sm:px-6 lg:px-8 2xl:max-w-6xl min-[2200px]:max-w-7xl min-[3200px]:max-w-[1600px]">
        <Link href="/challenges" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#AAB4C8] hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> All Challenges
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span
            className="rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ backgroundColor: `${challenge.accent_color}22`, color: challenge.accent_color }}
          >
            {challenge.category_name || challenge.sector}
          </span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-[#AAB4C8]">
            {challenge.code}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
          {challenge.title}
        </h1>

        <div className="mt-8 grid gap-6">
          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">Problem Statement</h2>
            <p className="mt-2 text-base leading-relaxed text-[#AAB4C8]">{challenge.problem_statement}</p>
          </section>

          {challenge.important_notes && (
            <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-amber-200">Mandatory Scope Guardrail</h3>
                  <p className="mt-1 text-sm text-amber-100/90">{challenge.important_notes}</p>
                </div>
              </div>
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <section className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white">What to Build</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#AAB4C8]">
                {challenge.what_to_build.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white">Expected Features</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#AAB4C8]">
                {challenge.expected_features.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4263FF]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">
              Live Demo Scenario: {challenge.live_demo_scenario?.title}
            </h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#AAB4C8]">
              {challenge.live_demo_scenario?.steps?.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="mt-5">
              <LiveDemoSimulator
                scenario={challenge.live_demo_scenario}
                accentColor={challenge.accent_color}
              />
            </div>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="glass-panel rounded-2xl p-6">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-5 w-5 text-[#00D4FF]" />
                <h2 className="text-lg font-bold text-white">Expected Social Impact</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#AAB4C8]">{challenge.expected_social_impact}</p>
            </section>

            <section className="glass-panel rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white">Expected Deliverables</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#AAB4C8]">
                {challenge.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00D4FF]/30 bg-[#0E162B] p-6">
          <div>
            <p className="text-sm font-bold text-white">Ready to tackle {challenge.sector}?</p>
            <p className="text-xs text-[#AAB4C8]">Register individually or as a team of 2 or 4.</p>
          </div>
          <Link
            href={`/register?challenge=${challenge.slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white"
          >
            Register for {challenge.sector} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
