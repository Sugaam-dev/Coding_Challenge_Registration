"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { Registration } from "@/types";
import { CATEGORY_LABELS } from "@/features/registration/validation";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Phone,
  Unlock,
  Users,
  X,
} from "lucide-react";

type GateAction =
  | "enable_payment"
  | "extend_deadline"
  | "request_willingness"
  | "waitlist"
  | "revoke_payment"
  | "reject";

interface Props {
  reg: Registration;
  canGatePayment: boolean;
  canReviewSubmissions?: boolean;
  gateBusy: boolean;
  onClose: () => void;
  onRefresh?: () => void;
  onOpenDeadlineModal: (action: "enable_payment" | "extend_deadline") => void;
  onRunGateAction: (payload: { action: GateAction; send_email?: boolean }) => void;
}

function fmtINR(v: number | undefined | null): string {
  return new Intl.NumberFormat("en-IN").format(v ?? 0);
}

function tierDisplay(regType: string): string {
  if (regType === "solo") return "Individual (Solo)";
  if (regType === "team_2") return "2-Member Group";
  if (regType === "team_4") return "4-Member Group";
  return regType;
}

export function AdminRegistrationDetailCard({
  reg,
  canGatePayment,
  canReviewSubmissions = false,
  gateBusy,
  onClose,
  onRefresh,
  onOpenDeadlineModal,
  onRunGateAction,
}: Props) {
  const toast = useToast();
  const [subScores, setSubScores] = useState<Record<string, string>>({});
  const [subNotes, setSubNotes] = useState<Record<string, string>>({});
  const [subBusyId, setSubBusyId] = useState<string | null>(null);
  const [subErrs, setSubErrs] = useState<Record<string, string>>({});

  const reviewSubmission = async (subId: string, status: string) => {
    const rawScore = subScores[subId];
    if (rawScore !== undefined && rawScore.trim() !== "") {
      const n = Number(rawScore);
      if (!Number.isInteger(n) || n < 0 || n > 100) {
        const msg = "Score must be a whole number between 0 and 100.";
        setSubErrs((p) => ({ ...p, [subId]: msg }));
        toast.error(msg);
        return;
      }
    }
    setSubErrs((p) => ({ ...p, [subId]: "" }));
    setSubBusyId(subId);
    const score = rawScore !== undefined && rawScore.trim() !== "" ? Number(rawScore) : null;
    try {
      await apiFetch(`/admin/submissions/${subId}/review`, {
        method: "PATCH",
        isAdmin: true,
        body: JSON.stringify({
          review_status: status,
          score,
          reviewer_notes: subNotes[subId] ?? "",
        }),
      });
      toast.success(`Submission marked ${status}. Participant email queued.`);
      onRefresh?.();
    } catch (err) {
      const msg = (err as Error)?.message || "Failed to update submission review.";
      setSubErrs((p) => ({ ...p, [subId]: msg }));
      toast.error(msg);
    } finally {
      setSubBusyId(null);
    }
  };
  const team = reg.team;
  const participants = reg.participants || [];
  const payments = reg.payments || [];

  return (
    <div className="glass-panel rounded-2xl border border-[#00D4FF]/35 p-6 space-y-6">
      {/* Header & Status */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#00D4FF]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#00D4FF]">
              {reg.registration_code}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {tierDisplay(reg.registration_type)} ({reg.team_size} member{reg.team_size === 1 ? "" : "s"})
            </span>
            <span className="rounded-full border border-[#4263FF]/40 bg-[#4263FF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#8EA7FF]">
              {reg.challenge_sector} — {reg.challenge_title}
            </span>
          </div>

          <h3 className="text-lg font-extrabold text-white">
            {reg.team_name || (reg.registration_type === "solo" ? participants[0]?.full_name || "Solo Entry" : "Unnamed Group")}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#AAB4C8]">
            <span>
              Status: <strong className="text-white">{reg.registration_status}</strong>
            </span>
            <span>
              • Payment: <strong className="text-white">{reg.payment_status}</strong>
            </span>
            <span>
              • Intent Score: <strong className="text-[#00D4FF]">{reg.intent_score ?? 0}/100</strong>
            </span>
            <span>
              • Readiness: <strong className="text-white">{reg.payment_readiness || "SELF_OR_TEAM"}</strong>
            </span>
            {reg.payment_due_at && reg.registration_status !== "CONFIRMED" && reg.payment_status !== "SUCCESS" && (
              <span>
                • Payment Due:{" "}
                <strong className="text-amber-300">
                  {new Date(reg.payment_due_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8B97B2]">
            <span>Submitted: {new Date(reg.created_at).toLocaleString("en-IN")}</span>
            {reg.confirmed_at && <span>Confirmed: {new Date(reg.confirmed_at).toLocaleString("en-IN")}</span>}
            {reg.consent_accepted_at && (
              <span>Consents Accepted: {new Date(reg.consent_accepted_at).toLocaleString("en-IN")}</span>
            )}
          </div>

          {reg.willingness_note && (
            <p className="mt-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
              Participant Willingness Note: {reg.willingness_note}
            </p>
          )}
          {reg.admin_decision_note && (
            <p className="mt-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
              Organizer Note: {reg.admin_decision_note}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#AAB4C8] hover:text-white"
        >
          <X className="h-3.5 w-3.5" /> Close
        </button>
      </div>

      {/* Step-Driven Admin Review & Payment Flow */}
      <div className="rounded-xl border border-white/10 bg-[#080D1B]/80 p-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-3 text-xs">
          {[
            {
              label: "1. Review Application",
              done: reg.payment_unlocked || ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "CONFIRMED"].includes(reg.registration_status),
              active: !reg.payment_unlocked && (reg.registration_status === "UNDER_REVIEW" || reg.registration_status === "WAITLISTED"),
            },
            {
              label: "2. Waiting for Payment",
              done: reg.registration_status === "CONFIRMED" || reg.payment_status === "SUCCESS",
              active: (reg.payment_unlocked || ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(reg.registration_status)) && reg.registration_status !== "CONFIRMED" && reg.registration_status !== "REJECTED" && reg.registration_status !== "PAYMENT_EXPIRED",
            },
            {
              label: "3. Confirmed & R1 Ready",
              done: reg.registration_status === "CONFIRMED" || reg.payment_status === "SUCCESS",
              active: false,
            },
          ].map((stepItem) => (
            <div
              key={stepItem.label}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                stepItem.done
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                  : stepItem.active
                    ? "border-[#00D4FF]/50 bg-[#00D4FF]/10 text-white"
                    : "border-white/10 bg-white/[0.02] text-[#AAB4C8]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  stepItem.done ? "bg-emerald-400" : stepItem.active ? "bg-[#00D4FF]" : "bg-white/20"
                }`}
              />
              <span className="font-semibold">{stepItem.label}</span>
            </div>
          ))}
        </div>

        {reg.registration_status === "CONFIRMED" || reg.payment_status === "SUCCESS" ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              {(reg.submissions || []).length > 0
                ? `Payment confirmed & Round ${(reg.submissions || []).map((s) => s.round_number).join(", ")} submitted — inspect below or score in `
                : "Payment confirmed — Round 1 submission is unlocked for this applicant. Evaluate once submitted in "}
              <strong className="text-white">Submissions &amp; Judging</strong>.
            </span>
          </div>
        ) : reg.registration_status === "REJECTED" ? (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            Application rejected. No payment access is enabled.
          </div>
        ) : canGatePayment && (reg.payment_unlocked || ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(reg.registration_status)) ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-2.5 text-xs text-[#E2E8F0]">
              <Clock className="h-4 w-4 shrink-0 text-[#00D4FF]" />
              <span>
                <strong className="text-white">Step 2: Payment Unlocked</strong> — Waiting for participant payment
                {reg.payment_due_at ? ` (Due: ${new Date(reg.payment_due_at).toLocaleString()})` : ""}.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                disabled={gateBusy}
                onClick={() => onOpenDeadlineModal("extend_deadline")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 font-bold text-white disabled:opacity-50"
              >
                <Unlock className="h-3.5 w-3.5" />
                Extend Payment Deadline
              </button>
              <button
                type="button"
                disabled={gateBusy}
                onClick={() => onRunGateAction({ action: "revoke_payment" })}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-2 font-semibold text-amber-200 hover:bg-white/5 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" /> Revoke Payment Access
              </button>
              <button
                type="button"
                disabled={gateBusy}
                onClick={() => onRunGateAction({ action: "reject" })}
                className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 font-semibold text-rose-300 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        ) : canGatePayment ? (
          <div className="space-y-2.5">
            <p className="text-xs text-[#AAB4C8]">
              <strong className="text-white">Step 1: Review Application</strong> — Approve to unlock payment for the applicant, move to waitlist, or reject.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                disabled={gateBusy}
                onClick={() => onOpenDeadlineModal("enable_payment")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 font-bold text-white disabled:opacity-50"
              >
                <Unlock className="h-3.5 w-3.5" />
                Enable Payment Access
              </button>
              {reg.registration_status !== "WAITLISTED" && (
                <button
                  type="button"
                  disabled={gateBusy}
                  onClick={() => onRunGateAction({ action: "waitlist" })}
                  className="rounded-lg border border-white/20 px-3 py-2 font-semibold text-[#AAB4C8] hover:text-white disabled:opacity-50"
                >
                  Move to Waitlist
                </button>
              )}
              <button
                type="button"
                disabled={gateBusy}
                onClick={() => onRunGateAction({ action: "reject" })}
                className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 font-semibold text-rose-300 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Team Skills, Links & Initial Solution Approach */}
      {team && (
        <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 font-bold text-white">
              <Code2 className="h-4 w-4 text-[#00D4FF]" />
              Group Technical Profile &amp; Initial Solution Approach
            </h4>
            <div className="flex flex-wrap items-center gap-3">
              {team.github_url && (
                <a
                  href={team.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#00D4FF] hover:underline"
                >
                  Team GitHub <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {team.linkedin_url && (
                <a
                  href={team.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#00D4FF] hover:underline"
                >
                  Team LinkedIn <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Primary Languages</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(team.primary_languages || []).length > 0 ? (
                  team.primary_languages.map((item) => (
                    <span key={item} className="rounded-md bg-[#4263FF]/20 px-2 py-0.5 text-[11px] text-[#9EB2FF]">
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[#6B7694]">—</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Technical Skills</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(team.technical_skills || []).length > 0 ? (
                  team.technical_skills.map((item) => (
                    <span key={item} className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[#6B7694]">—</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Technology Stack</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(team.tech_stack || []).length > 0 ? (
                  team.tech_stack.map((item) => (
                    <span key={item} className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-slate-200">
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-[#6B7694]">—</span>
                )}
              </div>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">
              Initial Solution Approach / Technical Interests
            </p>
            <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-200">
              {team.technical_interests || "Not provided."}
            </p>
          </div>
        </div>
      )}

      {/* All Candidate Members */}
      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
          <Users className="h-4 w-4" />
          All Candidates in This {reg.registration_type === "solo" ? "Entry" : "Group"} ({participants.length})
        </h4>
        <div className="grid gap-4 md:grid-cols-2 text-xs">
          {participants.map((p, i) => {
            const catLabel = CATEGORY_LABELS[p.participant_category] || p.participant_category;
            return (
              <div key={p.id || i} className="rounded-xl border border-white/10 bg-[#080D1B] p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">
                      {p.full_name}{" "}
                      {p.is_team_leader ? (
                        <span className="ml-1 rounded bg-[#00D4FF]/20 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF]">
                          {reg.registration_type === "solo" ? "INDIVIDUAL" : "TEAM LEADER"}
                        </span>
                      ) : (
                        <span className="ml-1 rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#AAB4C8]">
                          MEMBER #{i + 1}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[#AAB4C8]">{catLabel}</p>
                  </div>
                </div>

                <div className="grid gap-1.5 text-[#D8E2F8] break-words">
                  <p className="flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" /> {p.email}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" /> {p.phone || "—"}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                    {[p.city, p.state, p.country].filter(Boolean).join(", ")}
                  </p>
                </div>

                {(p.participant_category === "college_student" || p.participant_category === "recent_graduate") && (
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5 space-y-1 text-[#AAB4C8]">
                    <p className="flex items-center gap-1.5 font-semibold text-white">
                      <GraduationCap className="h-3.5 w-3.5 text-[#8EA7FF]" />
                      {p.college_name || "College not specified"}
                    </p>
                    <p>
                      {[p.degree, p.branch, p.current_year_of_study].filter(Boolean).join(" • ")}
                      {p.graduation_year ? ` • Grad: ${p.graduation_year}` : ""}
                    </p>
                    {(p.college_city || p.college_state) && (
                      <p>College Location: {[p.college_city, p.college_state].filter(Boolean).join(", ")}</p>
                    )}
                    {p.current_occupation && <p>Current Occupation: {p.current_occupation}</p>}
                  </div>
                )}

                {p.participant_category === "working_professional" && (
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5 space-y-1 text-[#AAB4C8]">
                    <p className="flex items-center gap-1.5 font-semibold text-white">
                      <Briefcase className="h-3.5 w-3.5 text-[#8EA7FF]" />
                      {p.organisation || "—"} {p.designation ? `— ${p.designation}` : ""}
                    </p>
                    <p>
                      Domain: {p.industry_domain || "—"} • Experience:{" "}
                      {p.experience_years != null ? `${p.experience_years} yr(s)` : "—"}
                    </p>
                  </div>
                )}

                {(p.participant_category === "freelancer" || p.participant_category === "other") && (
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5 space-y-1 text-[#AAB4C8]">
                    {p.current_occupation && (
                      <p className="font-semibold text-white">Occupation: {p.current_occupation}</p>
                    )}
                    {p.technical_background && <p>Background: {p.technical_background}</p>}
                    {(p.primary_skills || []).length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {p.primary_skills!.map((sk) => (
                          <span key={sk} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(p.portfolio_url || p.github_url || p.linkedin_url) && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {p.portfolio_url && (
                      <a
                        href={p.portfolio_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00D4FF] hover:underline"
                      >
                        Portfolio <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {p.github_url && (
                      <a
                        href={p.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00D4FF] hover:underline"
                      >
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {p.linkedin_url && (
                      <a
                        href={p.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00D4FF] hover:underline"
                      >
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fee, GST Breakdown & Payment History */}
      <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-4 space-y-3 text-xs">
        <h4 className="flex items-center gap-2 font-bold text-white">
          <CreditCard className="h-4 w-4 text-[#00D4FF]" />
          Fee Breakdown (GST {reg.gst_rate_percent ?? 18}%) &amp; Payment History
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <p className="text-[#8B97B2]">Stage 1 (Initial Registration)</p>
            <p className="mt-1 font-bold text-white">
              ₹{fmtINR(reg.initial_fee_inr ?? reg.total_amount)}
            </p>
            <p className="text-[11px] text-[#AAB4C8]">
              Base ₹{fmtINR(reg.initial_base_fee_inr)} + GST ₹{fmtINR(reg.initial_gst_inr)} • Paid ₹{fmtINR(reg.initial_paid_amount)}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <p className="text-[#8B97B2]">Stage 2 (Shortlist Fee)</p>
            <p className="mt-1 font-bold text-white">₹{fmtINR(reg.selection_fee_inr)}</p>
            <p className="text-[11px] text-[#AAB4C8]">
              Base ₹{fmtINR(reg.selection_base_fee_inr)} + GST ₹{fmtINR(reg.selection_gst_inr)} • Paid ₹{fmtINR(reg.selection_paid_amount)}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <p className="text-[#8B97B2]">Grand Total</p>
            <p className="mt-1 font-bold text-emerald-300">₹{fmtINR(reg.total_amount)}</p>
            <p className="text-[11px] text-[#AAB4C8]">
              Selection Stage: {reg.selection_status || "PENDING_REVIEW"}
            </p>
          </div>
        </div>

        {payments.length > 0 && (
          <div className="overflow-x-auto pt-1">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-white/10 text-[#8B97B2]">
                <tr>
                  <th className="py-1.5 pr-3">Order ID</th>
                  <th className="py-1.5 pr-3">Stage</th>
                  <th className="py-1.5 pr-3">Amount</th>
                  <th className="py-1.5 pr-3">Provider / Tx Ref</th>
                  <th className="py-1.5 pr-3">Status</th>
                  <th className="py-1.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-[#D8E2F8]">
                {payments.map((py) => (
                  <tr key={py.id}>
                    <td className="py-1.5 pr-3 font-mono text-white">{py.order_id}</td>
                    <td className="py-1.5 pr-3">{py.payment_stage || "INITIAL"}</td>
                    <td className="py-1.5 pr-3">₹{fmtINR(py.amount)}</td>
                    <td className="py-1.5 pr-3">{py.provider} / {py.transaction_id || "—"}</td>
                    <td className="py-1.5 pr-3 font-semibold">{py.payment_status}</td>
                    <td className="py-1.5 text-[#8B97B2]">{new Date(py.created_at).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Round 1 & Round 2 Submissions */}
      <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-4 space-y-3 text-xs">
        <h4 className="flex items-center gap-2 font-bold text-white">
          <Code2 className="h-4 w-4 text-[#00D4FF]" />
          Round 1 &amp; Round 2 Submissions ({(reg.submissions || []).length})
        </h4>
        {(reg.submissions || []).length === 0 ? (
          <p className="text-[#8B97B2]">No round submissions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {(reg.submissions || []).map((sub) => (
              <div key={sub.id} className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#00D4FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF]">
                      ROUND {sub.round_number}
                    </span>
                    <span className="font-bold text-white">{sub.title}</span>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#00D4FF]">
                    {sub.review_status}
                    {sub.score != null ? ` • ${sub.score}/100` : ""}
                  </span>
                </div>
                <p className="text-[11px] text-[#8B97B2]">
                  Submitted {new Date(sub.submitted_at).toLocaleString("en-IN")}
                  {sub.updated_at && sub.updated_at !== sub.submitted_at
                    ? ` • Updated ${new Date(sub.updated_at).toLocaleString("en-IN")}`
                    : ""}
                </p>
                <p className="whitespace-pre-line text-[#D8E2F8] leading-relaxed">{sub.summary}</p>
                {sub.setup_notes && (
                  <div className="rounded bg-[#080D1B] p-2.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">Setup &amp; Run Notes</p>
                    <p className="whitespace-pre-line text-[#D8E2F8]">{sub.setup_notes}</p>
                  </div>
                )}
                {sub.test_results && (
                  <div className="rounded bg-[#080D1B] p-2.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Test Results &amp; Evidence</p>
                    <p className="whitespace-pre-line text-[#D8E2F8]">{sub.test_results}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-3 pt-0.5">
                  {sub.pitch_url && (
                    <a href={sub.pitch_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#00D4FF] underline">
                      Pitch Document <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {sub.repo_url && (
                    <a href={sub.repo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#00D4FF] underline">
                      GitHub Repo <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {sub.demo_video_url && (
                    <a href={sub.demo_video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#00D4FF] underline">
                      Demo Video <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {sub.live_url && (
                    <a href={sub.live_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#00D4FF] underline">
                      Live URL <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {sub.reviewer_notes && (
                  <p className="text-[11px] text-amber-200">Judge Feedback: {sub.reviewer_notes}</p>
                )}
                {canReviewSubmissions && (
                  <div className="space-y-2 border-t border-white/10 pt-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="Score (0-100)"
                        value={subScores[sub.id] ?? (sub.score ?? "")}
                        onChange={(e) => {
                          setSubScores((p) => ({ ...p, [sub.id]: e.target.value }));
                          if (subErrs[sub.id]) setSubErrs((p) => ({ ...p, [sub.id]: "" }));
                        }}
                        className={`w-28 rounded-lg border px-2.5 py-1.5 text-white ${subErrs[sub.id] ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                      />
                      <input
                        type="text"
                        maxLength={2000}
                        placeholder="Reviewer feedback notes (optional, max 2000 chars)"
                        value={subNotes[sub.id] ?? sub.reviewer_notes ?? ""}
                        onChange={(e) => setSubNotes((p) => ({ ...p, [sub.id]: e.target.value }))}
                        className="w-full min-w-0 sm:flex-1 sm:min-w-[180px] rounded-lg border border-white/15 bg-[#080D1B] px-2.5 py-1.5 text-white"
                      />
                      {["UNDER_REVIEW", "SHORTLISTED", "WAITLISTED", "NOT_SELECTED", "FINALIST", "WINNER"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={subBusyId === sub.id}
                          onClick={() => void reviewSubmission(sub.id, st)}
                          className={`rounded-lg px-2.5 py-1.5 font-semibold disabled:opacity-50 ${
                            sub.review_status === st
                              ? "bg-[#00D4FF] text-[#080D1B]"
                              : "border border-white/15 text-[#AAB4C8] hover:text-white"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    {subErrs[sub.id] && <p className="text-[11px] text-rose-400">{subErrs[sub.id]}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
