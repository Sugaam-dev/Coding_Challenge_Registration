"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch, downloadProtectedFile } from "@/lib/api";
import { launchCashfreeCheckout } from "@/lib/cashfree";
import { OtpAuthInline } from "@/features/registration/OtpAuthInline";
import { DashboardSubmissionsPanel } from "@/components/dashboard/DashboardSubmissionsPanel";
import { DashboardAccountSecurityPanel } from "@/components/dashboard/DashboardAccountSecurityPanel";
import { getEventTimeline } from "@/services/eventService";
import { PaymentRecord, Registration } from "@/types";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  FileText,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
  Users,
  Video,
  X,
} from "lucide-react";

const IS_DEV_MODE = process.env.NEXT_PUBLIC_APP_ENV !== "production";

function formatRemaining(dueIso: string | null | undefined, nowMs: number): string {
  if (!dueIso) return "";
  const diff = new Date(dueIso).getTime() - nowMs;
  if (diff <= 0) return "Window expired — syncing status...";
  const mins = Math.floor(diff / 60000);
  const days = Math.floor(mins / (60 * 24));
  const hrs = Math.floor((mins % (60 * 24)) / 60);
  const remMins = mins % 60;
  if (days > 0) return `${days}d ${hrs}h ${remMins}m remaining`;
  if (hrs > 0) return `${hrs}h ${remMins}m remaining`;
  return `${Math.max(1, remMins)}m remaining`;
}

export default function ParticipantDashboardPage() {
  const { user, isLoading, refetchUser, logout } = useAuth();
  const { data: eventData, refetch: refetchEvent } = useCurrentEvent();
  const event = eventData?.event;
  const timeline = getEventTimeline(event);
  const toast = useToast();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [selectedRegId, setSelectedRegId] = useState<string>("");
  const [showAccountPanel, setShowAccountPanel] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [savingQuickProfile, setSavingQuickProfile] = useState(false);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [willingBusy, setWillingBusy] = useState(false);
  const setWillingError = (m: string | null) => { if (m) toast.error(m); };
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [declineNote, setDeclineNote] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutOrder, setCheckoutOrder] = useState<PaymentRecord | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const setCheckoutError = (m: string | null) => { if (m) toast.error(m); };
  const [pdfBusy, setPdfBusy] = useState(false);
  const setPdfError = (m: string | null) => { if (m) toast.error(m); };
  const lastDashSyncRef = useRef<number>(0);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName((prev) => prev || user.full_name || "");
      setProfilePhone((prev) => prev || user.phone || "");
    }
  }, [user?.full_name, user?.phone]);

  const handleSaveQuickProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = profileName.trim();
    const cleanPhone = profilePhone.trim();
    const digits = cleanPhone.replace(/\D/g, "");
    if (cleanName.length < 2 || cleanName.length > 150) {
      toast.error("Full name must be 2 to 150 characters.");
      return;
    }
    if (!digits || digits.length < 8 || digits.length > 15) {
      toast.error("Please enter a valid mobile number (8 to 15 digits with country code).");
      return;
    }
    setSavingQuickProfile(true);
    try {
      await apiFetch("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: cleanName, phone: cleanPhone }),
      });
      toast.success("Participant profile completed!");
      await refetchUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSavingQuickProfile(false);
    }
  };

  const loadRegistrations = (silent = false) => {
    if (!user) {
      setRegistrations([]);
      return;
    }
    if (!silent) setLoadingRegs(true);
    apiFetch<{ registrations: Registration[] }>("/registrations/me")
      .then((res) => setRegistrations(res.registrations || []))
      .catch(() => {
        if (!silent) setRegistrations([]);
      })
      .finally(() => {
        if (!silent) setLoadingRegs(false);
      });
  };

  useEffect(() => {
    loadRegistrations(false);
    if (!user) return;

    // Handle gateway redirect return URL (?order_id=...)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const returnOrderId = params.get("order_id");
      if (returnOrderId) {
        apiFetch<{ payment: PaymentRecord; registration: Registration }>("/payments/verify", {
          method: "POST",
          headers: { "Idempotency-Key": `ret_${returnOrderId}_${Date.now()}` },
          body: JSON.stringify({ order_id: returnOrderId }),
        })
          .then((ver) => {
            setRegistrations((prev) => prev.map((r) => (r.id === ver.registration.id ? ver.registration : r)));
            window.history.replaceState({}, "", "/dashboard");
          })
          .catch(() => {});
      }
    }

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        lastDashSyncRef.current = Date.now();
        loadRegistrations(true);
        void refetchEvent();
      }
    }, 30000);
    const onFocusOrVisible = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastDashSyncRef.current < 5000) return;
      lastDashSyncRef.current = now;
      loadRegistrations(true);
      void refetchEvent();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [user]);

  const primaryReg = registrations.find((r) => r.id === selectedRegId) || registrations[0] || null;
  const isLeader = Boolean(
    primaryReg && user && primaryReg.team_leader_email.toLowerCase() === user.email.toLowerCase()
  );
  const payableNow = primaryReg
    ? (primaryReg.initial_fee_inr && primaryReg.initial_fee_inr > 0
        ? primaryReg.initial_fee_inr
        : primaryReg.total_amount)
    : 0;

  const submitWillingness = async (willing: "YES" | "NO", note = "") => {
    if (!primaryReg) return;
    setWillingBusy(true);
    setWillingError(null);
    try {
      const res = await apiFetch<{ registration: Registration }>(`/registrations/${primaryReg.id}/willingness`, {
        method: "POST",
        body: JSON.stringify({ willing, note }),
      });
      setRegistrations((prev) => prev.map((r) => (r.id === res.registration.id ? res.registration : r)));
      setDeclineModalOpen(false);
      setDeclineNote("");
      toast.success(
        willing === "YES"
          ? "Seat priority confirmed! You are prioritized for the next payment batch."
          : "Preference saved."
      );
    } catch (err) {
      setWillingError((err as Error).message || "Unable to update fee willingness.");
    } finally {
      setWillingBusy(false);
    }
  };

  const openCheckoutModal = async () => {
    if (!primaryReg) return;
    setCheckoutOpen(true);
    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      const res = await apiFetch<{ payment: PaymentRecord }>("/payments/create-order", {
        method: "POST",
        headers: { "Idempotency-Key": `dash_ord_${primaryReg.id}_${Date.now()}` },
        body: JSON.stringify({ registration_id: primaryReg.id }),
      });
      setCheckoutOrder(res.payment);
    } catch (err) {
      setCheckoutError((err as Error).message || "Unable to create payment order.");
    } finally {
      setCheckoutBusy(false);
    }
  };

  const simulateCheckout = async (outcome: "success" | "failed" | "cancelled") => {
    if (!checkoutOrder) return;
    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      const res = await apiFetch<{ payment: PaymentRecord; registration: Registration }>("/payments/verify", {
        method: "POST",
        headers: { "Idempotency-Key": `dash_ver_${checkoutOrder.order_id}_${outcome}_${Date.now()}` },
        body: JSON.stringify({ order_id: checkoutOrder.order_id, simulate_outcome: outcome }),
      });
      setCheckoutOrder(res.payment);
      setRegistrations((prev) => prev.map((r) => (r.id === res.registration.id ? res.registration : r)));
      if (res.registration.registration_status === "CONFIRMED") {
        setCheckoutOpen(false);
        toast.success("Payment verified! Registration confirmed.");
      }
    } catch (err) {
      setCheckoutError((err as Error).message || "Payment verification error.");
    } finally {
      setCheckoutBusy(false);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar announcement={event?.announcement_banner} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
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
              <div className="flex flex-wrap items-center gap-2.5">
                {registrations.length > 1 && (
                  <select
                    value={primaryReg?.id || ""}
                    onChange={(e) => setSelectedRegId(e.target.value)}
                    aria-label="Select Registration"
                    className="rounded-xl border border-white/15 bg-[#0D152B] px-3 py-2 text-xs font-semibold text-white"
                  >
                    {registrations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.registration_code} — {r.challenge_sector}: {r.challenge_title} ({r.registration_status.replaceAll("_", " ")})
                      </option>
                    ))}
                  </select>
                )}
                {event?.is_registration_open &&
                  registrations.filter((r) =>
                    ["DRAFT", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "CONFIRMED"].includes(r.registration_status)
                  ).length < (event?.max_challenges_per_participant ?? 1) && (
                    <Link
                      href="/register?new=1"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 text-xs font-bold text-white"
                    >
                      + Enter Another Challenge ({registrations.filter((r) =>
                        ["DRAFT", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "CONFIRMED"].includes(r.registration_status)
                      ).length}/{event?.max_challenges_per_participant ?? 1})
                    </Link>
                  )}
                <button
                  type="button"
                  onClick={() => setShowAccountPanel((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    showAccountPanel
                      ? "border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]"
                      : "border-white/15 text-[#AAB4C8] hover:text-white"
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" /> Account &amp; Security
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-[#AAB4C8] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              </div>
            </div>

            {(!user.full_name?.trim() || !user.phone?.trim()) && (
              <form
                onSubmit={handleSaveQuickProfile}
                noValidate
                className="glass-panel rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 p-5 sm:p-6 space-y-4"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                    Complete Your Profile
                  </p>
                  <h2 className="mt-1 text-base font-bold text-white">
                    Add your Full Name and Mobile Number to finish account setup
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Full Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={150}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Mobile Number *</label>
                    <PhoneInput
                      defaultCountry="IN"
                      international
                      countryCallingCodeEditable={false}
                      limitMaxLength
                      numberInputProps={{ maxLength: 18, required: true }}
                      value={profilePhone || undefined}
                      onChange={(val) => {
                        if (val && val.replace(/\D/g, "").length > 15) return;
                        setProfilePhone(val || "");
                      }}
                      placeholder="+91 98765 43210"
                      className="pmrg-phone-input"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingQuickProfile}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {savingQuickProfile ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            )}

            {showAccountPanel && (
              <DashboardAccountSecurityPanel
                user={user}
                onProfileUpdated={refetchUser}
                onLoggedOutAll={() => {
                  setShowAccountPanel(false);
                  void refetchUser();
                }}
              />
            )}

            {loadingRegs ? (
              <div className="glass-panel rounded-2xl p-8 text-sm text-[#AAB4C8]">
                Loading registration details...
              </div>
            ) : !primaryReg ? (
              <div className="glass-panel rounded-2xl p-8 text-center">
                <h2 className="text-xl font-bold text-white">No Registration Found Yet</h2>
                <p className="mt-2 text-sm text-[#AAB4C8]">
                  Start or resume your registration{event?.name ? ` for ${event.name}` : ""}.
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
                {registrations.length > 1 && (
                  <div className="glass-panel rounded-2xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#00D4FF]">
                        Your Problem Track Entries ({registrations.length})
                      </span>
                      <span className="text-[#AAB4C8]">
                        Switch tracks to manage separate payments, PDF invoices, and submissions
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {registrations.map((r) => {
                        const isSel = r.id === primaryReg.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedRegId(r.id)}
                            className={`text-left rounded-xl border p-3 transition ${
                              isSel
                                ? "border-[#00D4FF] bg-[#00D4FF]/10"
                                : "border-white/10 bg-[#080D1B]/70 hover:border-white/25"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-bold text-[#00D4FF]">
                                {r.registration_code}
                              </span>
                              <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white">
                                {r.registration_status.replaceAll("_", " ")}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs font-bold text-white">
                              {r.challenge_sector}: {r.challenge_title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#AAB4C8]">
                              {r.registration_type === "solo" ? "Individual (Solo)" : r.team_name || "Team"} • Payment: {r.payment_status}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5-Stage Lifecycle Stepper */}
                <div className="glass-panel rounded-2xl p-5">
                  <div className="grid gap-3 sm:grid-cols-5 text-xs">
                    {[
                      { label: "1. Applied", done: true },
                      {
                        label: "2. Review",
                        done: ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "CONFIRMED"].includes(
                          primaryReg.registration_status
                        ),
                        active: primaryReg.registration_status === "UNDER_REVIEW" || primaryReg.registration_status === "WAITLISTED",
                      },
                      {
                        label: "3. Seat Priority",
                        done: primaryReg.willing_to_pay === "YES" || primaryReg.registration_status === "CONFIRMED",
                        active: Boolean(primaryReg.willingness_requested_at) && primaryReg.willing_to_pay === "PENDING" && primaryReg.registration_status !== "REJECTED",
                      },
                      {
                        label: "4. Payment Unlocked",
                        done: primaryReg.registration_status === "CONFIRMED",
                        active: primaryReg.payment_unlocked || primaryReg.registration_status === "PAYMENT_ELIGIBLE",
                      },
                      {
                        label: "5. Confirmed & R1",
                        done: primaryReg.registration_status === "CONFIRMED",
                        active: false,
                      },
                    ].map((st) => (
                      <div
                        key={st.label}
                        className={`rounded-xl border px-3 py-2.5 flex items-center gap-2 ${
                          st.done
                            ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                            : st.active
                              ? "border-[#00D4FF]/50 bg-[#00D4FF]/10 text-white"
                              : "border-white/10 bg-[#080D1B]/60 text-[#AAB4C8]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            st.done ? "bg-emerald-400" : st.active ? "bg-[#00D4FF]" : "bg-white/20"
                          }`}
                        />
                        <span className="font-semibold">{st.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status Gate & Pre-Payment Fee Willingness Action Cards */}
                {primaryReg.registration_status === "PAYMENT_EXPIRED" && (
                  <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                        <AlertCircle className="h-4 w-4" /> Payment Window Expired
                      </span>
                      <h2 className="text-lg font-bold text-white">Your unlocked payment window closed without payment</h2>
                      <p className="text-xs text-[#E2E8F0]">
                        {primaryReg.registration_type === "solo"
                          ? "Seat reservation expired automatically to keep cohort slots fair. If you are still ready to participate, reach out to request an extension."
                          : "Seat reservation expired automatically to keep cohort slots fair. If your team is still ready to participate, reach out to request an extension."}
                      </p>
                      {primaryReg.admin_decision_note && (
                        <p className="text-xs text-rose-200">Organizer Note: {primaryReg.admin_decision_note}</p>
                      )}
                    </div>
                    <Link
                      href="/contact"
                      className="rounded-xl border border-rose-300/40 bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500/30"
                    >
                      Request Extension →
                    </Link>
                  </div>
                )}

                {primaryReg.registration_status === "REJECTED" && (
                  <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                      <AlertCircle className="h-4 w-4" /> Application Not Selected
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-white">This registration was not selected for this cohort</h2>
                    {primaryReg.admin_decision_note && (
                      <p className="mt-1.5 text-xs text-rose-200">Organizer Note: {primaryReg.admin_decision_note}</p>
                    )}
                  </div>
                )}

                {primaryReg.registration_status === "WAITLISTED" && (
                  <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-6">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                      <Clock className="h-4 w-4" /> Waitlisted
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      {primaryReg.registration_type === "solo"
                        ? "You are currently on the priority waitlist"
                        : "Your team is currently on the priority waitlist"}
                    </h2>
                    <p className="mt-1 text-xs text-[#E2E8F0]">
                      Confirming your fee willingness below helps organizers notify waitlisted{" "}
                      {primaryReg.registration_type === "solo" ? "participants" : "teams"} immediately if seats open.
                    </p>
                    {primaryReg.admin_decision_note && (
                      <p className="mt-1.5 text-xs text-amber-200">Organizer Note: {primaryReg.admin_decision_note}</p>
                    )}
                  </div>
                )}

                {/* Calm Under Review State (before Cohort Seat Priority invite) */}
                {primaryReg.registration_status === "UNDER_REVIEW" &&
                  !primaryReg.willingness_requested_at &&
                  primaryReg.willing_to_pay === "PENDING" && (
                  <div className="glass-panel rounded-2xl border border-white/15 p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                          <Clock className="h-4 w-4" /> Application Under Review
                        </span>
                        <h2 className="mt-1 text-lg font-bold text-white">
                          Your application is queued for cohort screening
                        </h2>
                        <p className="mt-1 text-xs text-[#AAB4C8]">
                          No payment is due right now. When your cohort batch opens, shortlisted entries receive a{" "}
                          <strong className="text-white">Cohort Seat Priority</strong> invite via email and right here before payment unlocks
                          {" "}(Track Fee: <strong className="text-[#00D4FF]">₹{new Intl.NumberFormat("en-IN").format(payableNow)}</strong>
                          {(primaryReg.initial_gst_inr ?? 0) > 0
                            ? ` = Base ₹${new Intl.NumberFormat("en-IN").format(primaryReg.initial_base_fee_inr || 0)} + ${primaryReg.gst_rate_percent ?? 18}% GST ₹${new Intl.NumberFormat("en-IN").format(primaryReg.initial_gst_inr || 0)}`
                            : ""}
                          ).
                        </p>
                      </div>
                      {isLeader && (
                        <button
                          type="button"
                          disabled={willingBusy}
                          onClick={() => submitWillingness("YES")}
                          className="rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2 text-xs font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20 disabled:opacity-60"
                        >
                          {willingBusy ? "Saving..." : "Funding Ready? Pre-Confirm Seat Priority"}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Prominent Cohort Seat Priority Card (shown once invited or already responded) */}
                {(primaryReg.willingness_requested_at || primaryReg.willing_to_pay !== "PENDING") &&
                  primaryReg.registration_status !== "CONFIRMED" &&
                  primaryReg.registration_status !== "REJECTED" &&
                  primaryReg.registration_status !== "PAYMENT_EXPIRED" && (
                  <div className="glass-panel rounded-2xl p-6 border border-[#00D4FF]/40 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                          Cohort Seat Priority
                        </span>
                        <h2 className="mt-1 text-lg font-bold text-white">
                          {primaryReg.willing_to_pay === "YES"
                            ? `Seat Priority Confirmed (₹${new Intl.NumberFormat("en-IN").format(payableNow)} incl. GST)`
                            : `Confirm Seat Priority for Upcoming Batch (₹${new Intl.NumberFormat("en-IN").format(payableNow)} incl. GST)`}
                        </h2>
                        <p className="mt-1 text-xs text-[#AAB4C8]">
                          {(primaryReg.initial_gst_inr ?? 0) > 0
                            ? `Fee breakdown: Base ₹${new Intl.NumberFormat("en-IN").format(primaryReg.initial_base_fee_inr || 0)} + ${primaryReg.gst_rate_percent ?? 18}% GST (₹${new Intl.NumberFormat("en-IN").format(primaryReg.initial_gst_inr || 0)}). `
                            : ""}
                          {primaryReg.registration_type === "solo"
                            ? "Entries confirming seat priority are unlocked ahead of the general waitlist"
                            : "Teams confirming seat priority are unlocked ahead of the general waitlist"}
                          {(primaryReg.selection_fee_inr ?? 0) > 0
                            ? ` (+ ₹${new Intl.NumberFormat("en-IN").format(primaryReg.selection_fee_inr!)} only if shortlisted for Round 2).`
                            : "."}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          primaryReg.willing_to_pay === "YES"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : primaryReg.willing_to_pay === "NO"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-[#00D4FF]/20 text-[#00D4FF]"
                        }`}
                      >
                        {primaryReg.willing_to_pay === "YES"
                          ? "Priority Confirmed"
                          : primaryReg.willing_to_pay === "NO"
                            ? "Skipped Batch"
                            : "Action Invited"}
                      </span>
                    </div>

                    {primaryReg.willing_to_pay === "NO" && primaryReg.willingness_note && (
                      <p className="text-xs text-[#AAB4C8]">
                        Your note: <span className="text-white">{primaryReg.willingness_note}</span>
                      </p>
                    )}

                    {isLeader ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={willingBusy}
                          onClick={() => submitWillingness("YES")}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                        >
                          {willingBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          {primaryReg.willing_to_pay === "YES"
                            ? `Seat Priority Confirmed (₹${new Intl.NumberFormat("en-IN").format(payableNow)})`
                            : `Confirm Seat Priority (₹${new Intl.NumberFormat("en-IN").format(payableNow)})`}
                        </button>
                        <button
                          type="button"
                          disabled={willingBusy}
                          onClick={() => {
                            setDeclineNote(primaryReg.willingness_note || "");
                            setDeclineModalOpen(true);
                          }}
                          className="rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-[#AAB4C8] hover:text-white disabled:opacity-60"
                        >
                          Skip This Batch / Defer
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[#AAB4C8]">
                        Only the Team Leader (<strong className="text-white">{primaryReg.team_leader_email}</strong>) can confirm seat priority.
                      </p>
                    )}
                  </div>
                )}

                {((primaryReg.payment_unlocked && primaryReg.payment_status !== "SUCCESS") ||
                  primaryReg.registration_status === "PAYMENT_ELIGIBLE" ||
                  primaryReg.registration_status === "PENDING_PAYMENT" ||
                  primaryReg.registration_status === "PAYMENT_PROCESSING") &&
                  primaryReg.registration_status !== "CONFIRMED" &&
                  primaryReg.registration_status !== "PAYMENT_EXPIRED" &&
                  primaryReg.registration_status !== "REJECTED" && (
                    <div className="rounded-2xl border border-[#00D4FF]/50 bg-[#00D4FF]/10 p-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                          <CreditCard className="h-4 w-4" /> Payment Access Unlocked
                        </span>
                        <h2 className="text-xl font-bold text-white">
                          Complete ₹{new Intl.NumberFormat("en-IN").format(payableNow)} to Confirm Your Seat & Unlock Round 1
                        </h2>
                        {primaryReg.payment_due_at && (
                          <p className="text-xs text-[#D8E2F8] flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#00D4FF]" />
                            Deadline:{" "}
                            <strong className="text-white">
                              {new Date(primaryReg.payment_due_at).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </strong>{" "}
                            • <span className="text-amber-300 font-semibold">{formatRemaining(primaryReg.payment_due_at, nowMs)}</span>
                          </p>
                        )}
                        {primaryReg.admin_decision_note && (
                          <p className="text-xs text-[#AAB4C8]">Organizer Note: {primaryReg.admin_decision_note}</p>
                        )}
                      </div>
                      {isLeader ? (
                        <button
                          type="button"
                          onClick={openCheckoutModal}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-[#4263FF]/30"
                        >
                          <CreditCard className="h-4 w-4" /> Complete Payment Now
                        </button>
                      ) : (
                        <span className="text-xs text-[#AAB4C8]">
                          Ask Team Leader ({primaryReg.team_leader_email}) to complete payment.
                        </span>
                      )}
                    </div>
                  )}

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
                      <div className="mt-3 space-y-1.5">
                        <button
                          type="button"
                          disabled={pdfBusy}
                          onClick={async () => {
                            setPdfBusy(true);
                            setPdfError(null);
                            try {
                              await downloadProtectedFile(
                                `/registrations/${primaryReg.id}/pdf`,
                                `PMRG-Invoice-${primaryReg.registration_code}.pdf`
                              );
                            } catch (err) {
                              setPdfError((err as Error).message || "Failed to download invoice PDF.");
                            } finally {
                              setPdfBusy(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-3 py-1.5 text-xs font-bold text-[#00D4FF] disabled:opacity-60"
                        >
                          {pdfBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                          {pdfBusy ? "Downloading PDF..." : "Download Official Invoice PDF"}
                        </button>
                      </div>
                    ) : primaryReg.payment_unlocked || primaryReg.registration_status === "PAYMENT_ELIGIBLE" ? (
                      <button
                        type="button"
                        onClick={openCheckoutModal}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-3 py-1.5 text-xs font-bold text-[#00D4FF]"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Complete Payment Now →
                      </button>
                    ) : (
                      <p className="mt-3 text-xs text-[#AAB4C8]">
                        {primaryReg.registration_status === "UNDER_REVIEW"
                          ? "Awaiting organizer payment unlock"
                          : primaryReg.registration_status === "WAITLISTED"
                            ? "On waitlist — no fee due yet"
                            : primaryReg.registration_status === "PAYMENT_EXPIRED"
                              ? "Payment window closed"
                              : "Check application status above"}
                      </p>
                    )}
                  </div>
                </div>

                {/* Team & Participants */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                        <Users className="h-5 w-5 text-[#00D4FF]" />
                        {primaryReg.registration_type === "solo"
                          ? "Participant Profile (Individual)"
                          : `Team Members (${primaryReg.team_name || "Team"})`}
                      </h2>
                      <span className="text-xs uppercase text-[#AAB4C8]">
                        {primaryReg.registration_type === "solo"
                          ? "Individual (Solo)"
                          : primaryReg.registration_type.replace("_", " ")}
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
                                  {primaryReg.registration_type === "solo" ? "INDIVIDUAL" : "LEADER"}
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
                            <div className="flex items-center justify-between gap-2 font-bold text-white">
                              <span className="font-mono">{p.order_id}</span>
                              <span className={p.payment_status === "SUCCESS" ? "text-emerald-300" : "text-amber-300"}>
                                {p.payment_status}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] font-semibold text-[#00D4FF]">
                              {p.payment_stage === "SELECTION" ? "Round 2 Selection Fee" : "Round 1 Entry Fee"} • {primaryReg.challenge_sector}: {primaryReg.challenge_title}
                            </p>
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

                <DashboardSubmissionsPanel
                  reg={primaryReg}
                  challenge={(eventData?.challenges || []).find((c) => c.slug === primaryReg.challenge_slug)}
                  onRefresh={loadRegistrations}
                />

                {/* Submission Roadmap Architecture (Live Event Timeline) */}
                {timeline.length > 0 && (
                  <div className="glass-panel rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-white">Challenge Submission Milestones</h2>
                    <p className="mt-1 text-xs text-[#AAB4C8]">
                      Submission windows open according to the official event schedule announced by {event?.organiser || "the organisers"}.
                    </p>
                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                      {timeline.map((m, idx) => {
                        const StageIcon = idx === 0 ? FileText : idx === 1 ? Video : CheckCircle2;
                        return (
                          <div key={`${m.stage}-${idx}`} className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                            <div className="flex items-center justify-between">
                              <StageIcon className="h-5 w-5 text-[#00D4FF]" />
                              <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[10px] text-[#AAB4C8]">
                                <Clock className="h-3 w-3" /> {m.stage}
                              </span>
                            </div>
                            <h3 className="mt-3 text-sm font-bold text-white">{m.title}</h3>
                            <p className="text-[11px] font-semibold text-[#4263FF]">{m.window}</p>
                            <p className="mt-2 text-xs text-[#AAB4C8]">{m.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
      {/* Willingness Decline Modal */}
      {declineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="glass-panel w-full max-w-md rounded-2xl border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Skip This Batch / Defer</h3>
              <button
                type="button"
                onClick={() => setDeclineModalOpen(false)}
                className="text-[#AAB4C8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#AAB4C8]">
              Let our organizers know why your team is deferring right now (optional — e.g. awaiting college sponsorship or exam schedule). You can confirm seat priority anytime later.
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={declineNote}
              onChange={(e) => setDeclineNote(e.target.value)}
              placeholder="Optional note for organizers (max 500 chars)..."
              className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineModalOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-[#AAB4C8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={willingBusy}
                onClick={() => submitWillingness("NO", declineNote)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {willingBusy ? "Saving..." : "Submit Response"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Dashboard Unlocked Payment Checkout Modal */}
      {checkoutOpen && primaryReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-[#00D4FF]/40 p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">Secure Checkout</p>
                <h3 className="mt-1 text-xl font-bold text-white">
                  Pay ₹{new Intl.NumberFormat("en-IN").format(payableNow)}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-white">
                  {primaryReg.challenge_sector}: {primaryReg.challenge_title}
                </p>
                <p className="text-xs text-[#AAB4C8]">
                  Ref: {primaryReg.registration_code}
                  {checkoutOrder ? ` • Order: ${checkoutOrder.order_id}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="text-[#AAB4C8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {checkoutBusy && !checkoutOrder ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#AAB4C8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" /> Creating payment order...
              </div>
            ) : checkoutOrder ? (
              checkoutOrder.provider === "cashfree" && checkoutOrder.provider_session_id ? (
                <div className="space-y-3 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 p-4">
                  <p className="text-xs font-bold text-white">Pay Securely via Cashfree Gateway</p>
                  <p className="text-[11px] text-[#AAB4C8]">
                    Status: <strong className="text-white">{checkoutOrder.payment_status}</strong> • UPI, Cards &amp; NetBanking supported
                  </p>
                  <button
                    type="button"
                    disabled={checkoutBusy}
                    onClick={async () => {
                      setCheckoutBusy(true);
                      setCheckoutError(null);
                      try {
                        const cfRes = await launchCashfreeCheckout(
                          checkoutOrder.provider_session_id!,
                          checkoutOrder.provider_env
                        );
                        if (!cfRes.completed && cfRes.error) {
                          setCheckoutError(cfRes.error);
                        }
                        const ver = await apiFetch<{ payment: PaymentRecord; registration: Registration }>("/payments/verify", {
                          method: "POST",
                          headers: { "Idempotency-Key": `dash_cf_${checkoutOrder.order_id}_${Date.now()}` },
                          body: JSON.stringify({ order_id: checkoutOrder.order_id }),
                        });
                        setCheckoutOrder(ver.payment);
                        setRegistrations((prev) => prev.map((r) => (r.id === ver.registration.id ? ver.registration : r)));
                        if (ver.registration.registration_status === "CONFIRMED") {
                          setCheckoutOpen(false);
                        }
                      } catch (err) {
                        setCheckoutError((err as Error).message || "Unable to launch Cashfree checkout.");
                      } finally {
                        setCheckoutBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {checkoutBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                    {checkoutBusy ? "Verifying Payment..." : "Pay Now via Cashfree"}
                  </button>
                </div>
              ) : checkoutOrder.provider === "dummy" || (!checkoutOrder.provider && IS_DEV_MODE) ? (
                <div className="space-y-3 rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/10 p-4">
                  <p className="text-xs font-bold text-white">Test Payment Simulator</p>
                  <p className="text-[11px] text-[#AAB4C8]">
                    Status: <strong className="text-white">{checkoutOrder.payment_status}</strong>. Cashfree Checkout activates automatically once{" "}
                    <code className="text-cyan-300">PAYMENT_PROVIDER=cashfree</code> and API keys are set in{" "}
                    <code className="text-cyan-300">.env</code>.
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <button
                      type="button"
                      disabled={checkoutBusy}
                      onClick={() => simulateCheckout("success")}
                      className="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Simulate Success
                    </button>
                    <button
                      type="button"
                      disabled={checkoutBusy}
                      onClick={() => simulateCheckout("failed")}
                      className="rounded-xl bg-rose-600/80 px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-50"
                    >
                      Simulate Failed
                    </button>
                    <button
                      type="button"
                      disabled={checkoutBusy}
                      onClick={() => simulateCheckout("cancelled")}
                      className="rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50"
                    >
                      Simulate Cancelled
                    </button>
                  </div>
                  {(checkoutOrder.payment_status === "FAILED" || checkoutOrder.payment_status === "CANCELLED") && (
                    <button
                      type="button"
                      disabled={checkoutBusy}
                      onClick={openCheckoutModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#080D1B]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retry Payment
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-[#AAB4C8] space-y-2">
                  <p>
                    Order <strong className="text-white">{checkoutOrder.order_id}</strong> is ready via{" "}
                    <strong className="text-white">{checkoutOrder.provider}</strong>.
                  </p>
                  <p>Complete your payment in the active gateway session and click Refresh once paid.</p>
                </div>
              )
            ) : null}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
