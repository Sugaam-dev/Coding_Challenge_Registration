"use client";

import React, { useEffect, useState } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { MailCheck, KeyRound, Lock, UserPlus, LogIn, User, Mail, Eye, EyeOff, Loader2, Check } from "lucide-react";

interface Props {
  initialEmail?: string;
  onVerified: (email: string) => Promise<void> | void;
  title?: string;
  subtitle?: string;
}

type AuthMode = "login" | "register" | "otp" | "forgot";

export function OtpAuthInline({
  initialEmail = "",
  onVerified,
  title = "Sign In or Create Your Account",
  subtitle = "Sign in with your email and password, create a new account, or use a one-time email code.",
}: Props) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [registerOtpSent, setRegisterOtpSent] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const toast = useToast();
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const setStatusNote = (msg: string | null) => {
    if (msg) toast.info(msg);
  };
  const setError = (msg: string | null) => {
    if (msg) toast.error(msg);
  };

  useEffect(() => {
    let active = true;
    apiFetch<{ pending: boolean; purpose?: "register" | "login" | "reset"; masked_email?: string }>("/auth/otp-status", {
      skipRefresh: true,
    })
      .then((res) => {
        if (!active || !res?.pending) return;
        setMaskedEmail(res.masked_email || null);
        if (res.purpose === "register") {
          setMode("register");
          setRegisterOtpSent(true);
        } else if (res.purpose === "reset") {
          setMode("forgot");
          setResetOtpSent(true);
        } else {
          setMode("otp");
          setOtpSent(true);
        }
        setStatusNote(`Enter the 6-digit verification code sent to ${res.masked_email || "your email"}.`);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setOtp("");
    setOtpSent(false);
    setRegisterOtpSent(false);
    setResetOtpSent(false);
    setMaskedEmail(null);
    setDevOtpHint(null);
    setError(null);
    setFieldErrs({});
    setStatusNote(null);
  };

  const cancelOtpStep = async () => {
    setOtp("");
    setOtpSent(false);
    setRegisterOtpSent(false);
    setResetOtpSent(false);
    setMaskedEmail(null);
    setDevOtpHint(null);
    setError(null);
    setFieldErrs({});
    setStatusNote(null);
    await apiFetch("/auth/cancel-otp", { method: "POST", skipRefresh: true }).catch(() => {});
  };

  const resendOtp = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        delivery_status: string;
        masked_email?: string;
        dev_otp?: string;
      }>("/auth/send-otp", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify(email ? { email } : {}),
      });
      if (res.masked_email) setMaskedEmail(res.masked_email);
      if (res.dev_otp) setDevOtpHint(res.dev_otp);
      setStatusNote(
        res.delivery_status === "LOGGED_DEV"
          ? "Development mode: new verification code logged locally."
          : `New verification code sent to ${res.masked_email || maskedEmail || "your email"}.`
      );
    } catch (err) {
      setError((err as Error).message || "Unable to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/auth/login", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ email, password }),
      });
      await onVerified(email);
    } catch (err) {
      setError((err as Error).message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 150) {
      errs.full_name = "Full name must be 2 to 150 characters.";
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (!phoneDigits) {
      errs.phone = "Mobile number is required.";
    } else if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      errs.phone = "Mobile number must contain 8 to 15 digits.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (password.length < 8 || password.length > 128) {
      errs.password = "Password must be 8 to 128 characters.";
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }
    setFieldErrs(errs);
    if (Object.keys(errs).length > 0) {
      setError("Please fix the highlighted fields below.");
      return;
    }
    setLoading(true);
    setError(null);
    setFieldErrs({});
    setStatusNote(null);
    try {
      const res = await apiFetch<{
        verification_required?: boolean;
        delivery_status?: string;
        dev_otp?: string;
      }>("/auth/register", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ email, password, full_name: fullName, phone }),
      });
      setRegisterOtpSent(true);
      if (res?.dev_otp) {
        setDevOtpHint(res.dev_otp);
      }
      setStatusNote(
        res?.delivery_status === "LOGGED_DEV"
          ? "Development mode: verification code logged locally (SMTP not configured)."
          : "Verification code sent to your email. Enter the 6-digit OTP to complete your account."
      );
    } catch (err) {
      setError((err as Error).message || "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrs({});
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
      const res = await apiFetch<{ user?: { email?: string; full_name?: string; phone?: string } }>("/auth/verify-otp", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ otp, ...(email ? { email } : {}) }),
      });
      const resolvedEmail = res?.user?.email || email;
      const hasName = Boolean(res?.user?.full_name?.trim());
      const hasPhone = Boolean(res?.user?.phone?.trim());
      if (!hasName || !hasPhone) {
        if (res?.user?.full_name) setFullName(res.user.full_name);
        if (res?.user?.phone) setPhone(res.user.phone);
        setVerifiedEmail(resolvedEmail);
        setNeedsProfileCompletion(true);
        setFieldErrs({});
        setStatusNote("Email verified! Add your Full Name and Mobile Number to finish setting up your account.");
        return;
      }
      await onVerified(resolvedEmail);
    } catch (err) {
      setError((err as Error).message || "Invalid verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 150) {
      errs.full_name = "Full name must be 2 to 150 characters.";
    }
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, "");
    if (!phoneDigits) {
      errs.phone = "Mobile number is required.";
    } else if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      errs.phone = "Mobile number must contain 8 to 15 digits.";
    }
    setFieldErrs(errs);
    if (Object.keys(errs).length > 0) {
      setError("Please complete your Full Name and Mobile Number.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: trimmedName, phone: cleanPhone }),
      });
      toast.success("Profile completed!");
      await onVerified(verifiedEmail || email);
    } catch (err) {
      setError((err as Error).message || "Unable to save profile details.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrs({ email: "Enter a valid email address." });
      return;
    }
    setLoading(true);
    setError(null);
    setFieldErrs({});
    setStatusNote(null);
    try {
      const res = await apiFetch<{
        delivery_status?: string;
        masked_email?: string;
        dev_otp?: string;
      }>("/auth/forgot-password", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ email }),
      });
      setResetOtpSent(true);
      if (res?.masked_email) setMaskedEmail(res.masked_email);
      if (res?.dev_otp) setDevOtpHint(res.dev_otp);
      setStatusNote(
        res?.delivery_status === "LOGGED_DEV"
          ? "Development mode: reset code logged locally (SMTP not configured)."
          : `If an account exists for ${res?.masked_email || email}, a 6-digit reset code has been sent.`
      );
    } catch (err) {
      setError((err as Error).message || "Unable to send password reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (otp.length !== 6) errs.otp = "Enter the 6-digit code.";
    if (password.length < 8 || password.length > 128) errs.password = "Password must be 8 to 128 characters.";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match.";
    setFieldErrs(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ user?: { email?: string } }>("/auth/reset-password", {
        method: "POST",
        skipRefresh: true,
        body: JSON.stringify({ otp, password, ...(email ? { email } : {}) }),
      });
      await onVerified(res?.user?.email || email);
    } catch (err) {
      setError((err as Error).message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-white/15 bg-[#080D1B] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#6B7691] focus:border-[#00D4FF] focus:outline-none";
  const errInputClass = (field: string) =>
    fieldErrs[field]
      ? "w-full rounded-xl border border-rose-500/80 bg-rose-500/5 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#6B7691] focus:border-rose-400 focus:outline-none"
      : inputClass;

  return (
    <div className="glass-panel rounded-2xl p-6 sm:p-7">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#4263FF]/20 p-2.5 text-[#00D4FF]">
          {mode === "otp" ? (
            <MailCheck className="h-5 w-5" />
          ) : mode === "register" ? (
            <UserPlus className="h-5 w-5" />
          ) : (
            <LogIn className="h-5 w-5" />
          )}
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <p className="mt-1 text-xs text-[#AAB4C8]">{subtitle}</p>
        </div>
      </div>

      {/* Segmented Mode Switcher (hidden once OTP verification or profile completion step is active) */}
      {!(registerOtpSent || otpSent || resetOtpSent || needsProfileCompletion) && (
        <div className="mt-5 grid grid-cols-1 gap-1.5 rounded-xl border border-white/10 bg-[#080D1B]/90 p-1 min-[380px]:grid-cols-3">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
            mode === "login"
              ? "bg-gradient-to-r from-[#4263FF] to-[#00D4FF] text-white shadow-sm"
              : "text-[#AAB4C8] hover:text-white"
          }`}
        >
          <LogIn className="h-3.5 w-3.5 shrink-0" />
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode("register")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
            mode === "register"
              ? "bg-gradient-to-r from-[#4263FF] to-[#00D4FF] text-white shadow-sm"
              : "text-[#AAB4C8] hover:text-white"
          }`}
        >
          <UserPlus className="h-3.5 w-3.5 shrink-0" />
          Create Account
        </button>
        <button
          type="button"
          onClick={() => switchMode("otp")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
            mode === "otp"
              ? "bg-gradient-to-r from-[#4263FF] to-[#00D4FF] text-white shadow-sm"
              : "text-[#AAB4C8] hover:text-white"
          }`}
        >
          <MailCheck className="h-3.5 w-3.5 shrink-0" />
          Email OTP
        </button>
      </div>
      )}

      {mode === "login" && !(registerOtpSent || otpSent || resetOtpSent || needsProfileCompletion) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/10 px-3.5 py-2 text-[11px] text-[#D8E2F8]">
          <span>Added by a Team Leader? Sign in directly with your registered email — no password needed.</span>
          <button
            type="button"
            onClick={() => switchMode("otp")}
            className="font-bold text-[#00D4FF] hover:underline whitespace-nowrap"
          >
            Use Email OTP →
          </button>
        </div>
      )}

      {needsProfileCompletion ? (
        <form onSubmit={handleCompleteProfile} noValidate className="mt-5 space-y-4">
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <strong>{verifiedEmail || email}</strong> verified! Just add your name and mobile number to complete your participant profile.
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Full Name *</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  autoComplete="name"
                  autoFocus
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrs.full_name) setFieldErrs({ ...fieldErrs, full_name: "" });
                  }}
                  placeholder="Aarav Sharma"
                  className={errInputClass("full_name")}
                />
              </div>
              {fieldErrs.full_name && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.full_name}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Mobile Number *</label>
              <PhoneInput
                defaultCountry="IN"
                international
                countryCallingCodeEditable={false}
                limitMaxLength
                numberInputProps={{ maxLength: 18, required: true }}
                value={phone || undefined}
                onChange={(val) => {
                  if (val && val.replace(/\D/g, "").length > 15) return;
                  setPhone(val || "");
                  if (fieldErrs.phone) setFieldErrs({ ...fieldErrs, phone: "" });
                }}
                placeholder="+91 98765 43210"
                className={`pmrg-phone-input ${fieldErrs.phone ? "!border-rose-500/80" : ""}`}
              />
              {fieldErrs.phone && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.phone}</p>}
            </div>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Saving Profile..." : "Save Profile & Continue"}
            </button>
          </div>
        </form>
      ) : (
        <>
          {mode === "login" && (
        <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="team.leader@example.com"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-2.5 text-[#6B7691] hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="text-xs text-[#AAB4C8] hover:text-[#00D4FF]"
              >
                New here? <span className="underline">Create an account</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-xs text-[#AAB4C8] hover:text-[#00D4FF] underline"
              >
                Forgot password?
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </div>
        </form>
      )}

      {mode === "register" && (
        !registerOtpSent ? (
          <form onSubmit={handlePasswordRegister} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Full Name *</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrs.full_name) setFieldErrs({ ...fieldErrs, full_name: "" });
                    }}
                    placeholder="Aarav Sharma"
                    className={errInputClass("full_name")}
                  />
                </div>
                {fieldErrs.full_name ? (
                  <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.full_name}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#7D8AA4]">2–150 characters (letters, spaces).</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Mobile Number *</label>
                <PhoneInput
                  defaultCountry="IN"
                  international
                  countryCallingCodeEditable={false}
                  limitMaxLength
                  numberInputProps={{ maxLength: 18, required: true }}
                  value={phone || undefined}
                  onChange={(val) => {
                    if (val && val.replace(/\D/g, "").length > 15) return;
                    setPhone(val || "");
                    if (fieldErrs.phone) setFieldErrs({ ...fieldErrs, phone: "" });
                  }}
                  placeholder="+91 98765 43210"
                  className={`pmrg-phone-input ${fieldErrs.phone ? "!border-rose-500/80" : ""}`}
                />
                {fieldErrs.phone ? (
                  <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.phone}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#7D8AA4]">Required — include country code (e.g. +91 98765 43210).</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Email Address *</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                <input
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrs.email) setFieldErrs({ ...fieldErrs, email: "" });
                  }}
                  placeholder="team.leader@example.com"
                  className={errInputClass("email")}
                />
              </div>
              {fieldErrs.email && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.email}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Password * (8–128 chars)</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrs.password) setFieldErrs({ ...fieldErrs, password: "" });
                    }}
                    placeholder="Create password"
                    className={`${errInputClass("password")} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 z-10 text-[#AAB4C8] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrs.password ? (
                  <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.password}</p>
                ) : password.length > 0 ? (
                  <p className={`mt-1 flex items-center gap-1 text-[11px] ${password.length >= 8 ? "text-emerald-400" : "text-amber-300"}`}>
                    <Check className="h-3 w-3" /> {password.length >= 8 ? "Valid length (8+ chars)" : `${8 - password.length} more chars needed`}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#7D8AA4]">Min 8 characters (letters + numbers recommended).</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Confirm Password *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrs.confirmPassword) setFieldErrs({ ...fieldErrs, confirmPassword: "" });
                    }}
                    placeholder="Re-enter password"
                    className={`${errInputClass("confirmPassword")} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 z-10 text-[#AAB4C8] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrs.confirmPassword ? (
                  <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.confirmPassword}</p>
                ) : (
                  confirmPassword.length > 0 && (
                    <p className={`mt-1 flex items-center gap-1 text-[11px] ${password === confirmPassword ? "text-emerald-400" : "text-rose-400"}`}>
                      <Check className="h-3 w-3" /> {password === confirmPassword ? "Passwords match" : "Passwords do not match"}
                    </p>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-xs text-[#AAB4C8] hover:text-[#00D4FF]"
              >
                Already registered? <span className="underline">Sign in</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Sending verification..." : "Create Account & Send OTP"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-5 space-y-3">
            {devOtpHint && (
              <div className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-2.5 text-xs text-cyan-200">
                <span className="font-mono font-bold text-white">Dev OTP: {devOtpHint}</span>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#AAB4C8]" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-white/15 bg-[#080D1B] pl-10 pr-4 py-2.5 font-mono text-sm tracking-widest text-white focus:border-[#00D4FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify OTP & Complete Account"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => void resendOtp()}
                className="text-xs text-[#00D4FF] hover:underline disabled:opacity-50"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => void cancelOtpStep()}
                className="text-xs text-[#AAB4C8] hover:text-white underline"
              >
                Edit signup details
              </button>
            </div>
          </form>
        )
      )}

      {mode === "otp" && (
        !otpSent ? (
          <form onSubmit={sendOtp} className="mt-5 space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Email Address</label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="team.leader@example.com"
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {loading ? "Sending..." : "Send OTP"}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="mt-5 space-y-3">
            {devOtpHint && (
              <div className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-2.5 text-xs text-cyan-200">
                <span className="font-mono font-bold text-white">Dev OTP: {devOtpHint}</span>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#AAB4C8]" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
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
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => void resendOtp()}
                className="text-xs text-[#00D4FF] hover:underline disabled:opacity-50"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => void cancelOtpStep()}
                className="text-xs text-[#AAB4C8] hover:text-white underline"
              >
                Change email
              </button>
            </div>
          </form>
        )
      )}

      {mode === "forgot" && (
        !resetOtpSent ? (
          <form onSubmit={handleRequestReset} noValidate className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Registered Email Address *</label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrs.email) setFieldErrs({ ...fieldErrs, email: "" });
                    }}
                    placeholder="team.leader@example.com"
                    className={errInputClass("email")}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Sending..." : "Send Reset OTP"}
                </button>
              </div>
              {fieldErrs.email && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.email}</p>}
            </div>
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="text-xs text-[#AAB4C8] hover:text-white underline"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} noValidate className="mt-5 space-y-4">
            {devOtpHint && (
              <div className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-2.5 text-xs text-cyan-200">
                <span className="font-mono font-bold text-white">Dev OTP: {devOtpHint}</span>
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">6-Digit Reset OTP *</label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#AAB4C8]" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (fieldErrs.otp) setFieldErrs({ ...fieldErrs, otp: "" });
                  }}
                  placeholder="Enter 6-digit OTP"
                  className={`${errInputClass("otp")} font-mono tracking-widest`}
                />
              </div>
              {fieldErrs.otp && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.otp}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">New Password * (8–128 chars)</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrs.password) setFieldErrs({ ...fieldErrs, password: "" });
                    }}
                    placeholder="New password"
                    className={`${errInputClass("password")} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 z-10 text-[#AAB4C8] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrs.password && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.password}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#AAB4C8]">Confirm New Password *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6B7691]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrs.confirmPassword) setFieldErrs({ ...fieldErrs, confirmPassword: "" });
                    }}
                    placeholder="Confirm new password"
                    className={`${errInputClass("confirmPassword")} pr-10`}
                  />
                </div>
                {fieldErrs.confirmPassword && <p className="mt-1 text-[11px] text-rose-400">{fieldErrs.confirmPassword}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void resendOtp()}
                  className="text-xs text-[#00D4FF] hover:underline disabled:opacity-50"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={() => void cancelOtpStep()}
                  className="text-xs text-[#AAB4C8] hover:text-white underline"
                >
                  Cancel
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Resetting..." : "Reset Password & Sign In"}
              </button>
            </div>
          </form>
        )
      )}
        </>
      )}
    </div>
  );
}
