"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { launchCashfreeCheckout } from "@/lib/cashfree";
import { PaymentRecord, Registration, Submission } from "@/types";
import { CheckCircle2, CreditCard, Loader2, Lock, Send } from "lucide-react";

const IS_DEV_MODE = process.env.NEXT_PUBLIC_APP_ENV !== "production";
const HTTP_URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function DashboardSubmissionsPanel({
  reg,
  onRefresh,
}: {
  reg: Registration;
  onRefresh: () => void;
}) {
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
  const [msg, setMsg] = useState<string | null>(null);
  const [subErrs, setSubErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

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
  }, [reg.id, reg.selection_status, reg.selection_paid_amount]);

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
      if (r1.title.trim().length < 3) errs.r1_title = "Solution title must be at least 3 characters.";
      if (!HTTP_URL_RE.test(r1.pitch_url.trim())) errs.r1_pitch_url = "Enter a valid https:// or http:// URL.";
      if (r1.summary.trim().length < 20) errs.r1_summary = "Summary must be at least 20 characters.";
    } else {
      if (r2.title.trim().length < 3) errs.r2_title = "Prototype title must be at least 3 characters.";
      if (!HTTP_URL_RE.test(r2.repo_url.trim())) errs.r2_repo_url = "Enter a valid https:// or http:// repository URL.";
      if (!HTTP_URL_RE.test(r2.demo_video_url.trim())) errs.r2_demo_video_url = "Enter a valid https:// or http:// demo video URL.";
      if (r2.live_url.trim() && !HTTP_URL_RE.test(r2.live_url.trim())) errs.r2_live_url = "Enter a valid https:// or http:// live URL.";
      if (r2.summary.trim().length < 20) errs.r2_summary = "Summary must be at least 20 characters.";
    }
    setSubErrs(errs);
    return Object.keys(errs).length === 0;
  };

  const submitRound = async (roundNumber: 1 | 2, e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRound(roundNumber)) return;
    setBusy(true);
    setMsg(null);
    try {
      await apiFetch(`/registrations/${reg.id}/submissions`, {
        method: "PUT",
        body: JSON.stringify(
          roundNumber === 1
            ? { round_number: 1, ...r1 }
            : { round_number: 2, ...r2 }
        ),
      });
      setMsg(`Round ${roundNumber} solution saved.`);
      loadSubs();
    } catch (err) {
      setMsg((err as Error).message || "Submission failed.");
    } finally {
      setBusy(false);
    }
  };

  const handlePaySelectionFee = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const orderRes = await apiFetch<{ payment: PaymentRecord }>("/payments/create-order", {
        method: "POST",
        headers: { "Idempotency-Key": `sel_${reg.id}_${Date.now()}` },
        body: JSON.stringify({ registration_id: reg.id }),
      });
      if (orderRes.payment.provider === "cashfree" && orderRes.payment.provider_session_id) {
        const cfRes = await launchCashfreeCheckout(orderRes.payment.provider_session_id);
        if (!cfRes.completed && cfRes.error) {
          setMsg(cfRes.error);
        }
        const ver = await apiFetch<{ payment: PaymentRecord }>("/payments/verify", {
          method: "POST",
          headers: { "Idempotency-Key": `sel_cf_ver_${orderRes.payment.order_id}_${Date.now()}` },
          body: JSON.stringify({ order_id: orderRes.payment.order_id }),
        });
        if (ver.payment.payment_status === "SUCCESS") {
          setMsg("Selection fee paid! Round 2 submission is now unlocked.");
          onRefresh();
        } else {
          setMsg(`Payment status: ${ver.payment.payment_status}. Please complete payment to unlock Round 2.`);
        }
      } else if (IS_DEV_MODE) {
        await apiFetch("/payments/verify", {
          method: "POST",
          headers: { "Idempotency-Key": `sel_ver_${orderRes.payment.order_id}` },
          body: JSON.stringify({ order_id: orderRes.payment.order_id, simulate_outcome: "success" }),
        });
        setMsg("Selection fee paid! Round 2 submission is now unlocked.");
        onRefresh();
      } else {
        setMsg(`Order ${orderRes.payment.order_id} created. Complete payment via gateway.`);
      }
    } catch (err) {
      setMsg((err as Error).message || "Unable to initiate selection payment.");
    } finally {
      setBusy(false);
    }
  };

  const s1 = submissions.find((s) => s.round_number === 1);
  const s2 = submissions.find((s) => s.round_number === 2);

  return (
    <div className="space-y-6">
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

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-4 py-2.5 text-xs text-[#00D4FF]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{msg}</span>
        </div>
      )}

      {/* ROUND 1 SUBMISSION */}
      <form onSubmit={(e) => submitRound(1, e)} className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Round 1 — Problem Pitch Submission</h3>
            <p className="text-[#AAB4C8]">Submit your 1-page pitch deck / document URL and solution summary.</p>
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
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="Solution Title *"
                  value={r1.title}
                  onChange={(e) => {
                    setR1({ ...r1, title: e.target.value });
                    if (subErrs.r1_title) setSubErrs({ ...subErrs, r1_title: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r1_title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r1_title && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r1_title}</p>}
              </div>
              <div>
                <input
                  required
                  type="url"
                  maxLength={500}
                  placeholder="Pitch Deck / Document URL (https://...) *"
                  value={r1.pitch_url}
                  onChange={(e) => {
                    setR1({ ...r1, pitch_url: e.target.value });
                    if (subErrs.r1_pitch_url) setSubErrs({ ...subErrs, r1_pitch_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r1_pitch_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r1_pitch_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r1_pitch_url}</p>}
              </div>
            </div>
            <div>
              <textarea
                required
                minLength={20}
                rows={3}
                maxLength={5000}
                placeholder="Solution Summary & Architecture Approach (min 20 chars) *"
                value={r1.summary}
                onChange={(e) => {
                  setR1({ ...r1, summary: e.target.value });
                  if (subErrs.r1_summary) setSubErrs({ ...subErrs, r1_summary: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r1_summary ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-rose-400">{subErrs.r1_summary || ""}</span>
                <span className="text-[#7D8AA4]">{r1.summary.trim().length}/5000 chars (min 20)</span>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B] disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {busy ? "Submitting..." : s1 ? "Update Round 1 Pitch" : "Submit Round 1 Pitch"}
            </button>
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
        {!r2Unlocked ? (
          <div className="flex items-center gap-2 text-[#AAB4C8]">
            <Lock className="h-4 w-4 text-amber-300" />
            {selDue
              ? "Pay the remaining selection fee above to unlock Round 2."
              : "Round 2 unlocks after your Round 1 pitch is shortlisted."}
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="Prototype Title * (3-200 chars)"
                  value={r2.title}
                  onChange={(e) => {
                    setR2({ ...r2, title: e.target.value });
                    if (subErrs.r2_title) setSubErrs({ ...subErrs, r2_title: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r2_title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_title && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_title}</p>}
              </div>
              <div>
                <input
                  required
                  type="url"
                  maxLength={500}
                  placeholder="GitHub / GitLab Repository URL (https://...) *"
                  value={r2.repo_url}
                  onChange={(e) => {
                    setR2({ ...r2, repo_url: e.target.value });
                    if (subErrs.r2_repo_url) setSubErrs({ ...subErrs, r2_repo_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r2_repo_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_repo_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_repo_url}</p>}
              </div>
              <div>
                <input
                  required
                  type="url"
                  maxLength={500}
                  placeholder="3-Min Demo Video URL (https://...) *"
                  value={r2.demo_video_url}
                  onChange={(e) => {
                    setR2({ ...r2, demo_video_url: e.target.value });
                    if (subErrs.r2_demo_video_url) setSubErrs({ ...subErrs, r2_demo_video_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r2_demo_video_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {subErrs.r2_demo_video_url && <p className="mt-1 text-[11px] text-rose-400">{subErrs.r2_demo_video_url}</p>}
              </div>
              <div>
                <input
                  type="url"
                  maxLength={500}
                  placeholder="Live Deployed URL (optional, https://...)"
                  value={r2.live_url}
                  onChange={(e) => {
                    setR2({ ...r2, live_url: e.target.value });
                    if (subErrs.r2_live_url) setSubErrs({ ...subErrs, r2_live_url: "" });
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r2_live_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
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
                placeholder="Technical Summary * (min 20 chars)"
                value={r2.summary}
                onChange={(e) => {
                  setR2({ ...r2, summary: e.target.value });
                  if (subErrs.r2_summary) setSubErrs({ ...subErrs, r2_summary: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${subErrs.r2_summary ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-rose-400">{subErrs.r2_summary || ""}</span>
                <span className="text-[#7D8AA4]">{r2.summary.trim().length}/5000 chars (min 20)</span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <textarea
                rows={2}
                placeholder="Setup & Run Notes"
                value={r2.setup_notes}
                onChange={(e) => setR2({ ...r2, setup_notes: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              />
              <textarea
                rows={2}
                placeholder="Test Results"
                value={r2.test_results}
                onChange={(e) => setR2({ ...r2, test_results: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> {s2 ? "Update Round 2 Prototype" : "Submit Round 2 Prototype"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
