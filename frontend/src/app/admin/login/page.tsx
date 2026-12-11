"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Lock, ShieldAlert } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Enter a valid administrator email address.";
    }
    if (password.length < 8) {
      errs.password = "Password must be at least 8 characters.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await apiFetch("/admin/auth/login", {
        method: "POST",
        isAdmin: true,
        skipRefresh: true,
        body: JSON.stringify({ email: email.trim(), password }),
      });
      router.push("/admin");
    } catch (err) {
      setError((err as Error).message || "Invalid administrator credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4 text-white">
      <div className="glass-panel w-full max-w-md rounded-2xl p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#4263FF]/20 p-2.5 text-[#00D4FF]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">PMRG Organiser Admin Portal</h1>
            <p className="text-xs text-[#AAB4C8]">Restricted RBAC access • Separate from Participant Login</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#AAB4C8]">Admin Email *</label>
            <input
              type="email"
              required
              maxLength={254}
              placeholder="admin@pmrgsolution.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
              }}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none ${
                fieldErrors.email ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
              }`}
            />
            {fieldErrors.email ? (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
            ) : (
              <p className="mt-1 text-[11px] text-[#7D8AA4]">Use your assigned organiser administrator email.</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#AAB4C8]">Password *</label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
              }}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none ${
                fieldErrors.password ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
              }`}
            />
            {fieldErrors.password ? (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.password}</p>
            ) : (
              <p className="mt-1 text-[11px] text-[#7D8AA4]">Enter your admin password (min 8 characters).</p>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In to Admin Console"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-[#AAB4C8] hover:text-white">
            ← Return to Public Event Website
          </Link>
        </div>
      </div>
    </div>
  );
}
