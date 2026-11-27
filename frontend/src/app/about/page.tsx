"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { ArrowRight, CheckCircle2, Globe2, Lightbulb, ShieldCheck, Wrench } from "lucide-react";

export default function AboutPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">About the Challenge</span>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
          {event.name}
        </h1>
        <p className="mt-4 max-w-3xl text-lg text-[#AAB4C8]">
          {event.description}
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {[
            {
              icon: Lightbulb,
              title: "Why This Initiative Exists",
              body: "Organised by PMRG Solutions, this challenge bridges software craftsmanship with pressing civic bottlenecks—dispensary stock-outs, water tanker allocation, foundational literacy, and rapid fraud reporting.",
            },
            {
              icon: Globe2,
              title: "Who Can Participate",
              body: "Open across India to diploma students, UG/PG students, recent graduates, working professionals, freelancers, independent developers, and tech enthusiasts. No college-only restriction or arbitrary age cap.",
            },
            {
              icon: Wrench,
              title: "What Participants Will Learn",
              body: "How to scope a practical civic workflow, enforce concurrency and reliability guarantees, test against concrete failure modes, and ship a live-demo-ready solution in 30 days.",
            },
            {
              icon: ShieldCheck,
              title: "Technology & AI Flexibility",
              body: "AI is completely optional. Participants may build using conventional software engineering, web or mobile frameworks, cloud infrastructure, offline-first storage, or AI/ML where genuinely helpful.",
            },
          ].map((card) => (
            <div key={card.title} className="glass-panel rounded-2xl p-6">
              <card.icon className="h-6 w-6 text-[#00D4FF]" />
              <h2 className="mt-4 text-xl font-bold text-white">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#AAB4C8]">{card.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 glass-panel rounded-2xl p-8">
          <h2 className="text-2xl font-bold">Core Principles</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 text-sm text-[#AAB4C8]">
            {[
              "Real-world societal problems over toy prompts",
              "Mixed teams across colleges and workplaces allowed",
              "30-day iterative build & verification cycle",
              "Live demonstration & engineering accountability",
            ].map((pt) => (
              <div key={pt} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                <span>{pt}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/challenges"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white"
            >
              Explore the 4 Challenges <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/5"
            >
              Register Now
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
