"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { launchCashfreeCheckout } from "@/lib/cashfree";
import { Challenge, PaymentRecord, Registration, Submission } from "@/types";
import { AlertCircle, Award, CheckCircle2, ClipboardCheck, Clock, CreditCard, ExternalLink, Loader2, Lock, Pencil, Send, Trophy, X } from "lucide-react";

const IS_DEV_MODE = process.env.NEXT_PUBLIC_APP_ENV !== "production";
const HTTP_URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function DashboardSubmissionsPanel({
  reg,
  challenge,
  onRefresh,
  syncTick = 0,
}: {
  reg: Registration;
  challenge?: Challenge;
  onRefresh: () => void;
  syncTick?: number;
}) {
  const toast = useToast();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [r1, setR1] = useState({ title: "", summary: "", pitch_url: "" });
  const [r2, setR2] = useState({
    title: "",
    summary: "",
    repo_url: "",
    demo_video_url: "",
    live_url: "",
    setup_notes: "",
    test_results: "",
  });
  const [subErrs, setSubErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [editingR1, setEditingR1] = useState(false);
  const [editingR2, setEditingR2] = useState(false);
  const [selCheckoutOpen, setSelCheckoutOpen] = useState(false);
  const [selCheckoutOrder, setSelCheckoutOrder] = useState<PaymentRecord | null>(null);
  const [selCheckoutErr, setSelCheckoutErr] = useState<string | null>(null);

  const loadSubs = () => {
    apiFetch<{ submissions: Submission[] }>(`/registrations/${reg.id}/submissions`)
      .then((res) => {
        const list = res.submissions || [];
        setSubmissions(list);
        const s1 = list.find((s) => s.round_number === 1);
        if (s1) setR1({ title: s1.title, summary: s1.summary, pitch_url: s1.pitch_url || "" });
        const s2 = list.find((s) => s.round_number === 2);
        if (s2) {
          setR2({
            title: s2.title,
            summary: s2.summary,
            repo_url: s2.repo_url || "",
            demo_video_url: s2.demo_video_url || "",
            live_url: s2.live_url || "",
            setup_notes: s2.setup_notes || "",
            test_results: s2.test_results || "",
          });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSubs();
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") loadSubs();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [reg.id, reg.selection_status, reg.selection_paid_amount, syncTick]);

  const selFee = reg.selection_fee_inr ?? 0;
  const selPaid = reg.selection_paid_amount ?? 0;
  const selDue = reg.selection_status === "SHORTLISTED" && selFee > 0 && selPaid < selFee;
  const r1Unlocked = reg.registration_status === "CONFIRMED";
  const r2Unlocked =
    (reg.selection_status === "SHORTLISTED" ||
      reg.selection_status === "FINALIST" ||
      reg.selection_status === "WINNER") &&
    !selDue;

  const validateRound = (roundNumber: 1 | 2): boolean => {
    const errs: Record<string, string> = {};
    if (roundNumber === 1) {
      if (r1.title.trim().length < 3 || r1.title.trim().length > 200) errs.r1_title = "Solution title must be 3–200 characters.";
      if (!HTTP_URL_RE.test(r1.pitch_url.trim()) || r1.pitch_url.trim().length > 500) {
        errs.r1_pitch_url = "Enter a valid https:// or http:// document URL (e.g. Google Drive, Docs, Canva, or Notion link).";
      }
      if (r1.summary.trim().length < 20 || r1.summary.trim().length > 5000) errs.r1_summary = "Summary must be 20–5,000 characters.";
    } else {
      if (r2.title.trim().length < 3 || r2.title.trim().length > 200) errs.r2_title = "Prototype title must be 3–200 characters.";
      if (!HTTP_URL_RE.test(r2.repo_url.trim()) || r2.repo_url.trim().length > 500) errs.r2_repo_url = "Enter a valid https:// or http:// repository URL (max 500 chars).";
      if (!HTTP_URL_RE.test(r2.demo_video_url.trim()) || r2.demo_video_url.trim().length > 500) errs.r2_demo_video_url = "Enter a valid https:// or http:// demo video URL (max 500 chars).";
      if (r2.live_url.trim() && (!HTTP_URL_RE.test(r2.live_url.trim()) || r2.live_url.trim().length > 500)) errs.r2_live_url = "Enter a valid https:// or http:// live URL (max 500 chars).";
      if (r2.summary.trim().length < 20 || r2.summary.trim().length > 5000) errs.r2_summary = "Summary must be 20–5,000 characters.";
      if (r2.setup_notes.trim().length > 5000) errs.r2_setup_notes = "Setup notes must be 5,000 characters or fewer.";
      if (r2.test_results.trim().length > 5000) errs.r2_test_results = "Test results must be 5,000 characters or fewer.";
    }
    setSubErrs(errs);
    return Object.keys(errs).length === 0;
  };

  const submitRound = async (roundNumber: 1 | 2, e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRound(roundNumber)) return;
    setBusy(true);
    try {
      await apiFetch(`/registrations/${reg.id}/submissions`, {
        method: "PUT",
        body: JSON.stringify(
          roundNumber === 1
            ? { round_number: 1, ...r1 }
            : { round_number: 2, ...r2 }
        ),
      });
      toast.success(`Round ${roundNumber} solution saved.`);
      if (roundNumber === 1) setEditingR1(false);
      else setEditingR2(false);
      loadSubs();
    } catch (err) {
      toast.error((err as Error).message || "Submission failed.");
    } finally {
      setBusy(false);
    }
  };

  const handlePaySelectionFee = async () => {
    setSelCheckoutOpen(true);
    setSelCheckoutErr(null);
    setBusy(true);
    try {
      const orderRes = await apiFetch<{ payment: PaymentRecord }>("/payments/create-order", {
        method: "POST",
        headers: { "Idempotency-Key": `sel_${reg.id}_${Date.now()}` },
        body: JSON.stringify({ registration_id: reg.id }),
      });
      setSelCheckoutOrder(orderRes.payment);
    } catch (err) {
      setSelCheckoutErr((err as Error).message || "Unable to initiate selection payment.");
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchSelectionCashfree = async () => {
    if (!selCheckoutOrder?.provider_session_id) return;
    setBusy(true);
    setSelCheckoutErr(null);
    try {
      const cfRes = await launchCashfreeCheckout(
        selCheckoutOrder.provider_session_id,
        selCheckoutOrder.provider_env
      );
      if (!cfRes.completed && cfRes.error) {
        setSelCheckoutErr(cfRes.error);
      }
      const ver = await apiFetch<{ payment: PaymentRecord }>("/payments/verify", {
        method: "POST",
        headers: { "Idempotency-Key": `sel_cf_ver_${selCheckoutOrder.order_id}_${Date.now()}` },
        body: JSON.stringify({ order_id: selCheckoutOrder.order_id }),
      });
      setSelCheckoutOrder(ver.payment);
      if (ver.payment.payment_status === "SUCCESS") {
        toast.success("Selection fee paid! Round 2 submission is now unlocked.");
        setSelCheckoutOpen(false);
        onRefresh();
      } else {
        setSelCheckoutErr(`Payment status: ${ver.payment.payment_status}. Please complete payment to unlock Round 2.`);
      }
    } catch (err) {
      setSelCheckoutErr((err as Error).message || "Unable to verify Cashfree payment.");
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateSelectionOutcome = async (outcome: "success" | "failed" | "cancelled") => {
    if (!selCheckoutOrder) return;
    setBusy(true);
    setSelCheckoutErr(null);
    try {
      const ver = await apiFetch<{ payment: PaymentRecord }>("/payments/verify", {
        method: "POST",
        headers: { "Idempotency-Key": `sel_ver_${selCheckoutOrder.order_id}_${outcome}_${Date.now()}` },
        body: JSON.stringify({ order_id: selCheckoutOrder.order_id, simulate_outcome: outcome }),
      });
      setSelCheckoutOrder(ver.payment);
      if (ver.payment.payment_status === "SUCCESS") {
        toast.success("Selection fee paid! Round 2 submission is now unlocked.");
        setSelCheckoutOpen(false);
        onRefresh();
      } else {
        setSelCheckoutErr(`Payment status: ${ver.payment.payment_status}. Retry when ready.`);
      }
    } catch (err) {
      setSelCheckoutErr((err as Error).message || "Unable to verify selection payment.");
    } finally {
      setBusy(false);
    }
  };

  const s1 = submissions.find((s) => s.round_number === 1);
  const s2 = submissions.find((s) => s.round_number === 2);
  const selStatus = (reg.selection_status || "NONE").toUpperCase();
  const r1Status = (s1?.review_status || "").toUpperCase();
  const r2Status = (s2?.review_status || "").toUpperCase();

  const isWinner = selStatus === "WINNER" || r2Status === "WINNER" || r1Status === "WINNER";
  const isFinalist = !isWinner && (selStatus === "FINALIST" || r2Status === "FINALIST" || r1Status === "FINALIST");
  const isRejectedStage = selStatus === "NOT_SELECTED" || r2Status === "NOT_SELECTED" || r1Status === "NOT_SELECTED";
  const isWaitlistedStage =
    !isWinner &&
    !isFinalist &&
    !isRejectedStage &&
    (selStatus === "WAITLISTED" || r2Status === "WAITLISTED" || r1Status === "WAITLISTED");

  const isSolo = reg.registration_type === "solo";
  const evaluatedRoundLabel =
    Boolean(s2) || r2Status !== "" ? "Round 2 — Prototype & Demo" : "Round 1 — Problem Pitch";
  const stageEvaluated = isWinner || isFinalist || isRejectedStage || isWaitlistedStage;
  const r1Reviewed = Boolean(s1 && (r1Status !== "SUBMITTED" || s1.reviewed_at || s1.score != null));
  const r2Reviewed = Boolean(s2 && (r2Status !== "SUBMITTED" || s2.reviewed_at || s2.score != null));
  const canEditR1 = r1Unlocked && !stageEvaluated && !r1Reviewed && selStatus === "NONE" && !s2;
  const showR2Content = r2Unlocked || Boolean(s2);
  const canEditR2 = r2Unlocked && !stageEvaluated && !r2Reviewed;

  return (
    <div className="space-y-6">
      {isWinner && (
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-transparent p-5 text-xs">
          <div className="flex items-start gap-3">
            <Trophy className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-amber-200">Congratulations — Challenge Winner!</p>
              <p className="text-[#DCE3F2] leading-relaxed">
                {isSolo
                  ? "Your individual entry has been selected as an official Winner of the All-India Innovation Code Challenge. Our organizing team has emailed you with prize disbursement & recognition details."
                  : "Your team has been selected as an official Winner of the All-India Innovation Code Challenge. Our organizing team has emailed your squad with prize disbursement & recognition details."}
              </p>
            </div>
          </div>
        </div>
      )}

      {isFinalist && (
        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-5 text-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-emerald-200">Qualified for Round 3 — Grand Finale!</p>
              <p className="text-[#DCE3F2] leading-relaxed">
                Your prototype cleared Round 2 evaluation and advanced to the live Grand Finale jury presentation. Your submitted Round 1 & Round 2 records remain locked below for reference.
              </p>
            </div>
          </div>
        </div>
      )}

      {isWaitlistedStage && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 text-xs">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-amber-200">{evaluatedRoundLabel} — Waitlisted</p>
              <p className="text-[#DCE3F2] leading-relaxed">
                Your submission is currently on the waitlist after {evaluatedRoundLabel}.{" "}
                {isSolo
                  ? "We will notify you via email immediately if a slot opens up."
                  : "We will notify your entire team via email immediately if a slot opens up."}
              </p>
            </div>
          </div>
        </div>
      )}

      {isRejectedStage && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-5 text-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-300 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-rose-200">{evaluatedRoundLabel} — Not Selected for Next Round</p>
              <p className="text-[#DCE3F2] leading-relaxed">
                Thank you for competing in the All-India Innovation Code Challenge. After {evaluatedRoundLabel},{" "}
                {isSolo ? "your entry did not advance further." : "your team did not advance further."} Any previously submitted details and reviewer feedback remain visible below.
              </p>
            </div>
          </div>
        </div>
      )}
      {selDue && (
        <div className="rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-white">
              Congratulations! Your Round 1 solution is Shortlisted.
            </p>
            <p className="mt-1 text-xs text-[#AAB4C8]">
              Complete the remaining selection fee (₹{new Intl.NumberFormat("en-IN").format(selFee - selPaid)}) to unlock Round 2 Prototype Submission.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handlePaySelectionFee}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            {busy ? "Processing Payment..." : `Pay Remaining Fee (₹${selFee - selPaid})`}
          </button>
        </div>
      )}

      {/* ROUND 1 SUBMISSION */}
      <form onSubmit={(e) => submitRound(1, e)} className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Round 1 — Problem Pitch Submission</h3>
            <p className="text-[#AAB4C8]">
              Share a public/accessible Document URL for your 1-page pitch proposal and describe your solution architecture.
            </p>
          </div>
          {s1 && (
            <span className="rounded-full bg-white/10 px-3 py-1 font-semibold text-[#00D4FF]">
              Status: {s1.review_status}{s1.score != null ? ` • Score: ${s1.score}/100` : ""}
            </span>
          )}
        </div>
        {!r1Unlocked ? (
          <div className="flex items-center gap-2 text-amber-300">
            <Lock className="h-4 w-4" /> Complete initial registration confirmation to unlock Round 1.
          </div>
        ) : (
          <>
            {s1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-[#DCE3F2]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    <strong className="text-emerald-200">You have submitted Round 1</strong>
                    {s1.submitted_at ? ` on ${new Date(s1.submitted_at).toLocaleString("en-IN")}` : ""}.
                    {!canEditR1 ? " Editing is locked because judge review has started or completed." : ""}
                  </span>
                </div>
              </div>
            )}
            {s1?.reviewer_notes && (
              <div className="rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/5 px-4 py-3 text-[#DCE3F2]">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#00D4FF]">
                  <Award className="h-3.5 w-3.5" /> Judge Feedback — Round 1
                </div>
                <p className="leading-relaxed">{s1.reviewer_notes}</p>
              </div>
            )}
            {s1 && (!editingR1 || !canEditR1) ? (
              <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Solution Title</p>
                    <p className="mt-1 text-sm font-bold text-white break-words">{s1.title}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Document URL</p>
                    {s1.pitch_url ? (
                      <a
                        href={s1.pitch_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-[#00D4FF] hover:underline break-all"
                      >
                        {s1.pitch_url} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-[#AAB4C8]">—</p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Solution Summary &amp; Architecture Approach</p>
                  <p className="mt-1.5 max-h-56 overflow-y-auto whitespace-pre-line break-words rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[#DCE3F2] leading-relaxed">
                    {s1.summary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {canEditR1 ? (
                    <button
                      type="button"
                      onClick={() => setEditingR1(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit Submission
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#AAB4C8]">
                      <Lock className="h-3.5 w-3.5 text-[#00D4FF]" /> Round 1 pitch is locked after review begins.
                    </div>
                  )}
                </div>
              </div>
            ) : (
            <>
            {((challenge?.submission_guide?.round1_checklist?.length ?? 0) > 0 ||
              (challenge?.judging_rubric?.length ?? 0) > 0) && (
              <div className="rounded-xl border border-white/10 bg-[#080D1B]/80 p-4 space-y-2.5 text-[11px] text-[#AAB4C8]">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#00D4FF]">
                  <ClipboardCheck className="h-3.5 w-3.5" /> What Judges Check in Round 1
                </p>
                {(challenge?.submission_guide?.round1_checklist?.length ?? 0) > 0 && (
                  <ul className="space-y-1 pl-1">
                    {challenge!.submission_guide!.round1_checklist!.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00D4FF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {(challenge?.judging_rubric?.length ?? 0) > 0 && (
                  <p className="pt-1 text-[#8B97B2]">
                    Scoring Weights:{" "}
                    {challenge!.judging_rubric!.map((r) => `${r.criterion} (${r.weight_percent}%)`).join(" • ")}
                  </p>
                )}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#AAB4C8]">
                  Solution Title *
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  readOnly={!canEditR1}
                  placeholder="e.g. MedTrack Offline Triage Assistant"
                  value={r1.title}
                  onChange={(e) => {
                    setR1({ ...r1, title: e.target.value });
                    if (subErrs.r1_title) setSubErrs({ ...subErrs, r1_title: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR1 ? "opacity-80 cursor-default " : ""}${subErrs.r1_title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r1_title && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r1_title}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#AAB4C8]">
                  Document URL (1-Page Proposal / Pitch Link) *
                </label>
                <input
                  required
                  type="url"
                  maxLength={500}
                  readOnly={!canEditR1}
                  placeholder="https://drive.google.com/... or https://docs.google.com/..."
                  value={r1.pitch_url}
                  onChange={(e) => {
                    setR1({ ...r1, pitch_url: e.target.value });
                    if (subErrs.r1_pitch_url) setSubErrs({ ...subErrs, r1_pitch_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR1 ? "opacity-80 cursor-default " : ""}${subErrs.r1_pitch_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r1_pitch_url ? (
                  <p className="mt-1 text-[11px] text-rose-400">{subErrs.r1_pitch_url}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#7D8AA4]">
                    Paste your Google Drive PDF, Google Docs/Slides, Notion, Canva, or OneDrive document link (set access to &ldquo;Anyone with link can view&rdquo;).
                  </p>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-[#AAB4C8]">
                Solution Summary &amp; Architecture Approach *
              </label>
              <textarea
                required
                minLength={20}
                rows={3}
                maxLength={5000}
                readOnly={!canEditR1}
                placeholder="Solution Summary & Architecture Approach (min 20 chars) *"
                value={r1.summary}
                onChange={(e) => {
                  setR1({ ...r1, summary: e.target.value });
                  if (subErrs.r1_summary) setSubErrs({ ...subErrs, r1_summary: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR1 ? "opacity-80 cursor-default " : ""}${subErrs.r1_summary ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-rose-400">{subErrs.r1_summary || ""}</span>
                <span className="text-[#7D8AA4]">{r1.summary.trim().length}/5000 chars (min 20)</span>
              </div>
            </div>
            {canEditR1 ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B] disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  {busy ? "Submitting..." : s1 ? "Save Round 1 Changes" : "Submit Round 1 Pitch"}
                </button>
                {s1 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditingR1(false)}
                    className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8] hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#AAB4C8]">
                <Lock className="h-3.5 w-3.5 text-[#00D4FF]" /> Round 1 pitch is locked after evaluation.
              </div>
            )}
            </>
            )}
          </>
        )}
      </form>

      {/* ROUND 2 SUBMISSION */}
      <form onSubmit={(e) => submitRound(2, e)} noValidate className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Round 2 — Working Prototype & Demo</h3>
            <p className="text-[#AAB4C8]">Unlocks once shortlisted and remaining selection fee (if any) is paid.</p>
          </div>
          {s2 && (
            <span className="rounded-full bg-white/10 px-3 py-1 font-semibold text-[#00D4FF]">
              Status: {s2.review_status}{s2.score != null ? ` • Score: ${s2.score}/100` : ""}
            </span>
          )}
        </div>
        {!showR2Content ? (
          <div className="flex items-center gap-2 text-[#AAB4C8]">
            <Lock className="h-4 w-4 text-amber-300" />
            {selDue
              ? "Pay the remaining selection fee above to unlock Round 2."
              : isRejectedStage || isWaitlistedStage
                ? "Round 2 is unavailable based on Round 1 evaluation results."
                : "Round 2 unlocks after your Round 1 pitch is shortlisted."}
          </div>
        ) : (
          <>
            {s2 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-[#DCE3F2]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    <strong className="text-emerald-200">You have submitted Round 2</strong>
                    {s2.submitted_at ? ` on ${new Date(s2.submitted_at).toLocaleString("en-IN")}` : ""}.
                    {!canEditR2 ? " Editing is locked because judge review has started or completed." : ""}
                  </span>
                </div>
              </div>
            )}
            {s2?.reviewer_notes && (
              <div className="rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/5 px-4 py-3 text-[#DCE3F2]">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#00D4FF]">
                  <Award className="h-3.5 w-3.5" /> Judge Feedback — Round 2
                </div>
                <p className="leading-relaxed">{s2.reviewer_notes}</p>
              </div>
            )}
            {s2 && (!editingR2 || !canEditR2) ? (
              <div className="rounded-xl border border-white/10 bg-[#080D1B]/90 p-5 space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Prototype Title</p>
                  <p className="mt-1 text-sm font-bold text-white break-words">{s2.title}</p>
                </div>
                <div className="flex flex-wrap gap-4">
                  {s2.repo_url && (
                    <a href={s2.repo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#00D4FF] hover:underline">
                      GitHub Repository <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {s2.demo_video_url && (
                    <a href={s2.demo_video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#00D4FF] hover:underline">
                      3-Min Demo Video <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {s2.live_url && (
                    <a href={s2.live_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#00D4FF] hover:underline">
                      Live Deployed URL <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#8B97B2]">Technical Summary</p>
                  <p className="mt-1.5 max-h-56 overflow-y-auto whitespace-pre-line break-words rounded-lg border border-white/10 bg-white/[0.02] p-3 text-[#DCE3F2] leading-relaxed">
                    {s2.summary}
                  </p>
                </div>
                {(s2.setup_notes || s2.test_results) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {s2.setup_notes && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">Setup &amp; Run Notes</p>
                        <p className="max-h-40 overflow-y-auto whitespace-pre-line break-words text-[#DCE3F2]">{s2.setup_notes}</p>
                      </div>
                    )}
                    {s2.test_results && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Test Results</p>
                        <p className="max-h-40 overflow-y-auto whitespace-pre-line break-words text-[#DCE3F2]">{s2.test_results}</p>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {canEditR2 ? (
                    <button
                      type="button"
                      onClick={() => setEditingR2(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit Submission
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#AAB4C8]">
                      <Lock className="h-3.5 w-3.5 text-[#00D4FF]" /> Round 2 prototype is locked after review begins.
                    </div>
                  )}
                </div>
              </div>
            ) : (
            <>
            {((challenge?.submission_guide?.round2_checklist?.length ?? 0) > 0 ||
              (challenge?.sample_test_inputs?.length ?? 0) > 0 ||
              Boolean(challenge?.submission_guide?.tech_rules)) && (
              <div className="rounded-xl border border-white/10 bg-[#080D1B]/80 p-4 space-y-2.5 text-[11px] text-[#AAB4C8]">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-300">
                  <ClipboardCheck className="h-3.5 w-3.5" /> Round 2 Prototype &amp; Test Evidence Expectations
                </p>
                {challenge?.submission_guide?.tech_rules && (
                  <p className="text-[#DCE3F2]">{challenge.submission_guide.tech_rules}</p>
                )}
                {(challenge?.submission_guide?.round2_checklist?.length ?? 0) > 0 && (
                  <ul className="space-y-1 pl-1">
                    {challenge!.submission_guide!.round2_checklist!.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {(challenge?.sample_test_inputs?.length ?? 0) > 0 && (
                  <div className="pt-1 border-t border-white/10 space-y-1">
                    <p className="font-semibold text-white">Reference Test Cases ({challenge!.sample_test_inputs!.length}):</p>
                    {challenge!.sample_test_inputs!.map((s, idx) => (
                      <p key={idx} className="font-mono text-[10px] text-[#8B97B2] break-words">
                        <strong className="text-[#00D4FF]">{s.label}:</strong> {s.example}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  readOnly={!canEditR2}
                  placeholder="Prototype Title * (3-200 chars)"
                  value={r2.title}
                  onChange={(e) => {
                    setR2({ ...r2, title: e.target.value });
                    if (subErrs.r2_title) setSubErrs({ ...subErrs, r2_title: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_title && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_title}</p>}
              </div>
              <div>
                <input
                  required
                  type="url"
                  maxLength={500}
                  readOnly={!canEditR2}
                  placeholder="GitHub / GitLab Repository URL (https://...) *"
                  value={r2.repo_url}
                  onChange={(e) => {
                    setR2({ ...r2, repo_url: e.target.value });
                    if (subErrs.r2_repo_url) setSubErrs({ ...subErrs, r2_repo_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_repo_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_repo_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_repo_url}</p>}
              </div>
              <div>
                <input
                  required
                  type="url"
                  maxLength={500}
                  readOnly={!canEditR2}
                  placeholder="3-Min Demo Video URL (https://...) *"
                  value={r2.demo_video_url}
                  onChange={(e) => {
                    setR2({ ...r2, demo_video_url: e.target.value });
                    if (subErrs.r2_demo_video_url) setSubErrs({ ...subErrs, r2_demo_video_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_demo_video_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_demo_video_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_demo_video_url}</p>}
              </div>
              <div>
                <input
                  type="url"
                  maxLength={500}
                  readOnly={!canEditR2}
                  placeholder="Live Deployed URL (optional, https://...)"
                  value={r2.live_url}
                  onChange={(e) => {
                    setR2({ ...r2, live_url: e.target.value });
                    if (subErrs.r2_live_url) setSubErrs({ ...subErrs, r2_live_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_live_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_live_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_live_url}</p>}
              </div>
            </div>
            <div>
              <textarea
                required
                minLength={20}
                rows={3}
                maxLength={5000}
                readOnly={!canEditR2}
                placeholder="Technical Summary * (min 20 chars)"
                value={r2.summary}
                onChange={(e) => {
                  setR2({ ...r2, summary: e.target.value });
                  if (subErrs.r2_summary) setSubErrs({ ...subErrs, r2_summary: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_summary ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-rose-400">{subErrs.r2_summary || ""}</span>
                <span className="text-[#7D8AA4]">{r2.summary.trim().length}/5000 chars (min 20)</span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <textarea
                  rows={2}
                  maxLength={5000}
                  readOnly={!canEditR2}
                  placeholder="Setup & Run Notes (max 5000 chars)"
                  value={r2.setup_notes}
                  onChange={(e) => {
                    setR2({ ...r2, setup_notes: e.target.value });
                    if (subErrs.r2_setup_notes) setSubErrs({ ...subErrs, r2_setup_notes: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_setup_notes ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_setup_notes && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_setup_notes}</p>}
              </div>
              <div>
                <textarea
                  rows={2}
                  maxLength={5000}
                  readOnly={!canEditR2}
                  placeholder="Test Results (max 5000 chars)"
                  value={r2.test_results}
                  onChange={(e) => {
                    setR2({ ...r2, test_results: e.target.value });
                    if (subErrs.r2_test_results) setSubErrs({ ...subErrs, r2_test_results: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${!canEditR2 ? "opacity-80 cursor-default " : ""}${subErrs.r2_test_results ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_test_results && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_test_results}</p>}
              </div>
            </div>
            {canEditR2 ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> {s2 ? "Save Round 2 Changes" : "Submit Round 2 Prototype"}
                </button>
                {s2 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditingR2(false)}
                    className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8] hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#AAB4C8]">
                <Lock className="h-3.5 w-3.5 text-[#00D4FF]" /> Round 2 prototype is locked after evaluation.
              </div>
            )}
            </>
            )}
          </>
        )}
      </form>

      {selCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-[#00D4FF]/40 p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                  Round 2 Selection Fee Checkout
                </p>
                <h3 className="mt-1 text-xl font-bold text-white">
                  Pay ₹{new Intl.NumberFormat("en-IN").format(Math.max(0, selFee - selPaid))}
                </h3>
                <p className="text-xs text-[#AAB4C8]">
                  Ref: {reg.registration_code}
                  {selCheckoutOrder ? ` • Order: ${selCheckoutOrder.order_id}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelCheckoutOpen(false)}
                className="text-[#AAB4C8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selCheckoutErr && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {selCheckoutErr}
              </div>
            )}

            {busy && !selCheckoutOrder ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#AAB4C8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" /> Creating payment order...
              </div>
            ) : selCheckoutOrder ? (
              selCheckoutOrder.provider === "cashfree" && selCheckoutOrder.provider_session_id ? (
                <div className="space-y-3 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 p-4">
                  <p className="text-xs font-bold text-white">Pay Securely via Cashfree Gateway</p>
                  <p className="text-[11px] text-[#AAB4C8]">
                    Status: <strong className="text-white">{selCheckoutOrder.payment_status}</strong> • UPI, Cards &amp; NetBanking supported.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleLaunchSelectionCashfree}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                    {busy ? "Verifying Payment..." : "Pay Now via Cashfree"}
                  </button>
                </div>
              ) : selCheckoutOrder.provider === "dummy" || (!selCheckoutOrder.provider && IS_DEV_MODE) ? (
                <div className="space-y-3 rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/10 p-4">
                  <p className="text-xs font-bold text-white">Test Payment Simulator</p>
                  <p className="text-[11px] text-[#AAB4C8]">
                    Status: <strong className="text-white">{selCheckoutOrder.payment_status}</strong>. Cashfree checkout opens automatically once{" "}
                    <code className="text-cyan-300">PAYMENT_PROVIDER=cashfree</code> and API keys are configured in{" "}
                    <code className="text-cyan-300">.env</code>.
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSimulateSelectionOutcome("success")}
                      className="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Simulate Success
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSimulateSelectionOutcome("failed")}
                      className="rounded-xl bg-rose-600/80 px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-50"
                    >
                      Simulate Failed
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSimulateSelectionOutcome("cancelled")}
                      className="rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50"
                    >
                      Simulate Cancelled
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-[#AAB4C8]">
                  Order <strong className="text-white">{selCheckoutOrder.order_id}</strong> is pending via{" "}
                  <strong className="text-white">{selCheckoutOrder.provider}</strong>.
                </div>
              )
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
