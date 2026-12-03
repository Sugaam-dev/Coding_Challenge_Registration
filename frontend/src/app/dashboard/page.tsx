"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch, getApiBaseUrl } from "@/lib/api";
import { OtpAuthInline } from "@/features/registration/OtpAuthInline";
import { DashboardSubmissionsPanel } from "@/components/dashboard/DashboardSubmissionsPanel";
import { FALLBACK_EVENT, fetchCurrentEvent } from "@/services/eventService";
import { EventConfig, Registration } from "@/types";
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  LogOut,
  Shield,
  Users,
  Video,
} from "lucide-react";

export default function ParticipantDashboardPage() {
  const { user, isLoading, refetchUser, logout } = useAuth();
  const [event, setEvent] = useState<EventConfig>(FALLBACK_EVENT);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentEvent().then((d) => setEvent(d.event));
  }, []);

  const loadRegistrations = () => {
    if (!user) return;
    setLoadingRegs(true);
    apiFetch<{ registrations: Registration[] }>("/registrations/me")
      .then((res) => setRegistrations(res.registrations || []))
      .catch(() => setRegistrations([]))
      .finally(() => setLoadingRegs(false));
  };

  useEffect(() => {
    loadRegistrations();
  }, [user]);

  const primaryReg = registrations[0] || null;

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event.announcement_banner} />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#AAB4C8]">
            Checking participant session...
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-xl py-8">
            <h1 className="mb-6 text-center text-3xl font-extrabold">Participant Dashboard</h1>
            <OtpAuthInline
              title="Sign In with Verified Email"
              subtitle="Enter your registered participant or Team Leader email to receive a single-use verification code."
              onVerified={async () => {
                await refetchUser();
              }}
            />
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#00D4FF]">
                  Participant Portal
                </span>
                <h1 className="mt-1 text-3xl font-extrabold text-white">
                  Welcome, {user.full_name || user.email}
                </h1>
                <p className="text-xs text-[#AAB4C8]">Signed in as {user.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-[#AAB4C8] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            </div>

            {loadingRegs ? (
              <div className="glass-panel rounded-2xl p-8 text-sm text-[#AAB4C8]">
                Loading registration details...
              </div>
            ) : !primaryReg ? (
              <div className="glass-panel rounded-2xl p-8 text-center">
                <h2 className="text-xl font-bold text-white">No Registration Found Yet</h2>
                <p className="mt-2 text-sm text-[#AAB4C8]">
                  Start or resume your registration for {event.name}.
                </p>
                <Link
                  href="/register"
                  className="mt-5 inline-block rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white"
                >
                  Go to Registration
                </Link>
              </div>
            ) : (
              <>
                {/* Registration Overview Card */}
                <div className="grid gap-6 md:grid-cols-3">
                  <div className="glass-panel rounded-2xl p-6">
                    <p className="text-xs text-[#AAB4C8]">Registration ID</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono text-xl font-extrabold text-[#00D4FF]">
                        {primaryReg.registration_code}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCode(primaryReg.registration_code)}
                        className="rounded border border-white/15 p-1 text-[#AAB4C8] hover:text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {copiedCode === primaryReg.registration_code && (
                        <span className="text-[10px] text-emerald-400">Copied</span>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-[#AAB4C8]">
                      Status:{" "}
                      <span className="font-bold text-white">{primaryReg.registration_status}</span>
                    </p>
                  </div>

                  <div className="glass-panel rounded-2xl p-6">
                    <p className="text-xs text-[#AAB4C8]">Selected Challenge</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {primaryReg.challenge_sector}: {primaryReg.challenge_title}
                    </p>
                    <Link
                      href={`/challenges/${primaryReg.challenge_slug}`}
                      className="mt-3 inline-block text-xs font-semibold text-[#00D4FF] hover:underline"
                    >
                      View Challenge Resources & Demo →
                    </Link>
                  </div>

                  <div className="glass-panel rounded-2xl p-6">
                    <p className="text-xs text-[#AAB4C8]">Payment & Confirmation</p>
                    <p className="mt-1 text-xl font-extrabold text-white">
                      ₹{new Intl.NumberFormat("en-IN").format(primaryReg.total_amount)} •{" "}
                      <span
                        className={
                          primaryReg.payment_status === "SUCCESS" ? "text-emerald-400" : "text-amber-300"
                        }
                      >
                        {primaryReg.payment_status}
                      </span>
                    </p>
                    {primaryReg.registration_status === "CONFIRMED" ? (
                      <a
                        href={`${getApiBaseUrl()}/registrations/${primaryReg.id}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-3 py-1.5 text-xs font-bold text-[#00D4FF]"
                      >
                        <Download className="h-3.5 w-3.5" /> Download Confirmation PDF
                      </a>
                    ) : (
                      <Link
                        href="/register"
                        className="mt-3 inline-block text-xs font-semibold text-amber-300 underline"
                      >
                        Complete / Reconcile Payment →
                      </Link>
                    )}
                  </div>
                </div>

                {/* Team & Participants */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                        <Users className="h-5 w-5 text-[#00D4FF]" />
                        Team Members ({primaryReg.team_name || "Solo"})
                      </h2>
                      <span className="text-xs uppercase text-[#AAB4C8]">
                        {primaryReg.registration_type.replace("_", " ")}
                      </span>
                    </div>
                    <div className="divide-y divide-white/10 text-sm">
                      {(primaryReg.participants || []).map((m, i) => (
                        <div key={i} className="py-3 flex flex-wrap justify-between gap-2">
                          <div>
                            <p className="font-semibold text-white">
                              {m.full_name}{" "}
                              {m.is_team_leader && (
                                <span className="ml-1.5 rounded bg-[#4263FF]/30 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF]">
                                  LEADER
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#AAB4C8]">{m.email} • {m.phone}</p>
                          </div>
                          <div className="text-right text-xs text-[#AAB4C8]">
                            <p className="capitalize">{m.participant_category.replace("_", " ")}</p>
                            <p>{m.city}, {m.state}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment History */}
                  <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
                      <Shield className="h-5 w-5 text-[#4263FF]" /> Payment History
                    </h2>
                    <div className="space-y-3 text-xs">
                      {(primaryReg.payments || []).length === 0 ? (
                        <p className="text-[#AAB4C8]">No payment orders initiated yet.</p>
                      ) : (
                        primaryReg.payments?.map((p) => (
                          <div key={p.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                            <div className="flex justify-between font-bold text-white">
                              <span>{p.order_id}</span>
                              <span>{p.payment_status}</span>
                            </div>
                            <p className="mt-1 text-[#AAB4C8]">
                              Provider: {p.provider} • ₹{p.amount}
                              {p.transaction_id ? ` • Ref: ${p.transaction_id}` : ""}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <DashboardSubmissionsPanel reg={primaryReg} onRefresh={loadRegistrations} />

                {/* Submission Roadmap Architecture (Upcoming Milestones) */}
                <div className="glass-panel rounded-2xl p-6">
                  <h2 className="text-lg font-bold text-white">Challenge Submission Milestones</h2>
                  <p className="mt-1 text-xs text-[#AAB4C8]">
                    Submission windows open according to the official event schedule announced by PMRG Solutions.
                  </p>
                  <div className="mt-5 grid gap-4 md:grid-cols-3">
                    {[
                      {
                        icon: FileText,
                        title: "Round 1 — Problem Pitch",
                        window: "Days 1–7 | Virtual",
                        desc: "One-page proposal, intended users, prototype approach, and demo plan.",
                      },
                      {
                        icon: Video,
                        title: "Round 2 — Build & Test",
                        window: "Days 8–24 | Virtual",
                        desc: "Working prototype, setup notes, test results, and 3-minute demo video.",
                      },
                      {
                        icon: CheckCircle2,
                        title: "Round 3 — Finale & Jury",
                        window: "Day 30 | In Person",
                        desc: "Shortlisting status, 5-minute live demonstration, and judge feedback.",
                      },
                    ].map((m) => (
                      <div key={m.title} className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                        <div className="flex items-center justify-between">
                          <m.icon className="h-5 w-5 text-[#00D4FF]" />
                          <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[10px] text-[#AAB4C8]">
                            <Clock className="h-3 w-3" /> Upcoming
                          </span>
                        </div>
                        <h3 className="mt-3 text-sm font-bold text-white">{m.title}</h3>
                        <p className="text-[11px] font-semibold text-[#4263FF]">{m.window}</p>
                        <p className="mt-2 text-xs text-[#AAB4C8]">{m.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
