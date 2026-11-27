"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig } from "@/types";
import { Award } from "lucide-react";

export default function PrizesPage() {
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#C4B5FD]">
            <Award className="h-4 w-4" />
            {event.prize_pool_confirmed ? "Confirmed Prize Pool" : "Proposed Prize Pool"}
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            ₹{fmt(event.prize_pool_total_inr)} Total {event.prize_pool_confirmed ? "" : "Proposed "}Prize Pool
          </h1>
          {!event.prize_pool_confirmed && (
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#AAB4C8]">
              Note: All prize tiers displayed below are proposed by PMRG Solutions and remain subject to official confirmation.
            </p>
          )}
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {event.prizes.map((p) => (
            <div key={p.title} className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-[#00D4FF]">{p.title}</p>
              <p className="mt-3 text-4xl font-extrabold text-white">₹{fmt(p.amount_inr)}</p>
              <p className="mt-2 text-xs uppercase tracking-wider text-[#AAB4C8]">
                {event.prize_pool_confirmed ? "Confirmed Award" : "Proposed Award"}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/register"
            className="inline-block rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-8 py-3.5 text-sm font-bold text-white"
          >
            Register to Compete
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
