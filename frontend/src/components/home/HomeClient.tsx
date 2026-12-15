"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  Globe2,
  Layers,
  Rocket,
  Sparkles,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TiltCard } from "@/components/ui/TiltCard";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import {
  getActiveRegistrationTiers,
  getEventTimeline,
  getTierFeeBreakdown,
  trackAnalyticsEvent,
} from "@/services/eventService";

const IndiaGlobe = dynamic(
  () => import("@/components/three/IndiaGlobe").then((m) => m.IndiaGlobe),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-3xl border border-white/10 bg-[#0B142C]/60">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#00D4FF] border-t-transparent" />
      </div>
    ),
  }
);

function CountdownBanner({ targetIso }: { targetIso: string }) {
  const [remaining, setRemaining] = useState<{ d: number; h: number; m: number; s: number } | null>(null);

  useEffect(() => {
    const target = new Date(targetIso).getTime();
    if (Number.isNaN(target) || target <= Date.now()) return;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemaining(null);
        return;
      }
      setRemaining({
        d: Math.floor(diff / (1000 * 60 * 60 * 24)),
        h: Math.floor((diff / (1000 * 60 * 60)) % 24),
        m: Math.floor((diff / (1000 * 60)) % 60),
        s: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!remaining) return null;

  return (
    <div className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-[#00D4FF]/30 bg-[#0E162B]/90 px-4 py-2.5 text-xs">
      <span className="font-semibold uppercase tracking-wider text-[#00D4FF]">Starts In</span>
      <div className="flex items-center gap-2 font-mono text-sm font-bold text-white">
        <span>{remaining.d}d</span>:<span>{String(remaining.h).padStart(2, "0")}h</span>:
        <span>{String(remaining.m).padStart(2, "0")}m</span>:
        <span>{String(remaining.s).padStart(2, "0")}s</span>
      </div>
    </div>
  );
}

interface HomeClientProps {
  initialData?: import("@/services/eventService").CurrentEventPayload | null;
}

export function HomeClient({ initialData }: HomeClientProps) {
  const { data, isLoading, isError, refetch } = useCurrentEvent(initialData);
  const event = data?.event;
  const challenges = data?.challenges ?? [];
  const categories = data?.categories ?? [];
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    trackAnalyticsEvent("page_view", { page_path: "/" });
  }, []);

  const filteredHomeChallenges =
    selectedCat === "all"
      ? challenges
      : challenges.filter(
          (ch) =>
            (ch.category_slug || "").toLowerCase() === selectedCat.toLowerCase() ||
            ch.sector.toLowerCase() === selectedCat.toLowerCase()
        );
  const visibleHomeChallenges = filteredHomeChallenges.slice(0, 6);
  const timeline = getEventTimeline(event);
  const tiers = getActiveRegistrationTiers(event);

  const formatINR = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080D1B] text-white">
        <Navbar />
        <main className="pt-20">
          <EventLoadingState />
        </main>
        <Footer />
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="min-h-screen bg-[#080D1B] text-white">
        <Navbar />
        <main className="pt-20">
          <EventErrorState onRetry={() => void refetch()} />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden glow-grid border-b border-white/10">
        <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#4263FF]/20 blur-[140px]" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/20 blur-[140px]" />

        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-28 pb-12 sm:gap-10 sm:px-6 sm:pt-32 sm:pb-16 lg:grid-cols-12 lg:px-8 lg:pt-36 lg:pb-20 2xl:max-w-[1440px] 2xl:pt-40 2xl:pb-24 min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="min-w-0 lg:col-span-6"
          >
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#00D4FF] sm:px-3.5 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{event.organiser} • {event.name}</span>
            </div>

            <h1 className="mt-5 font-[family-name:var(--font-manrope)] text-3xl font-extrabold tracking-tight text-white sm:mt-6 sm:text-5xl lg:text-6xl xl:text-7xl">
              ALL-INDIA INNOVATION <span className="text-gradient">CODE CHALLENGE.</span>
            </h1>

            <p className="mt-4 text-lg font-semibold text-[#00D4FF] sm:text-xl">
              {event.tagline}
            </p>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#AAB4C8]">
              An All-India Innovation Code Challenge where technology meets real-world impact. Choose a challenge,
              build a solution, and create something that matters.
            </p>

            {event.event_start_date && <CountdownBanner targetIso={event.event_start_date} />}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-xl shadow-[#4263FF]/30 transition hover:scale-[1.02]"
              >
                REGISTER NOW <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/challenges"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-[#00D4FF]/50 hover:bg-white/10"
              >
                EXPLORE CHALLENGES
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Organiser", value: event.organiser },
                { label: "Stages", value: `${timeline.length} Rounds` },
                { label: "Problem Tracks", value: `${challenges.length} Challenges` },
                {
                  label: event.prize_pool_confirmed ? "Prize Pool" : "Proposed Pool",
                  value: `₹${formatINR(event.prize_pool_total_inr)}`,
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/10 bg-[#0E162B]/80 p-3">
                  <p className="text-[11px] font-medium text-[#AAB4C8]">{stat.label}</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="min-w-0 lg:col-span-6"
          >
            <IndiaGlobe />
          </motion.div>
        </div>
      </section>

      {/* 2. ABOUT THE EVENT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:py-20 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
              About the Initiative
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Practical Engineering for Real Societal Challenges
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#AAB4C8]">
              {event.description} Unlike overnight hackathons that stop at slide decks, participants have
              30 structured days to understand ground realities, architect resilient systems, and prove
              their solutions under real-world edge-case demos.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-[#AAB4C8]">
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">AI is Optional</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">Open Across India</span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">Students & Professionals</span>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            {[
              {
                icon: Globe2,
                title: "National Scale",
                desc: "Open to builders from every Indian state, across colleges, startups, and enterprises.",
              },
              {
                icon: Code2,
                title: "Stack Agnostic",
                desc: "Use web, mobile, cloud, embedded systems, or AI/ML—whatever solves the problem cleanly.",
              },
              {
                icon: Layers,
                title: "Demo-Driven Rigour",
                desc: "Every challenge specifies concrete concurrency, offline, or reporting demo tests.",
              },
              {
                icon: Users,
                title: "Cross-Org Teams",
                desc: "Mix students from different colleges with working professionals or freelancers.",
              },
            ].map((card) => (
              <div key={card.title} className="glass-panel rounded-2xl p-5">
                <card.icon className="h-6 w-6 text-[#00D4FF]" />
                <h3 className="mt-3 text-base font-bold text-white">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#AAB4C8]">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CHALLENGE OVERVIEW */}
      <section className="border-y border-white/10 bg-[#0A1022] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
                {challenges.length} Real-World Tracks
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Choose Your Societal Challenge
              </h2>
            </div>
            <Link
              href="/challenges"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00D4FF] hover:underline"
            >
              View all {challenges.length} problem statements <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {categories.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCat === "all"
                    ? "bg-[#00D4FF] text-[#080D1B]"
                    : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                }`}
              >
                All ({challenges.length})
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCat(cat.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCat === cat.slug
                      ? "bg-[#00D4FF] text-[#080D1B]"
                      : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleHomeChallenges.map((ch) => {
              const accent = ch.accent_color || "#00D4FF";
              return (
                <TiltCard
                  key={ch.slug}
                  className="glass-panel group relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: `${accent}22`,
                          color: accent,
                        }}
                      >
                        {ch.category_name || ch.sector}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#AAB4C8]">
                        {ch.code}
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-white group-hover:text-[#00D4FF] transition-colors">
                      {ch.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#AAB4C8]">{ch.short_summary}</p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                    <Link
                      href={`/challenges/${ch.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white hover:text-[#00D4FF]"
                    >
                      Inspect & Demo <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/register?challenge=${ch.slug}`}
                      className="text-xs font-semibold text-[#00D4FF] hover:underline"
                    >
                      Select Track
                    </Link>
                  </div>
                </TiltCard>
              );
            })}
          </div>

          {filteredHomeChallenges.length > 6 && (
            <div className="mt-8 text-center">
              <Link
                href="/challenges"
                className="inline-flex items-center gap-2 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#00D4FF] hover:bg-[#00D4FF]/20"
              >
                Browse All {filteredHomeChallenges.length} Challenges <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:py-20 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
            {timeline.length}-Stage Journey
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">How It Works</h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {timeline.map((r, idx) => (
            <div key={`${r.stage}-${idx}`} className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#00D4FF]">{r.stage}</span>
                <span className="rounded-md bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#AAB4C8]">
                  0{idx + 1}
                </span>
              </div>
              <p className="mt-2 text-lg font-bold text-white">{r.title}</p>
              <p className="mt-1 text-xs font-medium text-[#00D4FF]/90">{r.window}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#AAB4C8]">{r.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/how-it-works" className="text-sm font-semibold text-[#00D4FF] hover:underline">
            View full timeline & configurable schedule details →
          </Link>
        </div>
      </section>

      {/* 5. PRIZE POOL */}
      <section className="border-y border-white/10 bg-[#0A1022] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
              <Award className="h-3.5 w-3.5" />
              {event.prize_pool_confirmed ? "Confirmed Prize Pool" : "Proposed Prize Pool"}
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              ₹{formatINR(event.prize_pool_total_inr)} Total {event.prize_pool_confirmed ? "" : "Proposed "}Awards
            </h2>
            {!event.prize_pool_confirmed && (
              <p className="mt-2 text-xs text-[#AAB4C8]">
                Prize amounts listed below are proposed and subject to official confirmation by PMRG Solutions.
              </p>
            )}
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {event.prizes.map((p) => (
              <div key={p.title} className="glass-panel rounded-2xl p-6 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#00D4FF]">{p.title}</p>
                <p className="mt-3 text-3xl font-extrabold text-white">₹{formatINR(p.amount_inr)}</p>
                <p className="mt-2 text-[11px] uppercase tracking-wider text-[#AAB4C8]">
                  {event.prize_pool_confirmed ? "Confirmed" : "Proposed"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHO CAN PARTICIPATE & 7. WHY PARTICIPATE */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:py-20 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-7">
            <h2 className="text-2xl font-bold text-white">Who Can Participate</h2>
            <p className="mt-2 text-sm text-[#AAB4C8]">
              Open across India with zero college-only restrictions or arbitrary age caps.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-sm text-[#AAB4C8]">
              {[
                "Diploma students",
                "Undergraduate students",
                "Postgraduate students",
                "Recent graduates",
                "Working professionals",
                "Freelancers",
                "Independent developers",
                "Technology enthusiasts",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#00D4FF]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-7">
            <h2 className="text-2xl font-bold text-white">Why Participate</h2>
            <p className="mt-2 text-sm text-[#AAB4C8]">
              Build verifiable engineering proof that solves concrete Indian civic workflows.
            </p>
            <div className="mt-5 space-y-3 text-sm text-[#AAB4C8]">
              {[
                { icon: Rocket, text: "Ship an end-to-end prototype over 30 focused days instead of rushed overnight slides." },
                { icon: Cpu, text: "Use any modern stack—conventional software engineering, web/mobile, cloud, or optional AI." },
                { icon: Award, text: "Demonstrate live reliability before technical judges and compete for awards." },
              ].map((why, i) => (
                <div key={i} className="flex items-start gap-3">
                  <why.icon className="mt-0.5 h-5 w-5 shrink-0 text-[#4263FF]" />
                  <span>{why.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. REGISTRATION PRICING */}
      <section className="border-y border-white/10 bg-[#0A1022] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
              Transparent Team Pricing
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Registration Tiers</h2>
            <p className="mt-2 text-sm text-[#AAB4C8]">
              One consolidated fee per registration paid by the Team Leader. No hidden member surcharges.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {tiers.map((tier, idx) => {
              const featured = idx === 1;
              const gstRate = event.gst_rate_percent ?? 18;
              const b = getTierFeeBreakdown(tier, gstRate);
              return (
              <TiltCard
                key={tier.code}
                className={`rounded-2xl p-7 ${
                  featured
                    ? "border-2 border-[#00D4FF] bg-gradient-to-b from-[#132044] to-[#0B1226] shadow-2xl shadow-[#00D4FF]/10"
                    : "glass-panel"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">{tier.label}</h3>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#00D4FF]">
                    {tier.team_size} {tier.team_size === 1 ? "Participant" : "Participants"}
                  </span>
                </div>
                <p className="mt-5 text-4xl font-extrabold text-white">
                  ₹{formatINR(b.initTotal)}
                </p>
                {b.initTotal > 0 && b.initGST > 0 && (
                  <p className="mt-1 text-[11px] font-medium text-[#00D4FF]">
                    ₹{formatINR(b.initBase)} + {gstRate}% GST (₹{formatINR(b.initGST)})
                  </p>
                )}
                <p className="mt-1 text-xs text-[#AAB4C8]">
                  {b.selTotal > 0
                    ? `Upfront fee (+ ₹${formatINR(b.selTotal)}${b.selGST > 0 ? ` incl. ${gstRate}% GST` : ""} only if shortlisted for Round 2)`
                    : "Total payable amount (incl. applicable GST)"}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[#AAB4C8]">{tier.description}</p>
                <ul className="mt-4 space-y-2 text-sm text-[#AAB4C8]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#00D4FF]" />
                    <span>Full 30-day challenge access</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#00D4FF]" />
                    <span>Official confirmation PDF</span>
                  </li>
                </ul>
                <Link
                  href={`/register?type=${tier.code}`}
                  className={`mt-7 block w-full rounded-xl py-3 text-center text-sm font-bold transition ${
                    featured
                      ? "bg-gradient-to-r from-[#4263FF] to-[#00D4FF] text-white"
                      : "border border-white/20 bg-white/5 text-white hover:bg-white/10"
                  }`}
                >
                  Choose {tier.label}
                </Link>
              </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FAQs */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:py-20 sm:px-6 lg:px-8 2xl:max-w-5xl min-[2200px]:max-w-6xl min-[3200px]:max-w-7xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">Frequently Asked Questions</h2>
        </div>
        <div className="mt-10 space-y-3">
          {event.faqs.slice(0, 6).map((f, idx) => (
            <div key={f.q} className="glass-panel rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-white"
              >
                <span>{f.q}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
              </button>
              {openFaq === idx && (
                <div className="border-t border-white/10 px-5 py-3.5 text-sm text-[#AAB4C8]">{f.a}</div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Link href="/faq" className="text-sm font-semibold text-[#00D4FF] hover:underline">
            Read all FAQs →
          </Link>
        </div>
      </section>

      {/* 10. FINAL REGISTRATION CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:pb-24 sm:px-6 lg:px-8 2xl:max-w-7xl min-[2200px]:max-w-[1600px] min-[3200px]:max-w-[1920px]">
        <div className="relative overflow-hidden rounded-3xl border border-[#00D4FF]/30 bg-gradient-to-r from-[#132044] via-[#0E162B] to-[#231542] p-6 text-center sm:p-14">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ready to Build Something That Matters?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#AAB4C8]">
            Complete your Solo or Team registration in 3–5 minutes with autosaved drafts and instant confirmation.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#4263FF]/30"
            >
              REGISTER NOW
            </Link>
            <Link
              href="/challenges"
              className="rounded-xl border border-white/20 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/5"
            >
              EXPLORE CHALLENGES
            </Link>
          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <Footer />
    </div>
  );
}
