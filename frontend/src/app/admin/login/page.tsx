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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/admin/auth/login", {
        method: "POST",
        isAdmin: true,
        skipRefresh: true,
        body: JSON.stringify({ email, password }),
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#AAB4C8]">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#AAB4C8]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
            />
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
