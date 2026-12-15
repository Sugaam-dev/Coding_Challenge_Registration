"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { apiFetch } from "@/lib/api";
import {
  CurrentEventPayload,
  getActiveRegistrationTiers,
  getTierFeeBreakdown,
} from "@/services/eventService";
import { Registration } from "@/types";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Lock,
  Mail,
  Phone,
  ReceiptIndianRupee,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";

interface PaymentPageClientProps {
  initialData?: CurrentEventPayload | null;
}

export function PaymentPageClient({ initialData }: PaymentPageClientProps) {
  const { data, isLoading, isError, refetch } = useCurrentEvent(initialData);
  const { user } = useAuth();
  const [myRegs, setMyRegs] = useState<Registration[]>([]);

  useEffect(() => {
    if (!user) {
      setMyRegs([]);
      return;
    }
    apiFetch<{ registrations: Registration[] }>("/registrations/me")
      .then((res) => setMyRegs(res.registrations || []))
      .catch(() => setMyRegs([]));
  }, [user?.id]);

  const event = data?.event;
  const challenges = (data?.challenges || []).filter((c) => c.is_active !== false);
  const tiers = getActiveRegistrationTiers(event);
  const gstRate = event?.gst_rate_percent ?? 18;
  const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  const payableRegs = myRegs.filter((r) => {
    const initialDue = ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "PAYMENT_EXPIRED"].includes(
      r.registration_status,
    );
    const selFee = r.selection_fee_inr ?? 0;
    const selPaid = r.selection_paid_amount ?? 0;
    const selectionDue = r.selection_status === "SHORTLISTED" && selFee > 0 && selPaid < selFee;
    return initialDue || selectionDue;
  });

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event?.announcement_banner} />
      {isLoading ? (
        <EventLoadingState message="Loading registration fee schedule..." />
      ) : isError || !event ? (
        <EventErrorState
          message="Unable to load live fee details right now."
          onRetry={() => void refetch()}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16 sm:px-6 lg:px-8 2xl:max-w-7xl">
          {/* Header */}
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#00D4FF]">
                <ShieldCheck className="h-3.5 w-3.5" /> Official Online Payment &amp; Fee Schedule
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Participation Fees &amp; Checkout
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#AAB4C8]">
                Transparent INR pricing (inclusive of {gstRate}% GST) for{" "}
                <strong className="text-white">{event.name}</strong>, organised by{" "}
                <strong className="text-white">{event.organiser || "PMRG Solutions"}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#4263FF]/25 transition hover:opacity-95"
              >
                Register &amp; Apply <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-[#00D4FF]/40"
              >
                <CreditCard className="h-4 w-4 text-[#00D4FF]" /> Pay in Dashboard
              </Link>
            </div>
          </div>

          {/* Authenticated Participant Payable Banner */}
          {payableRegs.length > 0 && (
            <div className="mt-8 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Payment Unlocked for Your Account ({user?.email})
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {payableRegs[0].registration_code} — {payableRegs[0].challenge_title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#D8E2F8]">
                    {payableRegs[0].selection_status === "SHORTLISTED" &&
                    (payableRegs[0].selection_fee_inr ?? 0) > (payableRegs[0].selection_paid_amount ?? 0)
                      ? `Round 2 Shortlist Fee Due: ₹${fmt(
                          (payableRegs[0].selection_fee_inr ?? 0) -
                            (payableRegs[0].selection_paid_amount ?? 0),
                        )}`
                      : `Stage 1 Entry Fee Due: ₹${fmt(
                          payableRegs[0].initial_fee_inr || payableRegs[0].total_amount || 0,
                        )} (Status: ${payableRegs[0].registration_status})`}
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-[#080D1B] transition hover:bg-emerald-300"
                >
                  Complete Cashfree Payment <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Active Registration Tiers & GST Breakdown */}
          <section className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Official Registration Fee Tiers (INR)
              </h2>
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-[#AAB4C8]">
                Currency: INR (₹) • GST Rate: {gstRate}%
              </span>
            </div>

            {tiers.length === 0 ? (
              <div className="glass-panel mt-5 rounded-2xl p-6 text-sm text-[#AAB4C8]">
                No active fee tiers are configured right now. Contact the organisers at{" "}
                <span className="text-white">{event.contact_email}</span>.
              </div>
            ) : (
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {tiers.map((tier) => {
                  const brk = getTierFeeBreakdown(tier, gstRate);
                  const isTeam = tier.team_size > 1;
                  return (
                    <div
                      key={tier.code}
                      className="glass-panel flex flex-col justify-between rounded-2xl border border-white/15 p-6 sm:p-7"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="inline-block rounded-full bg-[#4263FF]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#93C5FD]">
                              {isTeam ? `${tier.team_size} Members` : "1 Member (Solo)"}
                            </span>
                            <h3 className="mt-3 text-xl font-extrabold text-white">{tier.label}</h3>
                            {tier.description && (
                              <p className="mt-1 text-xs text-[#AAB4C8]">{tier.description}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-xs uppercase tracking-wider text-[#AAB4C8]">Stage 1 Payable</p>
                            <p className="text-3xl font-extrabold text-[#00D4FF]">
                              ₹{fmt(brk.initTotal)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 space-y-2 rounded-xl border border-white/10 bg-[#080D1B]/75 p-4 text-xs">
                          <div className="flex items-center justify-between text-[#AAB4C8]">
                            <span>Stage 1 Base Participation Fee</span>
                            <span className="font-mono text-white">₹{fmt(brk.initBase)}</span>
                          </div>
                          <div className="flex items-center justify-between text-[#AAB4C8]">
                            <span>GST ({gstRate}%)</span>
                            <span className="font-mono text-white">₹{fmt(brk.initGST)}</span>
                          </div>
                          <div className="flex items-center justify-between border-t border-white/10 pt-2 font-bold text-white">
                            <span>Stage 1 Total (Payable on Payment Unlock)</span>
                            <span className="font-mono text-[#00D4FF]">₹{fmt(brk.initTotal)}</span>
                          </div>
                          {brk.selTotal > 0 && (
                            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[#D8E2F8]">
                              <span>Stage 2 Shortlist Fee (If Shortlisted for Round 2)</span>
                              <span className="font-mono font-semibold text-white">
                                ₹{fmt(brk.selTotal)} (Base ₹{fmt(brk.selBase)} + GST ₹{fmt(brk.selGST)})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                          href={`/register?type=${encodeURIComponent(tier.code)}`}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-95"
                        >
                          Register {tier.label} <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link
                          href="/dashboard"
                          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#D8E2F8] hover:text-white"
                        >
                          Pay Existing Entry
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Checkout Flow & Supported Methods */}
          <section className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                <Lock className="h-4 w-4" /> How Payment Works
              </div>
              <h2 className="text-lg font-bold text-white">Step-by-Step Payment Flow</h2>
              <ol className="space-y-3 text-sm text-[#AAB4C8]">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4263FF]/25 font-mono text-xs font-bold text-[#93C5FD]">
                    1
                  </span>
                  <span>
                    Select a challenge track and submit your application on{" "}
                    <Link href="/register" className="text-[#00D4FF] hover:underline">
                      /register
                    </Link>{" "}
                    with participant details and initial solution approach.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4263FF]/25 font-mono text-xs font-bold text-[#93C5FD]">
                    2
                  </span>
                  <span>
                    Once your cohort entry is reviewed and payment access is unlocked, sign in via Email OTP at{" "}
                    <Link href="/dashboard" className="text-[#00D4FF] hover:underline">
                      /dashboard
                    </Link>
                    .
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4263FF]/25 font-mono text-xs font-bold text-[#93C5FD]">
                    3
                  </span>
                  <span>
                    Click <strong className="text-white">Pay Now</strong> to launch Cashfree Checkout securely in INR and complete payment via UPI, Card, NetBanking, or Wallet.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4263FF]/25 font-mono text-xs font-bold text-[#93C5FD]">
                    4
                  </span>
                  <span>
                    Your registration confirms immediately on verification, and your{" "}
                    <strong className="text-white">Official GST Tax Invoice PDF</strong> becomes available for download.
                  </span>
                </li>
              </ol>
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <ReceiptIndianRupee className="h-4 w-4" /> Cashfree Payment Gateway
              </div>
              <h2 className="text-lg font-bold text-white">Supported Payment Methods &amp; Security</h2>
              <p className="text-xs leading-relaxed text-[#AAB4C8]">
                All payments are processed securely via <strong className="text-white">Cashfree Payments</strong> over
                256-bit TLS encryption with real-time webhook verification and server-side GST calculation. No card
                numbers or UPI credentials are stored on our servers.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#080D1B]/70 px-3.5 py-3">
                  <Smartphone className="h-4 w-4 text-[#00D4FF]" />
                  <span>UPI / QR (GPay, PhonePe, Paytm)</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#080D1B]/70 px-3.5 py-3">
                  <CreditCard className="h-4 w-4 text-[#00D4FF]" />
                  <span>Credit &amp; Debit Cards (RuPay, Visa, MC)</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#080D1B]/70 px-3.5 py-3">
                  <Landmark className="h-4 w-4 text-[#00D4FF]" />
                  <span>Indian NetBanking</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#080D1B]/70 px-3.5 py-3">
                  <Wallet className="h-4 w-4 text-[#00D4FF]" />
                  <span>Supported Wallets &amp; Instant GST Invoice</span>
                </div>
              </div>
            </div>
          </section>

          {/* Active Challenge Tracks */}
          {challenges.length > 0 && (
            <section className="glass-panel mt-10 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white">Eligible Challenge Tracks Covered</h2>
              <p className="mt-1 text-xs text-[#AAB4C8]">
                Registration fee applies per challenge track entry selected by the participant or team.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {challenges.map((ch) => (
                  <Link
                    key={ch.id}
                    href={`/challenges/${ch.slug}`}
                    className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 transition hover:border-[#00D4FF]/40"
                  >
                    <span className="font-mono text-[11px] font-bold text-[#00D4FF]">{ch.code}</span>
                    <p className="mt-1 text-sm font-semibold text-white">{ch.title}</p>
                    <p className="mt-1 text-xs text-[#AAB4C8]">{ch.category_name || ch.sector}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Billing, Refund Policy & Merchant Contact */}
          <section className="glass-panel mt-10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
                <FileText className="h-4 w-4 text-[#00D4FF]" /> Billing, Cancellation &amp; Refund Policy
              </h2>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-[#AAB4C8]">
                Terms {event.terms_version || "v1.0"}
              </span>
            </div>
            <p className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 text-xs leading-relaxed text-[#D8E2F8]">
              {event.refund_policy?.trim() ||
                "Registration fees become final once confirmed via the authorised payment gateway. Confirmed entries may only be refunded under verified organiser exceptions or event cancellation."}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-[#AAB4C8]">
              <div className="flex flex-wrap items-center gap-5">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Building2 className="h-3.5 w-3.5 text-[#00D4FF]" />
                  {event.organiser || "PMRG Solutions"}
                </span>
                {event.contact_email && (
                  <a
                    href={`mailto:${event.contact_email}`}
                    className="inline-flex items-center gap-1.5 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#00D4FF]" />
                    {event.contact_email}
                  </a>
                )}
                {event.contact_phone && (
                  <a
                    href={`tel:${event.contact_phone}`}
                    className="inline-flex items-center gap-1.5 hover:text-white"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#00D4FF]" />
                    {event.contact_phone}
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-4 font-semibold text-[#00D4FF]">
                <Link href="/terms" className="hover:underline">
                  Terms &amp; Conditions
                </Link>
                <Link href="/privacy" className="hover:underline">
                  Privacy Policy
                </Link>
                <Link href="/contact" className="hover:underline">
                  Support &amp; Billing Inquiry
                </Link>
              </div>
            </div>
          </section>
        </main>
      )}
      <Footer />
    </div>
  );
}
