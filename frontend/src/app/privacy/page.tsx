"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { ArrowRight, Lock } from "lucide-react";

export default function PrivacyPage() {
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
              <Lock className="h-3.5 w-3.5" /> Privacy Policy
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-[#AAB4C8]">
              Version {event.privacy_version || "v1.0"}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Participant Data &amp; Security Policy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#AAB4C8]">
            How <strong className="text-white">{event.organiser}</strong> collects, protects, and uses information for{" "}
            <strong className="text-white">{event.name}</strong>.
          </p>

          <div className="mt-10 space-y-6">
            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">1. Information We Collect</h2>
              <p>
                When you create an account, register a solo or team entry, pay participation fees, or submit Round 1/Round 2 materials, we collect:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Identity &amp; contact details: full name, email address, phone number, city, state, and country.</li>
                <li>Academic / professional background: institution, degree, branch, graduation year, organisation, designation, and portfolio/repository URLs.</li>
                <li>Submission &amp; payment metadata: solution summaries, document/repository links, gateway order IDs, transaction references, and GST invoice records.</li>
                <li>Security telemetry: device browser agent, IP address for active session control, and consent timestamps.</li>
              </ul>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">2. How Information Is Used</h2>
              <p>
                Your information is used strictly to verify identity via OTP/password sessions, enforce fair challenge participation rules, process payments and official GST invoices,
                deliver round-result and deadline notifications, and enable judging evaluation.
              </p>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">3. Payments &amp; Security Safeguards</h2>
              <p>
                Online payments are processed through authorised gateway providers (such as Cashfree) with server-side signature and amount verification.
                We do not store raw card numbers, UPI PINs, or netbanking credentials on our servers. Passwords are protected using Argon2id hashing and sessions use HttpOnly tokens.
              </p>
            </section>

            <section className="glass-panel rounded-2xl p-6 space-y-2.5 text-sm text-[#AAB4C8]">
              <h2 className="text-lg font-bold text-white">4. Session Control &amp; Contact</h2>
              <p>
                You can review active login sessions, revoke individual devices, or log out of all devices anytime in your Participant Dashboard.
                For data inquiries or deletion requests, reach out via{" "}
                <Link href="/contact" className="text-[#00D4FF] hover:underline">
                  Contact Organisers
                </Link>
                {event.contact_email ? ` (${event.contact_email})` : ""}.
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/terms"
              className="rounded-xl border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/5"
            >
              ← Read Terms &amp; Conditions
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
