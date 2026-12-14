"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { AdminUser } from "@/types";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

interface LabelCount {
  label: string;
  count: number;
}

interface OverviewDetailResponse {
  metric: string;
  title: string;
  subtitle: string;
  record_kind: "users" | "registrations" | "participants" | "payments" | "drafts";
  summary: LabelCount[] | null;
  subfilters: LabelCount[] | null;
  items: Record<string, any>[];
  total: number;
  page: number;
  limit: number;
}

const SUBFILTER_LABELS: Record<string, string> = {
  all: "All",
  with_reg: "With Registration",
  without_reg: "No Entry Yet",
  solo: "Solo",
  team_2: "Team of 2",
  team_4: "Team of 4",
  yes: "Willing: YES",
  no: "Declined",
  pending: "Pending",
  under_review: "Under Review",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
  eligible: "Payment Eligible",
  expired: "Window Expired",
  active: "Active Drafts",
  working_professional: "Working Professionals",
  freelancer: "Freelancers",
};

const fmtINR = (n: number | string | undefined) =>
  `₹${new Intl.NumberFormat("en-IN").format(Number(n || 0))}`;

const fmtDate = (iso: string | undefined | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

export default function AdminOverviewDetailPage() {
  const params = useParams<{ metric: string }>();
  const router = useRouter();
  const metric = String(params?.metric || "").toLowerCase();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [data, setData] = useState<OverviewDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [subfilter, setSubfilter] = useState("");
  const [sector, setSector] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const sec = sp.get("sector") || "";
      const sub = sp.get("subfilter") || "";
      if (sec) setSector(sec);
      if (sub) setSubfilter(sub);
    }
  }, []);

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
        setErrorMsg((err as Error)?.message || "Unable to verify admin session.");
      });
  }, [router]);

  const loadDetails = useCallback(
    async (nextPage = page, nextSub = subfilter, nextSector = sector, nextSearch = search) => {
      if (!admin || !metric) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        const qs = new URLSearchParams({
          metric,
          page: String(nextPage),
          limit: "25",
        });
        if (nextSub) qs.set("subfilter", nextSub);
        if (nextSector) qs.set("sector", nextSector);
        if (nextSearch.trim()) qs.set("q", nextSearch.trim());

        const res = await apiFetch<OverviewDetailResponse>(`/admin/overview/details?${qs.toString()}`, {
          isAdmin: true,
        });
        setData(res);
        setPage(nextPage);
      } catch (err) {
        setErrorMsg((err as Error)?.message || "Failed to load metric details.");
      } finally {
        setLoading(false);
      }
    },
    [admin, metric, page, subfilter, sector, search]
  );

  useEffect(() => {
    if (admin && metric) {
      void loadDetails(1, subfilter, sector, search);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin, metric, sector]);

  if (!admin && !errorMsg) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex items-center justify-center text-sm text-[#AAB4C8]">
        Loading metric details...
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#080D1B] text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A1022]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#00D4FF]" />
            <div>
              <h1 className="text-base font-bold text-white">
                {data?.title || "Overview Metric Breakdown"}
              </h1>
              <p className="text-xs text-[#AAB4C8]">
                {admin?.full_name} ({admin?.email}) • Role:{" "}
                <strong className="text-[#00D4FF]">{admin?.role}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDetails(page, subfilter, sector, search)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#AAB4C8] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <Link
              href="/admin?tab=overview"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4263FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4263FF]/85"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px] space-y-6">
        {errorMsg ? (
          <div className="glass-panel rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200 space-y-3">
            <p className="font-bold">Unable to display breakdown</p>
            <p>{errorMsg}</p>
            <Link
              href="/admin?tab=overview"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Admin Overview
            </Link>
          </div>
        ) : (
          <>
            {/* Description & Summary Counters */}
            {data && (
              <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-white">{data.title}</h2>
                    <p className="mt-1 text-xs text-[#AAB4C8]">{data.subtitle}</p>
                    {sector && (
                      <p className="mt-1.5 text-xs text-[#00D4FF]">
                        Filtered by Sector: <strong className="uppercase">{sector}</strong>{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setSector("");
                            void loadDetails(1, subfilter, "", search);
                          }}
                          className="ml-2 underline text-[#AAB4C8] hover:text-white"
                        >
                          Clear sector
                        </button>
                      </p>
                    )}
                  </div>
                  {metric === "registered-users" && admin?.role === "super_admin" && (
                    <Link
                      href="/admin?tab=accounts"
                      className="rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-3.5 py-2 text-xs font-bold text-[#00D4FF] hover:bg-[#00D4FF]/25"
                    >
                      Manage in Users &amp; Admins →
                    </Link>
                  )}
                </div>

                {(data.summary || []).length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {data.summary!.map((s) => (
                      <div key={s.label} className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-3.5">
                        <p className="text-[11px] text-[#AAB4C8]">{s.label}</p>
                        <p className="mt-1 text-xl font-extrabold text-white">
                          {s.label.includes("INR") ? fmtINR(s.count) : s.count.toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Subfilters & Search Bar */}
            <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {(data?.subfilters || []).map((sf) => {
                  const active = (subfilter || data?.subfilters?.[0]?.label) === sf.label;
                  return (
                    <button
                      key={sf.label}
                      type="button"
                      onClick={() => {
                        const val = sf.label === "all" && metric !== "registered-users" ? "" : sf.label;
                        setSubfilter(val);
                        setSector("");
                        void loadDetails(1, sf.label, "", search);
                      }}
                      className={`rounded-full px-3 py-1.5 font-semibold capitalize transition ${
                        active || (sf.label === "all" && !subfilter && !sector)
                          ? "bg-[#00D4FF] text-[#080D1B]"
                          : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                      }`}
                    >
                      {SUBFILTER_LABELS[sf.label] || sf.label}
                      {sf.count > 0 ? ` (${sf.count})` : ""}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[240px]">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#AAB4C8]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void loadDetails(1, subfilter, sector, search);
                      }
                    }}
                    placeholder="Search email, name, code, order, college..."
                    className="w-full rounded-xl border border-white/15 bg-[#080D1B] pl-8 pr-3 py-2 text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadDetails(1, subfilter, sector, search)}
                  className="rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Detail Table */}
            <div className="glass-panel overflow-x-auto rounded-2xl">
              {loading ? (
                <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#AAB4C8]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#00D4FF]" /> Loading records...
                </div>
              ) : !data || data.items.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#AAB4C8]">
                  No records found matching this category.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  {data.record_kind === "users" && (
                    <>
                      <thead className="border-b border-white/10 text-[#AAB4C8]">
                        <tr>
                          <th className="p-3.5">Email &amp; Verified</th>
                          <th className="p-3.5">Full Name</th>
                          <th className="p-3.5">Mobile Phone</th>
                          <th className="p-3.5">Entries</th>
                          <th className="p-3.5">Latest Registration</th>
                          <th className="p-3.5">Signed Up</th>
                          {admin?.role === "super_admin" && <th className="p-3.5">Account</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {data.items.map((u) => (
                          <tr key={u.id}>
                            <td className="p-3.5">
                              <div className="font-semibold text-white">{u.email}</div>
                              {u.email_verified && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                                  <CheckCircle2 className="h-3 w-3" /> Verified
                                </span>
                              )}
                            </td>
                            <td className="p-3.5 text-white">{u.full_name || <span className="text-[#7D8AA4]">Not provided yet</span>}</td>
                            <td className="p-3.5 text-[#AAB4C8]">{u.phone || <span className="text-[#7D8AA4]">Not provided yet</span>}</td>
                            <td className="p-3.5">
                              <span className="font-bold text-white">{u.registrations_count}</span>{" "}
                              <span className="text-[#AAB4C8]">({u.paid_count} paid)</span>
                            </td>
                            <td className="p-3.5">
                              {u.latest_code ? (
                                <div>
                                  <span className="font-mono text-[#00D4FF]">{u.latest_code}</span>
                                  <div className="text-[10px] text-[#AAB4C8]">{String(u.latest_status).replaceAll("_", " ")}</div>
                                </div>
                              ) : (
                                <span className="text-amber-300 text-[11px]">No challenge submitted yet</span>
                              )}
                            </td>
                            <td className="p-3.5 text-[#AAB4C8]">{fmtDate(u.created_at)}</td>
                            {admin?.role === "super_admin" && (
                              <td className="p-3.5">
                                <Link
                                  href={`/admin/users/${u.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#00D4FF]/15 px-2.5 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Details
                                </Link>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}

                  {data.record_kind === "registrations" && (
                    <>
                      <thead className="border-b border-white/10 text-[#AAB4C8]">
                        <tr>
                          <th className="p-3.5">Reg Code</th>
                          <th className="p-3.5">Challenge Track</th>
                          <th className="p-3.5">Entry / Team</th>
                          <th className="p-3.5">Participant / Leader Email</th>
                          <th className="p-3.5">Status &amp; Gate</th>
                          <th className="p-3.5">Fee</th>
                          <th className="p-3.5">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {data.items.map((r) => (
                          <tr key={r.id}>
                            <td className="p-3.5 font-mono font-bold text-[#00D4FF]">
                              <div>{r.registration_code}</div>
                              <div className="text-[10px] font-normal text-[#7D8AA4]">{fmtDate(r.created_at)}</div>
                            </td>
                            <td className="p-3.5 max-w-[220px]">
                              <div className="text-[10px] font-bold uppercase text-[#00D4FF]">{r.challenge_sector}</div>
                              <div className="truncate text-white">{r.challenge_title}</div>
                            </td>
                            <td className="p-3.5">
                              <div className="font-semibold text-white">
                                {r.registration_type === "solo" ? "Individual (Solo)" : r.team_name || "Unnamed Group"}
                              </div>
                              <div className="text-[10px] uppercase text-[#AAB4C8]">
                                {String(r.registration_type).replaceAll("_", " ")} ({r.team_size})
                              </div>
                            </td>
                            <td className="p-3.5 text-[#AAB4C8]">{r.team_leader_email}</td>
                            <td className="p-3.5">
                              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                {String(r.registration_status).replaceAll("_", " ")}
                              </span>
                              <div className="mt-1 text-[10px] text-[#AAB4C8]">
                                Willing: {r.willing_to_pay} • Pay: {r.payment_status}
                              </div>
                            </td>
                            <td className="p-3.5 font-bold text-white">{fmtINR(r.fee_inr)}</td>
                            <td className="p-3.5">
                              <Link
                                href={`/admin/registrations/${r.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF]/30 px-2.5 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#4263FF]/50"
                              >
                                <Eye className="h-3.5 w-3.5" /> Details
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}

                  {data.record_kind === "participants" && (
                    <>
                      <thead className="border-b border-white/10 text-[#AAB4C8]">
                        <tr>
                          <th className="p-3.5">Participant</th>
                          <th className="p-3.5">Contact</th>
                          <th className="p-3.5">Institution / Organisation</th>
                          <th className="p-3.5">Location</th>
                          <th className="p-3.5">Entry &amp; Challenge</th>
                          <th className="p-3.5">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {data.items.map((p) => (
                          <tr key={p.id}>
                            <td className="p-3.5">
                              <div className="font-semibold text-white">
                                {p.full_name}
                                {p.is_team_leader && (
                                  <span className="ml-1.5 rounded bg-[#4263FF]/30 px-1.5 py-0.5 text-[9px] font-bold text-[#00D4FF]">
                                    {p.registration_type === "solo" ? "INDIVIDUAL" : "LEADER"}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] capitalize text-[#AAB4C8]">
                                {String(p.participant_category).replaceAll("_", " ")}
                              </div>
                            </td>
                            <td className="p-3.5 text-[#AAB4C8]">
                              <div>{p.email}</div>
                              <div>{p.phone}</div>
                            </td>
                            <td className="p-3.5">
                              {p.college_name ? (
                                <>
                                  <div className="font-medium text-white">{p.college_name}</div>
                                  <div className="text-[10px] text-[#AAB4C8]">
                                    {[p.degree, p.branch, p.college_state].filter(Boolean).join(" • ")}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="font-medium text-white">{p.organisation || "Independent"}</div>
                                  <div className="text-[10px] text-[#AAB4C8]">
                                    {[p.designation, p.industry_domain].filter(Boolean).join(" • ") || "—"}
                                  </div>
                                </>
                              )}
                            </td>
                            <td className="p-3.5 text-[#AAB4C8]">
                              {p.city}, {p.state}
                            </td>
                            <td className="p-3.5">
                              <div className="font-mono text-[#00D4FF]">{p.registration_code}</div>
                              <div className="text-[10px] text-white max-w-[180px] truncate">{p.challenge_title}</div>
                            </td>
                            <td className="p-3.5">
                              <Link
                                href={`/admin/registrations/${p.registration_id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF]/30 px-2.5 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#4263FF]/50"
                              >
                                <Eye className="h-3.5 w-3.5" /> Team
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}

                  {data.record_kind === "payments" && (
                    <>
                      <thead className="border-b border-white/10 text-[#AAB4C8]">
                        <tr>
                          <th className="p-3.5">Order ID / Stage</th>
                          <th className="p-3.5">Challenge Track</th>
                          <th className="p-3.5">Reg Code &amp; Applicant</th>
                          <th className="p-3.5">Amount</th>
                          <th className="p-3.5">Provider / Tx Ref</th>
                          <th className="p-3.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {data.items.map((p) => (
                          <tr key={p.id}>
                            <td className="p-3.5 font-mono text-white">
                              <div>{p.order_id}</div>
                              <span className="inline-block mt-0.5 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#00D4FF]">
                                {p.payment_stage === "SELECTION" ? "ROUND 2 SELECTION" : "ROUND 1 INITIAL"}
                              </span>
                            </td>
                            <td className="p-3.5 max-w-[220px]">
                              <div className="text-[10px] font-bold uppercase text-[#00D4FF]">{p.challenge_sector}</div>
                              <div className="truncate text-white">{p.challenge_title}</div>
                            </td>
                            <td className="p-3.5">
                              <div className="font-mono text-[#00D4FF]">{p.registration_code}</div>
                              <div className="text-[#AAB4C8]">{p.team_leader_email}</div>
                            </td>
                            <td className="p-3.5 font-bold text-white">{fmtINR(p.amount)}</td>
                            <td className="p-3.5 text-[#AAB4C8]">
                              <div>{p.provider} / {p.transaction_id || "—"}</div>
                              <div className="text-[10px]">{fmtDate(p.verified_at || p.created_at)}</div>
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  p.payment_status === "SUCCESS"
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : p.payment_status === "FAILED" || p.payment_status === "REFUNDED"
                                      ? "bg-rose-500/20 text-rose-300"
                                      : "bg-amber-500/20 text-amber-200"
                                }`}
                              >
                                {p.payment_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}

                  {data.record_kind === "drafts" && (
                    <>
                      <thead className="border-b border-white/10 text-[#AAB4C8]">
                        <tr>
                          <th className="p-3.5">Participant Email</th>
                          <th className="p-3.5">Challenge Track</th>
                          <th className="p-3.5">Tier</th>
                          <th className="p-3.5">Step Reached</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5">Last Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {data.items.map((d) => (
                          <tr key={d.id}>
                            <td className="p-3.5 font-semibold text-white">{d.email}</td>
                            <td className="p-3.5">
                              <span className="text-[#00D4FF]">{d.challenge_sector || "Not Selected"}</span>
                              {d.challenge_title ? ` — ${d.challenge_title}` : ""}
                            </td>
                            <td className="p-3.5 uppercase text-[#AAB4C8]">
                              {d.registration_type ? String(d.registration_type).replaceAll("_", " ") : "—"}
                            </td>
                            <td className="p-3.5 font-bold text-white">Step {d.current_step} / 8</td>
                            <td className="p-3.5">
                              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                                {d.status}
                              </span>
                            </td>
                            <td className="p-3.5 text-[#AAB4C8]">{fmtDate(d.updated_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}
                </table>
              )}
            </div>

            {/* Pagination */}
            {data && (
              <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => void loadDetails(page - 1, subfilter, sector, search)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {page} • {data.total} total records
                </span>
                <button
                  type="button"
                  disabled={data.items.length < data.limit}
                  onClick={() => void loadDetails(page + 1, subfilter, sector, search)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
