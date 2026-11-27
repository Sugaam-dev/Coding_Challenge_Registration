"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { MailCheck, KeyRound } from "lucide-react";

interface Props {
  initialEmail?: string;
  onVerified: (email: string) => Promise<void> | void;
  title?: string;
  subtitle?: string;
}

export function OtpAuthInline({
  initialEmail = "",
  onVerified,
  title = "Verify Your Email to Continue",
  subtitle = "Passwordless verification via one-time email code. Your session is protected by HttpOnly cookies.",
}: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setStatusNote(null);
    try {
      const res = await apiFetch<{
        delivery_status: string;
        cooldown_seconds: number;
        dev_otp?: string;
      }>("/auth/send-otp", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ email }),
      });
      setOtpSent(true);
      if (res.dev_otp) {
        setDevOtpHint(res.dev_otp);
      }
      setStatusNote(
        res.delivery_status === "LOGGED_DEV"
          ? "Development mode: verification code logged locally (SMTP not configured)."
          : "Verification code sent to your email."
      );
    } catch (err) {
      setError((err as Error).message || "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/auth/verify-otp", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ email, otp }),
      });
      await onVerified(email);
    } catch (err) {
      setError((err as Error).message || "Invalid verification code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#4263FF]/20 p-2.5 text-[#00D4FF]">
          <MailCheck className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <p className="mt-1 text-xs text-[#AAB4C8]">{subtitle}</p>
        </div>
      </div>

      {!otpSent ? (
        <form onSubmit={sendOtp} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team.leader@example.com"
            className="flex-1 rounded-xl border border-white/15 bg-[#080D1B] px-4 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-5 space-y-3">
          {statusNote && (
            <div className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-2.5 text-xs text-cyan-200">
              {statusNote}
              {devOtpHint && (
                <span className="ml-2 font-mono font-bold text-white">Dev OTP: {devOtpHint}</span>
              )}
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#AAB4C8]" />
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit OTP"
                className="w-full rounded-xl border border-white/15 bg-[#080D1B] pl-10 pr-4 py-2.5 font-mono text-sm tracking-widest text-white focus:border-[#00D4FF] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setOtpSent(false)}
            className="text-xs text-[#AAB4C8] hover:text-white underline"
          >
            Change email or resend code
          </button>
        </form>
      )}

      {error && (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
