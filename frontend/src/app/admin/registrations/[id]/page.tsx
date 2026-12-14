"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { AdminRegistrationDetailCard } from "@/components/admin/AdminRegistrationDetailCard";
import type { AdminUser, Registration } from "@/types";
import { ArrowLeft, Loader2, RefreshCw, ShieldCheck } from "lucide-react";

type GateAction =
  | "enable_payment"
  | "extend_deadline"
  | "request_willingness"
  | "waitlist"
  | "revoke_payment"
  | "reject";

export default function AdminRegistrationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const regId = String(params?.id || "");

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [reg, setReg] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gateBusy, setGateBusy] = useState(false);

  const [deadlineOpen, setDeadlineOpen] = useState<false | "enable_payment" | "extend_deadline">(false);
  const [deadlinePreset, setDeadlinePreset] = useState<"24h" | "48h" | "72h" | "7d" | "custom">("72h");
  const [deadlineCustom, setDeadlineCustom] = useState(() => {
    const d = new Date(Date.now() + 72 * 3600 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [deadlineNote, setDeadlineNote] = useState("");
  const [deadlineSendEmail, setDeadlineSendEmail] = useState(true);

  useEffect(() => {
    apiFetch<{ admin: AdminUser }>("/admin/auth/me", { isAdmin: true })
      .then((res) => setAdmin(res.admin))
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          try {
            window.localStorage.removeItem("pmrg_admin_session");
          } catch {}
          router.replace("/admin/login");
          return;
        }
        setErrorMsg((err as Error)?.message || "Unable to verify administrator session.");
      });
  }, [router]);

  const loadRegistration = useCallback(async () => {
    if (!admin || !regId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ registration: Registration }>(`/admin/registrations/${regId}`, {
        isAdmin: true,
      });
      setReg(res.registration);
    } catch (err) {
      setErrorMsg((err as Error)?.message || "Unable to load registration details.");
    } finally {
      setLoading(false);
    }
  }, [admin, regId]);

  useEffect(() => {
    void loadRegistration();
  }, [loadRegistration]);

  const canGatePayment =
    admin?.role === "super_admin" ||
    admin?.role === "event_manager" ||
    admin?.role === "finance_manager";

  const runGateAction = async (payload: {
    action: GateAction;
    due_in_hours?: number;
    payment_due_at?: string;
    note?: string;
    send_email?: boolean;
  }) => {
    if (!reg) return;
    setGateBusy(true);
    try {
      const res = await apiFetch<{ registration: Registration }>(
        `/admin/registrations/${reg.id}/payment-access`,
        {
          method: "POST",
          isAdmin: true,
          body: JSON.stringify(payload),
        }
      );
      setReg(res.registration);
      toast.success(
        `Updated ${res.registration.registration_code} → ${res.registration.registration_status.replaceAll("_", " ")}`
      );
    } catch (err) {
      toast.error((err as Error)?.message || "Failed to update payment gate.");
    } finally {
      setGateBusy(false);
    }
  };

  const submitDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deadlineOpen) return;
    const payload: {
      action: "enable_payment" | "extend_deadline";
      due_in_hours?: number;
      payment_due_at?: string;
      note?: string;
      send_email?: boolean;
    } = {
      action: deadlineOpen,
      note: deadlineNote.trim() || undefined,
      send_email: deadlineSendEmail,
    };
    if (deadlinePreset === "24h") payload.due_in_hours = 24;
    else if (deadlinePreset === "48h") payload.due_in_hours = 48;
    else if (deadlinePreset === "72h") payload.due_in_hours = 72;
    else if (deadlinePreset === "7d") payload.due_in_hours = 168;
    else {
      if (!deadlineCustom) {
        toast.error("Please select a custom deadline date and time.");
        return;
      }
      payload.payment_due_at = new Date(deadlineCustom).toISOString();
    }
    await runGateAction(payload);
    setDeadlineOpen(false);
    setDeadlineNote("");
  };

  if (!admin && !errorMsg) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex items-center justify-center text-sm text-[#AAB4C8]">
        Loading registration page...
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#080D1B] text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A1022]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="flex min-w-0 items-center gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-[#00D4FF]" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-white sm:text-base">
                {reg ? `${reg.registration_code} — Team & Initial Proposal Review` : "Team & Initial Proposal Review"}
              </h1>
              <p className="truncate text-xs text-[#AAB4C8]">
                {admin?.full_name} ({admin?.email}) • Role:{" "}
                <strong className="text-[#00D4FF]">{admin?.role}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadRegistration()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#AAB4C8] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-[#AAB4C8] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <Link
              href="/admin?tab=registrations"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4263FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4263FF]/85"
            >
              All Registrations
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px] space-y-6">
        {loading ? (
          <div className="glass-panel flex items-center justify-center gap-2 rounded-2xl p-12 text-sm text-[#AAB4C8]">
            <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" /> Loading entry &amp; initial submission details...
          </div>
        ) : errorMsg || !reg ? (
          <div className="glass-panel rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200 space-y-3">
            <p className="font-bold">Unable to open registration</p>
            <p>{errorMsg || "Registration not found."}</p>
            <Link
              href="/admin?tab=registrations"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Registrations
            </Link>
          </div>
        ) : (
          <>
            {deadlineOpen && canGatePayment && (
              <form
                onSubmit={submitDeadline}
                className="glass-panel rounded-2xl border border-[#00D4FF]/50 bg-[#0B142A] p-5 sm:p-6 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[#00D4FF]">
                      {deadlineOpen === "extend_deadline" ? "Extend Payment Deadline" : "Unlock Payment Pass"}
                    </p>
                    <p className="mt-0.5 text-[#AAB4C8]">
                      Configuring payment window for <strong className="text-white">{reg.registration_code}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeadlineOpen(false)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-[#AAB4C8] hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {[
                    { id: "24h" as const, label: "24 Hours" },
                    { id: "48h" as const, label: "48 Hours" },
                    { id: "72h" as const, label: "72 Hours" },
                    { id: "7d" as const, label: "7 Days" },
                    { id: "custom" as const, label: "Custom Date" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeadlinePreset(opt.id)}
                      className={`rounded-lg border px-2.5 py-2 font-semibold transition ${
                        deadlinePreset === opt.id
                          ? "border-[#00D4FF] bg-[#00D4FF]/15 text-white"
                          : "border-white/15 bg-[#080D1B] text-[#AAB4C8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {deadlinePreset === "custom" && (
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Custom Deadline Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={deadlineCustom}
                      onChange={(e) => setDeadlineCustom(e.target.value)}
                      className="w-full max-w-xs rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                    />
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Optional Note to Squad</label>
                    <input
                      value={deadlineNote}
                      onChange={(e) => setDeadlineNote(e.target.value)}
                      placeholder="Shortlisted for cohort batch..."
                      className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-5 text-white">
                    <input
                      type="checkbox"
                      checked={deadlineSendEmail}
                      onChange={(e) => setDeadlineSendEmail(e.target.checked)}
                    />
                    <span>Send payment unlock notification email</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    disabled={gateBusy}
                    className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2 font-bold text-white disabled:opacity-50"
                  >
                    {gateBusy ? "Updating..." : "Confirm & Unlock"}
                  </button>
                </div>
              </form>
            )}

            <AdminRegistrationDetailCard
              reg={reg}
              canGatePayment={Boolean(canGatePayment)}
              canReviewSubmissions={Boolean(admin?.role === "super_admin" || admin?.role === "event_manager")}
              gateBusy={gateBusy}
              onClose={() => router.push("/admin?tab=registrations")}
              onRefresh={() => void loadRegistration()}
              onOpenDeadlineModal={(action) => setDeadlineOpen(action)}
              onRunGateAction={(payload) => void runGateAction(payload)}
            />
          </>
        )}
      </main>
    </div>
  );
}
