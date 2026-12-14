"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { AdminUser } from "@/types";
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, RefreshCw, ShieldCheck } from "lucide-react";

interface UserAccountSummary {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  email_verified: boolean;
  created_at: string;
  registrations_count: number;
  paid_registrations_count: number;
  total_paid_inr: number;
  submissions_count: number;
}

interface UserFullDetail {
  user: UserAccountSummary;
  email: string;
  full_name: string;
  phone: string;
  email_verified: boolean;
  failed_login_attempts: number;
  locked_until?: string | null;
  updated_at: string;
  registrations_led: {
    id: string;
    registration_code: string;
    challenge_slug: string;
    registration_type: string;
    team_name: string;
    registration_status: string;
    payment_status: string;
    total_amount: number;
    submissions_count: number;
  }[];
  participant_profiles: {
    id: string;
    registration_id: string;
    registration_code: string;
    registration_type: string;
    team_name: string;
    registration_status: string;
    is_team_leader: boolean;
    full_name: string;
    email: string;
    phone: string;
    participant_category: string;
    college_name?: string;
    degree?: string;
    branch?: string;
    current_year_of_study?: string;
    graduation_year?: number | null;
    organisation?: string;
    designation?: string;
    experience_years?: number | null;
    industry_domain?: string;
    current_occupation?: string;
    primary_skills?: string[];
    technical_background?: string;
    portfolio_url?: string;
    github_url?: string;
    linkedin_url?: string;
    city: string;
    state: string;
    country: string;
  }[];
  payments: {
    id: string;
    registration_code: string;
    order_id: string;
    transaction_id?: string;
    amount: number;
    currency: string;
    provider: string;
    payment_stage: string;
    payment_status: string;
    created_at: string;
  }[];
  submissions: {
    id: string;
    registration_code: string;
    round_number: number;
    title: string;
    review_status: string;
    score?: number | null;
    submitted_at: string;
  }[];
  sessions: {
    id: string;
    ip_address: string;
    user_agent: string;
    created_at: string;
    last_activity: string;
    expires_at: string;
    revoked_at?: string | null;
    revoked_reason?: string;
  }[];
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = String(params?.id || "");

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [detail, setDetail] = useState<UserFullDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ admin: AdminUser }>("/admin/auth/me", { isAdmin: true })
      .then((res) => {
        if (res.admin.role !== "super_admin") {
          setErrorMsg("Only Super Admin can inspect full participant account records.");
          setAdmin(res.admin);
          setLoading(false);
          return;
        }
        setAdmin(res.admin);
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          try {
            window.localStorage.removeItem("pmrg_admin_session");
          } catch {}
          router.replace("/admin/login");
          return;
        }
        setErrorMsg((err as Error)?.message || "Unable to verify administrator session.");
        setLoading(false);
      });
  }, [router]);

  const loadUserDetail = useCallback(async () => {
    if (!admin || admin.role !== "super_admin" || !userId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ detail: UserFullDetail }>(`/admin/users/${userId}`, {
        isAdmin: true,
      });
      setDetail(res.detail);
    } catch (err) {
      setErrorMsg((err as Error)?.message || "Failed to load user details.");
    } finally {
      setLoading(false);
    }
  }, [admin, userId]);

  useEffect(() => {
    void loadUserDetail();
  }, [loadUserDetail]);

  if (!admin && !errorMsg) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex items-center justify-center text-sm text-[#AAB4C8]">
        Loading user account page...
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
                {detail ? `${detail.full_name || "Participant"} — Account Details` : "Participant Account Details"}
              </h1>
              <p className="truncate text-xs text-[#AAB4C8]">
                {detail?.email || `${admin?.full_name} (${admin?.email})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadUserDetail()}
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
              href="/admin?tab=accounts"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4263FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4263FF]/85"
            >
              Users &amp; Admins
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px] space-y-6">
        {loading ? (
          <div className="glass-panel flex items-center justify-center gap-2 rounded-2xl p-12 text-sm text-[#AAB4C8]">
            <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" /> Loading participant account details...
          </div>
        ) : errorMsg || !detail ? (
          <div className="glass-panel rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200 space-y-3">
            <p className="font-bold">Unable to open user details</p>
            <p>{errorMsg || "User account not found."}</p>
            <Link
              href="/admin?tab=accounts"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Users &amp; Admins
            </Link>
          </div>
        ) : (
          <div className="space-y-6 text-xs">
            {/* Account & Security Overview */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00D4FF]">
                    Verified Participant Account
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold text-white break-words">
                    {detail.full_name || "Unnamed User"}
                  </h2>
                  <p className="text-sm text-[#AAB4C8] break-all">{detail.email}</p>
                </div>
                {detail.email_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Email Verified
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-4">
                  <p className="text-[#8B97B2]">Mobile Number</p>
                  <p className="mt-1 text-sm font-semibold text-white">{detail.phone || "Not provided yet"}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-4">
                  <p className="text-[#8B97B2]">Security &amp; Lock State</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {detail.failed_login_attempts} failed attempts
                  </p>
                  {detail.locked_until && (
                    <p className="mt-0.5 text-[11px] text-rose-300">
                      Locked until {new Date(detail.locked_until).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-4">
                  <p className="text-[#8B97B2]">Total Verified Paid</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-300">
                    ₹{new Intl.NumberFormat("en-IN").format(detail.user.total_paid_inr)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#AAB4C8]">
                    {detail.user.registrations_count} entries • {detail.user.submissions_count} submissions
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-4">
                  <p className="text-[#8B97B2]">Account Created</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {new Date(detail.user.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
              </div>
            </div>

            {/* Challenge Registrations */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Challenge Registrations ({detail.registrations_led.length})
              </h3>
              {detail.registrations_led.length === 0 ? (
                <p className="text-[#8B97B2]">No challenge registrations submitted yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {detail.registrations_led.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080D1B] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-[#00D4FF]">{r.registration_code}</span>{" "}
                        <span className="font-semibold text-white">
                          {r.registration_type === "solo"
                            ? "(Individual — Solo)"
                            : `(${r.team_name || "Team"}) — ${r.registration_type.replaceAll("_", " ")}`}
                        </span>
                        <p className="text-[#AAB4C8]">
                          Track: {r.challenge_slug} • Status: {r.registration_status} • Payment: {r.payment_status} • ₹{r.total_amount}
                        </p>
                      </div>
                      <Link
                        href={`/admin/registrations/${r.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF]/30 px-3 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#4263FF]/50"
                      >
                        {r.registration_type === "solo" ? "Review Entry & Proposal" : "Review Team & Proposal"}{" "}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Candidate Profiles & Group Memberships */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Candidate Profiles &amp; Group Memberships ({detail.participant_profiles.length})
              </h3>
              {detail.participant_profiles.length === 0 ? (
                <p className="text-[#8B97B2]">No candidate profile entries recorded yet.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {detail.participant_profiles.map((p) => (
                    <div key={p.id} className="rounded-xl border border-white/10 bg-[#080D1B] p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {p.registration_code} •{" "}
                          {p.registration_type === "solo"
                            ? "Individual (Solo)"
                            : `${p.team_name || "Team"} (${p.is_team_leader ? "Leader" : "Member"})`}
                        </span>
                        <Link
                          href={`/admin/registrations/${p.registration_id}`}
                          className="text-[11px] font-semibold text-[#00D4FF] hover:underline"
                        >
                          Open Registration →
                        </Link>
                      </div>
                      <p className="text-[#AAB4C8]">
                        {p.full_name} • {p.phone || "—"} • {[p.city, p.state, p.country].filter(Boolean).join(", ")}
                      </p>
                      {(p.college_name || p.degree || p.branch) && (
                        <p className="text-[#D8E2F8]">
                          Education: {[p.college_name, p.degree, p.branch, p.current_year_of_study].filter(Boolean).join(" • ")}
                          {p.graduation_year ? ` (${p.graduation_year})` : ""}
                        </p>
                      )}
                      {(p.organisation || p.designation || p.industry_domain) && (
                        <p className="text-[#D8E2F8]">
                          Work: {[p.organisation, p.designation, p.industry_domain].filter(Boolean).join(" • ")}
                          {p.experience_years != null ? ` (${p.experience_years} yrs)` : ""}
                        </p>
                      )}
                      {(p.primary_skills || []).length > 0 && (
                        <p className="text-[#AAB4C8]">Skills: {p.primary_skills!.join(", ")}</p>
                      )}
                      {(p.portfolio_url || p.github_url || p.linkedin_url) && (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {p.portfolio_url && (
                            <a href={p.portfolio_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] hover:underline">
                              Portfolio
                            </a>
                          )}
                          {p.github_url && (
                            <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] hover:underline">
                              GitHub
                            </a>
                          )}
                          {p.linkedin_url && (
                            <a href={p.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] hover:underline">
                              LinkedIn
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payments & Submissions */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-2.5">
                <h3 className="text-sm font-bold text-white">Payments ({detail.payments.length})</h3>
                {detail.payments.length === 0 ? (
                  <p className="text-[#8B97B2]">No payment attempts.</p>
                ) : (
                  detail.payments.map((py) => (
                    <div key={py.id} className="rounded-xl border border-white/10 bg-[#080D1B] p-3">
                      <p className="font-mono font-bold text-white break-all">
                        {py.order_id} • {py.payment_status}
                      </p>
                      <p className="mt-1 text-[#AAB4C8]">
                        ₹{py.amount} ({py.payment_stage}) via {py.provider} • Reg: {py.registration_code}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-2.5">
                <h3 className="text-sm font-bold text-white">Submissions ({detail.submissions.length})</h3>
                {detail.submissions.length === 0 ? (
                  <p className="text-[#8B97B2]">No round submissions yet.</p>
                ) : (
                  detail.submissions.map((sb) => (
                    <div key={sb.id} className="rounded-xl border border-white/10 bg-[#080D1B] p-3">
                      <p className="font-semibold text-white">
                        Round {sb.round_number}: {sb.title}
                      </p>
                      <p className="mt-1 text-[#AAB4C8]">
                        {sb.review_status}
                        {sb.score != null ? ` • Score ${sb.score}/100` : ""} • {sb.registration_code}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Device Sessions */}
            <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-2.5">
              <h3 className="text-sm font-bold text-white">
                Device Sessions &amp; Security History ({detail.sessions.length})
              </h3>
              {detail.sessions.length === 0 ? (
                <p className="text-[#8B97B2]">No recorded login sessions.</p>
              ) : (
                <div className="space-y-2">
                  {detail.sessions.map((sn) => (
                    <div
                      key={sn.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080D1B] px-4 py-2.5"
                    >
                      <span className="min-w-0 break-all text-[#D8E2F8]">
                        {sn.ip_address || "unknown"} • {sn.user_agent || "unknown device"}
                      </span>
                      <span className={sn.revoked_at ? "text-rose-300" : "text-emerald-300"}>
                        {sn.revoked_at ? `Revoked (${sn.revoked_reason || "ended"})` : "Active"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
