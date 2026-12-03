"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getApiBaseUrl } from "@/lib/api";
import {
  AdminUser,
  AuditLogRecord,
  Challenge,
  ChallengeCategory,
  ContactInquiry,
  EventConfig,
  NotificationRecord,
  Registration,
  Submission,
} from "@/types";
import {
  AdminChallengesPanel,
  AdminInquiriesPanel,
  AdminOperationsPanel,
  AdminSubmissionsPanel,
} from "@/components/admin/AdminDynamicPanels";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";

interface OverviewData {
  total_registrations: number;
  confirmed_registrations: number;
  pending_registrations: number;
  failed_payments: number;
  solo_registrations: number;
  team2_registrations: number;
  team4_registrations: number;
  verified_revenue_inr: number;
  student_registrations: number;
  working_professionals: number;
  freelancer_registrations: number;
  recent_graduate_registrations: number;
  other_registrations: number;
  challenge_distribution: { label: string; count: number }[] | null;
  state_distribution: { label: string; count: number }[] | null;
  daily_trends: { date: string; total: number; confirmed: number }[] | null;
  funnel: {
    website_visitors: number;
    registration_visits: number;
    registration_started: number;
    registration_completed: number;
    abandoned_drafts: number;
    payment_success_rate: number;
    payment_failure_rate: number;
    conversion_rate: number;
  };
}

interface RegSummary {
  id: string;
  registration_code: string;
  challenge_sector: string;
  registration_type: string;
  team_size: number;
  team_name: string;
  team_leader_email: string;
  leader_name: string;
  leader_state: string;
  total_amount: number;
  registration_status: string;
  payment_status: string;
  created_at: string;
}

interface PaymentRow {
  id: string;
  order_id: string;
  transaction_id: string;
  registration_code: string;
  team_leader_email: string;
  amount: number;
  provider: string;
  payment_status: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<
    "overview" | "registrations" | "payments" | "pricing" | "challenges" | "submissions" | "inquiries" | "operations" | "config"
  >("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [regs, setRegs] = useState<RegSummary[]>([]);
  const [regPage, setRegPage] = useState(1);
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [payPage, setPayPage] = useState(1);
  const [eventCfg, setEventCfg] = useState<EventConfig | null>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [categories, setCategories] = useState<ChallengeCategory[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [filters, setFilters] = useState({ q: "", challenge: "", payment_status: "", type: "" });
  const [reconcileOrder, setReconcileOrder] = useState<string | null>(null);
  const [reconcileForm, setReconcileForm] = useState({ status: "SUCCESS", transaction_id: "", evidence_note: "" });
  const [configMsg, setConfigMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ admin: AdminUser }>("/admin/auth/me", { isAdmin: true })
      .then((res) => {
        setAdmin(res.admin);
        loadOverview();
        loadRegistrations(1);
        loadEventConfig();
        loadChallenges();
        loadCategories();
        loadSubmissions();
        loadInquiries();
        loadOperations();
        if (res.admin.role === "super_admin" || res.admin.role === "finance_manager") {
          loadPayments(1);
        }
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  const loadOverview = () => {
    apiFetch<{ overview: OverviewData }>("/admin/overview", { isAdmin: true })
      .then((r) => setOverview(r.overview))
      .catch(() => {});
  };

  const loadRegistrations = (page = regPage) => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (filters.q) params.set("q", filters.q);
    if (filters.challenge) params.set("challenge", filters.challenge);
    if (filters.payment_status) params.set("payment_status", filters.payment_status);
    if (filters.type) params.set("type", filters.type);

    apiFetch<{ registrations: RegSummary[] }>(`/admin/registrations?${params.toString()}`, { isAdmin: true })
      .then((r) => {
        setRegs(r.registrations || []);
        setRegPage(page);
      })
      .catch(() => {});
  };

  const loadPayments = (page = payPage) => {
    apiFetch<{ payments: PaymentRow[] }>(`/admin/payments?page=${page}`, { isAdmin: true })
      .then((r) => {
        setPayments(r.payments || []);
        setPayPage(page);
      })
      .catch(() => {});
  };

  const loadEventConfig = () => {
    apiFetch<{ event: EventConfig }>("/events/current", { skipRefresh: true })
      .then((r) => setEventCfg(r.event))
      .catch(() => {});
  };

  const loadChallenges = () => {
    apiFetch<{ challenges: Challenge[] }>("/admin/challenges", { isAdmin: true })
      .then((r) => setChallenges(r.challenges || []))
      .catch(() => {});
  };

  const loadCategories = () => {
    apiFetch<{ categories: ChallengeCategory[] }>("/admin/challenge-categories", { isAdmin: true })
      .then((r) => setCategories(r.categories || []))
      .catch(() => {});
  };

  const loadSubmissions = () => {
    apiFetch<{ submissions: Submission[] }>("/admin/submissions", { isAdmin: true })
      .then((r) => setSubmissions(r.submissions || []))
      .catch(() => {});
  };

  const loadInquiries = () => {
    apiFetch<{ inquiries: ContactInquiry[] }>("/admin/inquiries", { isAdmin: true })
      .then((r) => setInquiries(r.inquiries || []))
      .catch(() => {});
  };

  const loadOperations = () => {
    apiFetch<{ notifications: NotificationRecord[] }>("/admin/notifications", { isAdmin: true })
      .then((r) => setNotifications(r.notifications || []))
      .catch(() => {});
    apiFetch<{ audit_logs: AuditLogRecord[] }>("/admin/audit-logs?limit=50", { isAdmin: true })
      .then((r) => setAuditLogs(r.audit_logs || []))
      .catch(() => {});
  };

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileOrder) return;
    await apiFetch(`/admin/payments/${reconcileOrder}/reconcile`, {
      method: "POST",
      isAdmin: true,
      body: JSON.stringify(reconcileForm),
    });
    setReconcileOrder(null);
    setReconcileForm({ status: "SUCCESS", transaction_id: "", evidence_note: "" });
    loadPayments();
    loadOverview();
    loadRegistrations();
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventCfg) return;
    setConfigMsg(null);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-config", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          name: eventCfg.name,
          tagline: eventCfg.tagline,
          description: eventCfg.description,
          is_registration_open: eventCfg.is_registration_open,
          registration_capacity: eventCfg.registration_capacity ? Number(eventCfg.registration_capacity) : null,
          event_start_date: eventCfg.event_start_date || "",
          registration_deadline: eventCfg.registration_deadline || "",
          finale_date: eventCfg.finale_date || "",
          finale_venue: eventCfg.finale_venue || "",
          solo_fee_inr: Number(eventCfg.solo_fee_inr),
          team2_fee_inr: Number(eventCfg.team2_fee_inr),
          team4_fee_inr: Number(eventCfg.team4_fee_inr),
          registration_tiers: eventCfg.registration_tiers || [],
          timeline: eventCfg.timeline || [],
          prize_pool_total_inr: Number(eventCfg.prize_pool_total_inr),
          prize_pool_confirmed: eventCfg.prize_pool_confirmed,
          prizes: eventCfg.prizes || [],
          faqs: eventCfg.faqs || [],
          contact_email: eventCfg.contact_email || "",
          contact_phone: eventCfg.contact_phone || "",
          social_links: eventCfg.social_links || {},
          announcement_banner: eventCfg.announcement_banner || "",
          refund_policy: eventCfg.refund_policy || "",
          terms_version: eventCfg.terms_version || "v1.0",
          privacy_version: eventCfg.privacy_version || "v1.0",
        }),
      });
      setEventCfg(res.event);
      setConfigMsg("Configuration updated and audit-logged.");
    } catch (err) {
      setConfigMsg((err as Error).message || "Update failed.");
    }
  };

  const handleSaveTiers = async () => {
    if (!eventCfg) return;
    setConfigMsg(null);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-tiers", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          registration_tiers: eventCfg.registration_tiers || [],
        }),
      });
      setEventCfg(res.event);
      setConfigMsg("Pricing & Tiers saved via dedicated API and audit-logged.");
    } catch (err) {
      setConfigMsg((err as Error).message || "Failed to update tiers.");
    }
  };

  const handleSavePrizes = async () => {
    if (!eventCfg) return;
    setConfigMsg(null);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-prizes", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          prizes: eventCfg.prizes || [],
          prize_pool_total_inr: Number(eventCfg.prize_pool_total_inr),
          prize_pool_confirmed: eventCfg.prize_pool_confirmed,
        }),
      });
      setEventCfg(res.event);
      setConfigMsg("Prizes saved via dedicated API and audit-logged.");
    } catch (err) {
      setConfigMsg((err as Error).message || "Failed to update prizes.");
    }
  };

  const handleSaveTimeline = async () => {
    if (!eventCfg) return;
    setConfigMsg(null);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-timeline", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          timeline: eventCfg.timeline || [],
        }),
      });
      setEventCfg(res.event);
      setConfigMsg("Timeline saved via dedicated API and audit-logged.");
    } catch (err) {
      setConfigMsg((err as Error).message || "Failed to update timeline.");
    }
  };

  const adminLogout = async () => {
    await apiFetch("/admin/auth/logout", { method: "POST", isAdmin: true, skipRefresh: true }).catch(() => {});
    router.replace("/admin/login");
  };

  if (!admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080D1B] text-sm text-[#AAB4C8]">
        Verifying admin session...
      </div>
    );
  }

  const canFinance = admin.role === "super_admin" || admin.role === "finance_manager";
  const canConfig = admin.role === "super_admin" || admin.role === "event_manager";
  const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <header className="border-b border-white/10 bg-[#0A1022]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#00D4FF]" />
            <div>
              <h1 className="text-base font-bold text-white">PMRG Code for Society — Admin Console</h1>
              <p className="text-xs text-[#AAB4C8]">
                {admin.full_name} ({admin.email}) • Role: <strong className="text-[#00D4FF]">{admin.role}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "overview", label: "Overview", icon: BarChart3, show: true },
              { id: "registrations", label: "Registrations", icon: FileSpreadsheet, show: true },
              { id: "payments", label: "Payments", icon: Wallet, show: canFinance },
              { id: "pricing", label: "Pricing & Tiers", icon: Wallet, show: canConfig || canFinance },
              { id: "challenges", label: "Challenges", icon: Layers, show: true },
              { id: "submissions", label: "Submissions", icon: Award, show: true },
              { id: "inquiries", label: "Inquiries", icon: MessageSquare, show: true },
              { id: "operations", label: "Notifications & Logs", icon: Mail, show: true },
              { id: "config", label: "Event Config", icon: Settings, show: canConfig },
            ]
              .filter((t) => t.show)
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                    tab === t.id ? "bg-[#4263FF] text-white" : "bg-white/5 text-[#AAB4C8] hover:text-white"
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              ))}
            <button
              onClick={adminLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#AAB4C8] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* OVERVIEW TAB */}
        {tab === "overview" && overview && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Registrations", val: overview.total_registrations },
                { label: "Confirmed Registrations", val: overview.confirmed_registrations },
                { label: "Pending / In-Progress", val: overview.pending_registrations },
                { label: "Verified Revenue", val: `₹${fmt(overview.verified_revenue_inr)}` },
                { label: "Solo / Team 2 / Team 4", val: `${overview.solo_registrations} / ${overview.team2_registrations} / ${overview.team4_registrations}` },
                { label: "College Students", val: overview.student_registrations },
                { label: "Professionals / Freelancers", val: `${overview.working_professionals} / ${overview.freelancer_registrations}` },
                { label: "Conversion Rate", val: `${overview.funnel.conversion_rate.toFixed(1)}%` },
              ].map((kpi) => (
                <div key={kpi.label} className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-[#AAB4C8]">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-extrabold text-white">{kpi.val}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-base font-bold text-white">Challenge Distribution</h2>
                <div className="mt-4 space-y-3">
                  {(overview.challenge_distribution || []).map((c) => {
                    const max = Math.max(...(overview.challenge_distribution || []).map((x) => x.count), 1);
                    return (
                      <div key={c.label}>
                        <div className="flex justify-between text-xs text-[#AAB4C8]">
                          <span>{c.label}</span>
                          <span className="font-bold text-white">{c.count}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-white/10">
                          <div
                            className="h-2 rounded-full bg-gradient-to-r from-[#4263FF] to-[#00D4FF]"
                            style={{ width: `${(c.count / max) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-base font-bold text-white">Registration Funnel & Payment Health</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white/5 p-3">
                    <p className="text-[#AAB4C8]">Website Visitors</p>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.website_visitors}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3">
                    <p className="text-[#AAB4C8]">Registration Started</p>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.registration_started}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3">
                    <p className="text-[#AAB4C8]">Abandoned Drafts</p>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.abandoned_drafts}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3">
                    <p className="text-[#AAB4C8]">Payment Success Rate</p>
                    <p className="mt-1 text-lg font-bold text-emerald-400">
                      {overview.funnel.payment_success_rate.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REGISTRATIONS TAB */}
        {tab === "registrations" && (
          <div className="space-y-6">
            <div className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#AAB4C8]" />
                <input
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Search Registration ID, name, or email..."
                  className="w-full rounded-xl border border-white/15 bg-[#080D1B] pl-9 pr-3 py-2 text-xs text-white"
                />
              </div>
              <select
                value={filters.challenge}
                onChange={(e) => setFilters({ ...filters, challenge: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Challenges</option>
                <option value="medicine">Medicine</option>
                <option value="water">Water</option>
                <option value="reading">Reading</option>
                <option value="fraud">Fraud</option>
              </select>
              <select
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Types</option>
                <option value="solo">Solo</option>
                <option value="team_2">Team of 2</option>
                <option value="team_4">Team of 4</option>
              </select>
              <select
                value={filters.payment_status}
                onChange={(e) => setFilters({ ...filters, payment_status: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Payment Status</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="CREATED">CREATED</option>
              </select>
              <button
                onClick={() => loadRegistrations(1)}
                className="rounded-xl bg-[#4263FF] px-4 py-2 text-xs font-bold text-white"
              >
                Apply Filters
              </button>
              <a
                href={`${getApiBaseUrl()}/admin/registrations/export`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2 text-xs font-bold text-[#00D4FF]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>

            <div className="glass-panel overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#AAB4C8]">
                  <tr>
                    <th className="p-3.5">Reg ID</th>
                    <th className="p-3.5">Team / Leader</th>
                    <th className="p-3.5">Challenge</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Fee</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {regs.map((r) => (
                    <tr key={r.id} className="hover:bg-white/5">
                      <td className="p-3.5 font-mono font-bold text-[#00D4FF]">{r.registration_code}</td>
                      <td className="p-3.5">
                        <p className="font-semibold text-white">{r.team_name || r.leader_name}</p>
                        <p className="text-[#AAB4C8]">{r.team_leader_email} • {r.leader_state}</p>
                      </td>
                      <td className="p-3.5">{r.challenge_sector}</td>
                      <td className="p-3.5 uppercase">{r.registration_type}</td>
                      <td className="p-3.5">₹{r.total_amount}</td>
                      <td className="p-3.5">
                        <span className="rounded bg-white/10 px-2 py-0.5 font-semibold">
                          {r.registration_status} / {r.payment_status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <button
                          onClick={() =>
                            apiFetch<{ registration: Registration }>(`/admin/registrations/${r.id}`, {
                              isAdmin: true,
                            }).then((res) => setSelectedReg(res.registration))
                          }
                          className="text-[#00D4FF] hover:underline"
                        >
                          View Team
                        </button>
                      </td>
                    </tr>
                  ))}
                  {regs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[#AAB4C8]">
                        No matching registrations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
              <button
                type="button"
                disabled={payPage <= 1}
                onClick={() => loadPayments(payPage - 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <span>Page {payPage}</span>
              <button
                type="button"
                disabled={payments.length < 25}
                onClick={() => loadPayments(payPage + 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>

            {selectedReg && (
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex justify-between">
                  <h3 className="text-base font-bold text-white">
                    Team Details — {selectedReg.registration_code} ({selectedReg.team_name})
                  </h3>
                  <button onClick={() => setSelectedReg(null)} className="text-xs text-[#AAB4C8]">
                    Close
                  </button>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
                  {(selectedReg.participants || []).map((p, i) => (
                    <div key={i} className="rounded-xl border border-white/10 bg-[#080D1B] p-3">
                      <p className="font-bold text-white">
                        {p.full_name} {p.is_team_leader ? "(Leader)" : ""}
                      </p>
                      <p className="text-[#AAB4C8]">{p.email} • {p.phone}</p>
                      <p className="text-[#AAB4C8]">{p.participant_category} • {p.city}, {p.state}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
              <button
                type="button"
                disabled={regPage <= 1}
                onClick={() => loadRegistrations(regPage - 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <span>Page {regPage}</span>
              <button
                type="button"
                disabled={regs.length < 25}
                onClick={() => loadRegistrations(regPage + 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* PAYMENTS TAB */}
        {tab === "payments" && canFinance && (
          <div className="space-y-6">
            <div className="glass-panel overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#AAB4C8]">
                  <tr>
                    <th className="p-3.5">Order ID</th>
                    <th className="p-3.5">Reg Code</th>
                    <th className="p-3.5">Leader Email</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Provider / Tx Ref</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Reconcile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-mono text-white">{p.order_id}</td>
                      <td className="p-3.5 font-mono text-[#00D4FF]">{p.registration_code}</td>
                      <td className="p-3.5 text-[#AAB4C8]">{p.team_leader_email}</td>
                      <td className="p-3.5">₹{p.amount}</td>
                      <td className="p-3.5">{p.provider} / {p.transaction_id || "-"}</td>
                      <td className="p-3.5 font-bold">{p.payment_status}</td>
                      <td className="p-3.5">
                        {p.payment_status !== "SUCCESS" && (
                          <button
                            onClick={() => setReconcileOrder(p.order_id)}
                            className="rounded bg-[#4263FF]/30 px-2.5 py-1 text-[#00D4FF] hover:bg-[#4263FF]/50"
                          >
                            Reconcile
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
              <button
                type="button"
                disabled={payPage <= 1}
                onClick={() => loadPayments(payPage - 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <span>Page {payPage}</span>
              <button
                type="button"
                disabled={payments.length < 25}
                onClick={() => loadPayments(payPage + 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>

            {reconcileOrder && (
              <form onSubmit={handleReconcile} className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white">
                  Manual Payment Reconciliation ({reconcileOrder})
                </h3>
                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <select
                    value={reconcileForm.status}
                    onChange={(e) => setReconcileForm({ ...reconcileForm, status: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  >
                    <option value="SUCCESS">SUCCESS</option>
                    <option value="FAILED">FAILED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                  <input
                    required
                    placeholder="Verified Bank/Gateway Tx Ref"
                    value={reconcileForm.transaction_id}
                    onChange={(e) => setReconcileForm({ ...reconcileForm, transaction_id: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                  <input
                    required
                    placeholder="Audit Evidence Note (required)"
                    value={reconcileForm.evidence_note}
                    onChange={(e) => setReconcileForm({ ...reconcileForm, evidence_note: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="rounded-xl bg-[#00D4FF] px-5 py-2 text-xs font-bold text-[#080D1B]">
                    Confirm Audit-Logged Reconciliation
                  </button>
                  <button type="button" onClick={() => setReconcileOrder(null)} className="text-xs text-[#AAB4C8]">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* CHALLENGES TAB */}
        {tab === "challenges" && (
          <AdminChallengesPanel
            challenges={challenges}
            categories={categories}
            canEdit={canConfig}
            onRefresh={loadChallenges}
            onRefreshCategories={loadCategories}
          />
        )}

        {/* SUBMISSIONS & JUDGING TAB */}
        {tab === "submissions" && (
          <AdminSubmissionsPanel
            submissions={submissions}
            canReview={canConfig}
            onRefresh={loadSubmissions}
          />
        )}

        {/* INQUIRIES TAB */}
        {tab === "inquiries" && (
          <AdminInquiriesPanel
            inquiries={inquiries}
            canEdit={canConfig}
            onRefresh={loadInquiries}
          />
        )}

        {/* NOTIFICATIONS & AUDIT LOGS TAB */}
        {tab === "operations" && (
          <AdminOperationsPanel
            notifications={notifications}
            auditLogs={auditLogs}
            canSend={canConfig}
            onRefresh={loadOperations}
          />
        )}

        {/* PRICING & TIERS TAB (Dedicated Finance/Event API) */}
        {tab === "pricing" && (canConfig || canFinance) && eventCfg && (
          <div className="space-y-6">
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">Registration Tiers & Split Pricing</h2>
                  <p className="text-xs text-[#AAB4C8]">
                    Dedicated API (<code className="text-[#00D4FF]">PUT /admin/event-tiers</code>): Set Initial Fee to{" "}
                    <strong>0</strong> for free Round 1 registration, plus Selection Fee paid after shortlisting.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEventCfg({
                        ...eventCfg,
                        registration_tiers: [
                          ...(eventCfg.registration_tiers || []),
                          {
                            code: `tier_${(eventCfg.registration_tiers?.length || 0) + 1}`,
                            label: "New Tier",
                            team_size: 3,
                            fee_inr: 1500,
                            initial_fee_inr: 0,
                            selection_fee_inr: 1500,
                            description: "3 Members",
                            is_active: true,
                            sort_order: (eventCfg.registration_tiers?.length || 0) + 1,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-[#00D4FF]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Tier
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveTiers()}
                    className="rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2 text-xs font-bold text-white"
                  >
                    Save Pricing & Tiers
                  </button>
                </div>
              </div>

              {configMsg && (
                <div className="rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-4 py-2.5 text-xs text-cyan-200">
                  {configMsg}
                </div>
              )}

              <div className="space-y-3 text-xs">
                {(eventCfg.registration_tiers || []).map((tier, idx) => (
                  <div key={idx} className="grid gap-3 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3.5 sm:grid-cols-7">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Tier Code</label>
                      <input
                        value={tier.code}
                        onChange={(e) => {
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, code: e.target.value };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Label</label>
                      <input
                        value={tier.label}
                        onChange={(e) => {
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, label: e.target.value };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Team Size</label>
                      <input
                        type="number"
                        min={1}
                        value={tier.team_size}
                        onChange={(e) => {
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, team_size: Number(e.target.value) };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Initial Fee (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={tier.initial_fee_inr ?? tier.fee_inr}
                        onChange={(e) => {
                          const initFee = Number(e.target.value);
                          const selFee = tier.selection_fee_inr ?? 0;
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, initial_fee_inr: initFee, fee_inr: initFee + selFee };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Selection Fee (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={tier.selection_fee_inr ?? 0}
                        onChange={(e) => {
                          const selFee = Number(e.target.value);
                          const initFee = tier.initial_fee_inr ?? tier.fee_inr;
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, selection_fee_inr: selFee, fee_inr: initFee + selFee };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">
                        Description (Total: ₹{(tier.initial_fee_inr ?? tier.fee_inr) + (tier.selection_fee_inr ?? 0)})
                      </label>
                      <input
                        value={tier.description}
                        onChange={(e) => {
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, description: e.target.value };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-2 pb-1">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={tier.is_active}
                          onChange={(e) => {
                            const next = [...(eventCfg.registration_tiers || [])];
                            next[idx] = { ...tier, is_active: e.target.checked };
                            setEventCfg({ ...eventCfg, registration_tiers: next });
                          }}
                        />
                        <span>Active</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setEventCfg({
                            ...eventCfg,
                            registration_tiers: (eventCfg.registration_tiers || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-300 hover:text-rose-200"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">Winner Prize Pool</h2>
                  <p className="text-xs text-[#AAB4C8]">
                    Dedicated API (<code className="text-[#00D4FF]">PUT /admin/event-prizes</code>)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSavePrizes()}
                  className="rounded-lg bg-[#4263FF] px-4 py-2 text-xs font-bold text-white"
                >
                  Save Prizes
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <label className="mb-1 block text-[#AAB4C8]">Total Prize Pool (INR)</label>
                  <input
                    type="number"
                    value={eventCfg.prize_pool_total_inr}
                    onChange={(e) => setEventCfg({ ...eventCfg, prize_pool_total_inr: Number(e.target.value) })}
                    className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVENT CONFIG TAB */}
        {tab === "config" && canConfig && eventCfg && (
          <form onSubmit={handleSaveConfig} className="glass-panel rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white">Event Configuration</h2>
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label className="text-[#AAB4C8]">Event Name</label>
                <input
                  type="text"
                  value={eventCfg.name}
                  onChange={(e) => setEventCfg({ ...eventCfg, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Tagline</label>
                <input
                  type="text"
                  value={eventCfg.tagline}
                  onChange={(e) => setEventCfg({ ...eventCfg, tagline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 text-xs">
              <div>
                <label className="text-[#AAB4C8]">Total Prize Pool (INR)</label>
                <input
                  type="number"
                  value={eventCfg.prize_pool_total_inr}
                  onChange={(e) => setEventCfg({ ...eventCfg, prize_pool_total_inr: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Registration Capacity (blank = unlimited)</label>
                <input
                  type="number"
                  value={eventCfg.registration_capacity ?? ""}
                  onChange={(e) =>
                    setEventCfg({
                      ...eventCfg,
                      registration_capacity: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Finale Venue</label>
                <input
                  type="text"
                  value={eventCfg.finale_venue || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, finale_venue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Event Start Date (ISO / YYYY-MM-DDTHH:MM:SSZ)</label>
                <input
                  type="text"
                  placeholder="2026-12-15T00:00:00Z"
                  value={eventCfg.event_start_date || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, event_start_date: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Registration Deadline (ISO)</label>
                <input
                  type="text"
                  placeholder="2026-12-10T23:59:59Z"
                  value={eventCfg.registration_deadline || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, registration_deadline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Finale Date (ISO)</label>
                <input
                  type="text"
                  placeholder="2027-01-15T10:00:00Z"
                  value={eventCfg.finale_date || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, finale_date: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Official Contact Email</label>
                <input
                  type="email"
                  value={eventCfg.contact_email || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, contact_email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Official Contact Phone</label>
                <input
                  type="text"
                  value={eventCfg.contact_phone || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, contact_phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[#AAB4C8]">Terms Ver</label>
                  <input
                    type="text"
                    value={eventCfg.terms_version}
                    onChange={(e) => setEventCfg({ ...eventCfg, terms_version: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-[#AAB4C8]">Privacy Ver</label>
                  <input
                    type="text"
                    value={eventCfg.privacy_version}
                    onChange={(e) => setEventCfg({ ...eventCfg, privacy_version: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Registration Tiers */}
            <div className="space-y-3 border-t border-white/10 pt-5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Registration Tiers & Pricing</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEventCfg({
                      ...eventCfg,
                      registration_tiers: [
                        ...(eventCfg.registration_tiers || []),
                        {
                          code: `tier_${(eventCfg.registration_tiers?.length || 0) + 1}`,
                          label: "New Tier",
                          team_size: 3,
                          fee_inr: 1799,
                          initial_fee_inr: 299,
                          selection_fee_inr: 1500,
                          description: "3 Members",
                          is_active: true,
                          sort_order: (eventCfg.registration_tiers?.length || 0) + 1,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-[#00D4FF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Tier
                </button>
              </div>
              {(eventCfg.registration_tiers || []).map((tier, idx) => (
                <div key={idx} className="grid gap-3 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3.5 sm:grid-cols-7">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Tier Code</label>
                    <input
                      value={tier.code}
                      onChange={(e) => {
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, code: e.target.value };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="team_3"
                      className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Label</label>
                    <input
                      value={tier.label}
                      onChange={(e) => {
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, label: e.target.value };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="Team of 3"
                      className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Team Size</label>
                    <input
                      type="number"
                      min={1}
                      value={tier.team_size}
                      onChange={(e) => {
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, team_size: Number(e.target.value) };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="Size"
                      className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Initial Fee (₹)</label>
                    <input
                      type="number"
                      min={0}
                      title="Initial Upfront Fee (INR) — set 0 for free Round 1"
                      value={tier.initial_fee_inr ?? tier.fee_inr}
                      onChange={(e) => {
                        const initFee = Number(e.target.value);
                        const selFee = tier.selection_fee_inr ?? 0;
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, initial_fee_inr: initFee, fee_inr: initFee + selFee };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="0"
                      className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Selection Fee (₹)</label>
                    <input
                      type="number"
                      min={0}
                      title="Remaining Fee After Round 1 Selection (INR)"
                      value={tier.selection_fee_inr ?? 0}
                      onChange={(e) => {
                        const selFee = Number(e.target.value);
                        const initFee = tier.initial_fee_inr ?? tier.fee_inr;
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, selection_fee_inr: selFee, fee_inr: initFee + selFee };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="1500"
                      className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">
                      Description (Total: ₹{(tier.initial_fee_inr ?? tier.fee_inr) + (tier.selection_fee_inr ?? 0)})
                    </label>
                    <input
                      value={tier.description}
                      onChange={(e) => {
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = { ...tier, description: e.target.value };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="Description"
                      className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2 pb-1">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={tier.is_active}
                        onChange={(e) => {
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = { ...tier, is_active: e.target.checked };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEventCfg({
                          ...eventCfg,
                          registration_tiers: (eventCfg.registration_tiers || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Dynamic Prize Tiers */}
            <div className="space-y-3 border-t border-white/10 pt-5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Winner Prize Tiers</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEventCfg({
                      ...eventCfg,
                      prizes: [
                        ...(eventCfg.prizes || []),
                        { rank: (eventCfg.prizes?.length || 0) + 1, title: "Special Award", amount_inr: 5000, status: "proposed" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-[#00D4FF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Prize
                </button>
              </div>
              {(eventCfg.prizes || []).map((pr, idx) => (
                <div key={idx} className="grid gap-2 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3 sm:grid-cols-5">
                  <input
                    type="number"
                    value={pr.rank}
                    onChange={(e) => {
                      const next = [...(eventCfg.prizes || [])];
                      next[idx] = { ...pr, rank: Number(e.target.value) };
                      setEventCfg({ ...eventCfg, prizes: next });
                    }}
                    placeholder="Rank"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <input
                    value={pr.title}
                    onChange={(e) => {
                      const next = [...(eventCfg.prizes || [])];
                      next[idx] = { ...pr, title: e.target.value };
                      setEventCfg({ ...eventCfg, prizes: next });
                    }}
                    placeholder="Title"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2"
                  />
                  <input
                    type="number"
                    value={pr.amount_inr}
                    onChange={(e) => {
                      const next = [...(eventCfg.prizes || [])];
                      next[idx] = { ...pr, amount_inr: Number(e.target.value) };
                      setEventCfg({ ...eventCfg, prizes: next });
                    }}
                    placeholder="Amount (INR)"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={pr.status}
                      onChange={(e) => {
                        const next = [...(eventCfg.prizes || [])];
                        next[idx] = { ...pr, status: e.target.value };
                        setEventCfg({ ...eventCfg, prizes: next });
                      }}
                      className="rounded-lg border border-white/15 bg-[#0E162B] px-2 py-1.5 text-white"
                    >
                      <option value="proposed">proposed</option>
                      <option value="confirmed">confirmed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setEventCfg({
                          ...eventCfg,
                          prizes: (eventCfg.prizes || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Dynamic FAQs */}
            <div className="space-y-3 border-t border-white/10 pt-5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">FAQs ({(eventCfg.faqs || []).length})</h3>
                <button
                  type="button"
                  onClick={() =>
                    setEventCfg({
                      ...eventCfg,
                      faqs: [...(eventCfg.faqs || []), { q: "New Question?", a: "Answer details." }],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-[#00D4FF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </button>
              </div>
              {(eventCfg.faqs || []).map((faq, idx) => (
                <div key={idx} className="grid gap-2 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3 sm:grid-cols-12">
                  <input
                    value={faq.q}
                    onChange={(e) => {
                      const next = [...(eventCfg.faqs || [])];
                      next[idx] = { ...faq, q: e.target.value };
                      setEventCfg({ ...eventCfg, faqs: next });
                    }}
                    placeholder="Question"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-5"
                  />
                  <input
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...(eventCfg.faqs || [])];
                      next[idx] = { ...faq, a: e.target.value };
                      setEventCfg({ ...eventCfg, faqs: next });
                    }}
                    placeholder="Answer"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-6"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEventCfg({
                        ...eventCfg,
                        faqs: (eventCfg.faqs || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-300 sm:col-span-1 flex items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Dynamic Event Timeline / Rounds */}
            <div className="space-y-3 border-t border-white/10 pt-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">Event Timeline / Rounds ({(eventCfg.timeline || []).length})</h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEventCfg({
                        ...eventCfg,
                        timeline: [
                          ...(eventCfg.timeline || []),
                          { stage: `Round ${(eventCfg.timeline?.length || 0) + 1}`, title: "New Stage", window: "TBD", description: "Stage description." },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-[#00D4FF]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Stage
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveTimeline()}
                    className="rounded-lg bg-[#4263FF] px-3 py-1.5 font-bold text-white"
                  >
                    Save Timeline
                  </button>
                </div>
              </div>
              {(eventCfg.timeline || []).map((st, idx) => (
                <div key={idx} className="grid gap-2 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3 sm:grid-cols-12">
                  <input
                    value={st.stage}
                    onChange={(e) => {
                      const next = [...(eventCfg.timeline || [])];
                      next[idx] = { ...st, stage: e.target.value };
                      setEventCfg({ ...eventCfg, timeline: next });
                    }}
                    placeholder="Stage"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2"
                  />
                  <input
                    value={st.title}
                    onChange={(e) => {
                      const next = [...(eventCfg.timeline || [])];
                      next[idx] = { ...st, title: e.target.value };
                      setEventCfg({ ...eventCfg, timeline: next });
                    }}
                    placeholder="Title"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-3"
                  />
                  <input
                    value={st.window}
                    onChange={(e) => {
                      const next = [...(eventCfg.timeline || [])];
                      next[idx] = { ...st, window: e.target.value };
                      setEventCfg({ ...eventCfg, timeline: next });
                    }}
                    placeholder="Window"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2"
                  />
                  <input
                    value={st.description}
                    onChange={(e) => {
                      const next = [...(eventCfg.timeline || [])];
                      next[idx] = { ...st, description: e.target.value };
                      setEventCfg({ ...eventCfg, timeline: next });
                    }}
                    placeholder="Description"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-4"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEventCfg({
                        ...eventCfg,
                        timeline: (eventCfg.timeline || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-300 sm:col-span-1 flex items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-4 text-xs border-t border-white/10 pt-5">
              {["linkedin", "github", "twitter", "website"].map((key) => (
                <div key={key}>
                  <label className="capitalize text-[#AAB4C8]">{key} URL</label>
                  <input
                    type="url"
                    placeholder={`https://${key}.com/...`}
                    value={eventCfg.social_links?.[key] || ""}
                    onChange={(e) =>
                      setEventCfg({
                        ...eventCfg,
                        social_links: { ...(eventCfg.social_links || {}), [key]: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-xs border-t border-white/10 pt-5">
              <div>
                <label className="text-[#AAB4C8]">Announcement Banner</label>
                <input
                  type="text"
                  value={eventCfg.announcement_banner || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, announcement_banner: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[#AAB4C8]">Refund Policy</label>
                <input
                  type="text"
                  value={eventCfg.refund_policy || ""}
                  onChange={(e) => setEventCfg({ ...eventCfg, refund_policy: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={eventCfg.is_registration_open}
                  onChange={(e) => setEventCfg({ ...eventCfg, is_registration_open: e.target.checked })}
                />
                <span>Registration Open</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={eventCfg.prize_pool_confirmed}
                  onChange={(e) => setEventCfg({ ...eventCfg, prize_pool_confirmed: e.target.checked })}
                />
                <span>Prize Pool Officially Confirmed</span>
              </label>
            </div>

            {configMsg && (
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{configMsg}</span>
              </div>
            )}

            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-2.5 text-xs font-bold text-white">
              Save Event Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
