"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { ArrowRight, FileText, ShieldAlert } from "lucide-react";

export default function TermsPage() {
  const { data, isLoading, isError, refetch } = useCurrentEvent();
  const event = data?.event;

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event?.announcement_banner} />
      {isLoading ? (
        <EventLoadingState />
      ) : isError || !event ? (
        <EventErrorState onRetry={() => void refetch()} />
      ) : (
        <main className="mx-auto max-w-4xl px-4 py-14 sm:py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
              <FileText className="h-3.5 w-3.5" /> Terms &amp; Conditions
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-[#AAB4C8]">
              Version {event.terms_version || "v1.0"}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Participation Terms &amp; Challenge Rules
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#AAB4C8]">
            These terms govern registration, payment, solution submission, and judging for{" "}
            <strong className="text-white">{event.name}</strong>, organised by{" "}
            <strong className="text-white">{event.organiser}</strong>.
          </p>

          <div className="mt-10 space-y-6">
            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">1. Eligibility &amp; Multi-Challenge Participation</h2>
              <p>
                Participation is open to college students, recent graduates, working professionals, freelancers, and independent developers.
                All participant details submitted during registration must be accurate and verifiable.
              </p>
              <p>
                Each participant email may hold at most one active entry per challenge track and up to{" "}
                <strong className="text-white">{event.max_challenges_per_participant ?? 1}</strong> active challenge track
                {(event.max_challenges_per_participant ?? 1) > 1 ? "s" : ""} per event. Duplicate registrations for the same problem track are prohibited.
              </p>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">2. Fees, GST &amp; Refund Policy</h2>
              <p>
                Applicable participation fees (including {event.gst_rate_percent ?? 18}% GST where configured and any Round 2 selection fee for shortlisted teams)
                are calculated strictly server-side per registration tier and per challenge track.
              </p>
              <p className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-3.5 text-xs text-[#D8E2F8]">
                {event.refund_policy?.trim() ||
                  "Registration fees become final once confirmed via the authorised payment gateway. Confirmed entries may only be refunded under verified organiser exceptions or event cancellation."}
              </p>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">3. Originality &amp; Submission Integrity</h2>
              <p>
                Submitted documents, source code repositories, demonstration videos, and live prototypes must be the genuine work of the registered participant or squad.
                Plagiarism, misrepresented ownership, or unauthorised tampering with judging infrastructure results in immediate disqualification.
              </p>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">4. Evaluation, Schedule &amp; Disputes</h2>
              <p>
                Event dates, shortlisting thresholds, payment unlock deadlines, finale logistics, and prize schedules remain subject to official organiser updates published on this portal.
                Judging panel scores and advancement decisions are final.
              </p>
              <div className="flex items-start gap-2 pt-1 text-xs text-[#AAB4C8]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
                <span>
                  Questions or refund/account requests may be sent via{" "}
                  <Link href="/contact" className="text-[#00D4FF] hover:underline">
                    Contact Organisers
                  </Link>
                  {event.contact_email ? ` (${event.contact_email})` : ""}.
                </span>
              </div>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/privacy"
              className="rounded-xl border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/5"
            >
              Read Privacy Policy →
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white"
            >
              Back to Registration <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </main>
      )}
      <Footer />
    </div>
  );
}
