"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getApiBaseUrl } from "@/lib/api";
import { calcGSTPreview } from "@/services/eventService";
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
import { AdminAccountsPanel } from "@/components/admin/AdminAccountsPanel";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Layers,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  Wallet,
  X,
} from "lucide-react";

interface OverviewData {
  total_registrations: number;
  confirmed_registrations: number;
  pending_registrations: number;
  under_review_count: number;
  payment_eligible_count: number;
  payment_expired_count: number;
  waitlisted_count: number;
  rejected_count: number;
  willing_yes_count: number;
  willing_no_count: number;
  willing_pending_count: number;
  projected_initial_revenue_inr: number;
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
  challenge_slug: string;
  challenge_sector: string;
  registration_type: string;
  team_size: number;
  team_name: string;
  team_leader_email: string;
  leader_name: string;
  leader_state: string;
  total_amount: number;
  gst_rate_percent?: number;
  initial_base_fee_inr?: number;
  initial_gst_inr?: number;
  initial_fee_inr: number;
  selection_fee_inr: number;
  registration_status: string;
  payment_status: string;
  intent_score: number;
  payment_readiness: string;
  fee_commitment_accepted: boolean;
  willing_to_pay: string;
  willingness_note: string;
  willingness_requested_at?: string | null;
  payment_unlocked: boolean;
  payment_due_at?: string | null;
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
    "overview" | "registrations" | "payments" | "pricing" | "challenges" | "submissions" | "inquiries" | "operations" | "accounts" | "config"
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

  const [filters, setFilters] = useState({
    q: "",
    challenge: "",
    payment_status: "",
    type: "",
    registration_status: "",
    willing_to_pay: "",
    sort: "",
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [gateBusy, setGateBusy] = useState(false);
  const [gateMsg, setGateMsg] = useState<string | null>(null);
  const [deadlineModal, setDeadlineModal] = useState<{
    mode: "single" | "bulk";
    regId?: string;
    regCode?: string;
    action: "enable_payment" | "extend_deadline";
    count?: number;
  } | null>(null);
  const [deadlinePreset, setDeadlinePreset] = useState<"24h" | "48h" | "72h" | "7d" | "custom">("72h");
  const [deadlineCustom, setDeadlineCustom] = useState(() => {
    const d = new Date(Date.now() + 72 * 3600 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [deadlineNote, setDeadlineNote] = useState("");
  const [deadlineSendEmail, setDeadlineSendEmail] = useState(true);
  const [reconcileOrder, setReconcileOrder] = useState<string | null>(null);
  const [reconcileForm, setReconcileForm] = useState({ status: "SUCCESS", transaction_id: "", evidence_note: "" });
  const [reconcileErrors, setReconcileErrors] = useState<{ transaction_id?: string; evidence_note?: string; api?: string }>({});
  const [configMsg, setConfigMsg] = useState<string | null>(null);
  const [configErrors, setConfigErrors] = useState<Record<string, string>>({});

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

  // Live background sync (30s interval + 5s-debounced focus/visibility refresh)
  const lastAdminSyncRef = useRef<number>(0);
  useEffect(() => {
    if (!admin) return;
    const syncAll = () => {
      loadOverview();
      loadRegistrations();
      loadSubmissions();
      loadInquiries();
      if (admin.role === "super_admin" || admin.role === "finance_manager") {
        loadPayments();
      }
    };
    const refreshLive = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastAdminSyncRef.current < 5000) return;
      lastAdminSyncRef.current = now;
      syncAll();
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        lastAdminSyncRef.current = Date.now();
        syncAll();
      }
    }, 30000);
    window.addEventListener("focus", refreshLive);
    document.addEventListener("visibilitychange", refreshLive);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshLive);
      document.removeEventListener("visibilitychange", refreshLive);
    };
  }, [admin?.id]);

  const loadOverview = () => {
    apiFetch<{ overview: OverviewData }>("/admin/overview", { isAdmin: true })
      .then((r) => setOverview(r.overview))
      .catch(() => {});
  };

  const buildFilterQuery = (page?: number) => {
    const params = new URLSearchParams();
    if (page !== undefined) params.set("page", String(page));
    if (filters.q) params.set("q", filters.q);
    if (filters.challenge) params.set("challenge", filters.challenge);
    if (filters.payment_status) params.set("payment_status", filters.payment_status);
    if (filters.type) params.set("type", filters.type);
    if (filters.registration_status) params.set("registration_status", filters.registration_status);
    if (filters.willing_to_pay) params.set("willing_to_pay", filters.willing_to_pay);
    if (filters.sort) params.set("sort", filters.sort);
    return params.toString();
  };

  const loadRegistrations = (page = regPage) => {
    apiFetch<{ registrations: RegSummary[] }>(`/admin/registrations?${buildFilterQuery(page)}`, { isAdmin: true })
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
    const errs: { transaction_id?: string; evidence_note?: string } = {};
    if (reconcileForm.transaction_id.trim().length < 3) {
      errs.transaction_id = "Transaction / Bank reference must be at least 3 characters.";
    }
    if (reconcileForm.evidence_note.trim().length < 5) {
      errs.evidence_note = "Audit evidence note must be at least 5 characters.";
    }
    if (Object.keys(errs).length > 0) {
      setReconcileErrors(errs);
      return;
    }
    setReconcileErrors({});
    try {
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
    } catch (err) {
      setReconcileErrors({ api: (err as Error).message || "Reconciliation failed." });
    }
  };

  const validateEventConfig = () => {
    if (!eventCfg) return false;
    const errs: Record<string, string> = {};
    if ((eventCfg.name || "").trim().length < 3 || (eventCfg.name || "").trim().length > 150) {
      errs.name = "Event name must be 3–150 characters.";
    }
    if ((eventCfg.tagline || "").trim().length < 3 || (eventCfg.tagline || "").trim().length > 200) {
      errs.tagline = "Tagline must be 3–200 characters.";
    }
    if (Number(eventCfg.prize_pool_total_inr) < 0) {
      errs.prize_pool_total_inr = "Prize pool cannot be negative.";
    }
    if (eventCfg.registration_capacity !== null && eventCfg.registration_capacity !== undefined && Number(eventCfg.registration_capacity) <= 0) {
      errs.registration_capacity = "Capacity must be at least 1 (or leave blank for unlimited).";
    }
    const isoFields: Array<[keyof EventConfig, string]> = [
      ["event_start_date", "Event Start Date"],
      ["registration_deadline", "Registration Deadline"],
      ["finale_date", "Finale Date"],
    ];
    for (const [k, label] of isoFields) {
      const val = String(eventCfg[k] || "").trim();
      if (val && Number.isNaN(Date.parse(val))) {
        errs[k] = `${label} must be a valid ISO date (e.g. 2026-12-15T10:00:00Z).`;
      }
    }
    if (eventCfg.contact_email && eventCfg.contact_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eventCfg.contact_email.trim())) {
      errs.contact_email = "Enter a valid contact email address.";
    }
    if (eventCfg.contact_phone && eventCfg.contact_phone.trim() && (eventCfg.contact_phone.trim().length < 7 || eventCfg.contact_phone.trim().length > 30)) {
      errs.contact_phone = "Contact phone must be 7–30 characters.";
    }
    setConfigErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventCfg) return;
    setConfigMsg(null);
    if (!validateEventConfig()) {
      setConfigMsg("Please fix the highlighted configuration fields.");
      return;
    }
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-config", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          name: eventCfg.name,
          tagline: eventCfg.tagline,
          description: eventCfg.description,
          is_registration_open: eventCfg.is_registration_open,
          payment_approval_required: eventCfg.payment_approval_required ?? true,
          registration_capacity: eventCfg.registration_capacity ? Number(eventCfg.registration_capacity) : null,
          event_start_date: eventCfg.event_start_date || "",
          registration_deadline: eventCfg.registration_deadline || "",
          finale_date: eventCfg.finale_date || "",
          finale_venue: eventCfg.finale_venue || "",
          solo_fee_inr: Number(eventCfg.solo_fee_inr),
          team2_fee_inr: Number(eventCfg.team2_fee_inr),
          team4_fee_inr: Number(eventCfg.team4_fee_inr),
          gst_rate_percent: Number(eventCfg.gst_rate_percent ?? 18),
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
          gst_rate_percent: Number(eventCfg.gst_rate_percent ?? 18),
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
  const canGatePayment = admin.role === "super_admin" || admin.role === "event_manager" || admin.role === "finance_manager";
  const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  const MAX_BULK_BATCH = 100;
  const toggleSelectReg = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_BULK_BATCH) {
        setGateMsg(`Batch selection limit is ${MAX_BULK_BATCH} registrations at a time to protect email quotas.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const toggleSelectAllPage = () => {
    const pageIds = regs.map((r) => r.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => {
        const merged = Array.from(new Set([...prev, ...pageIds]));
        if (merged.length > MAX_BULK_BATCH) {
          setGateMsg(`Batch cap is ${MAX_BULK_BATCH} registrations per action; capped selection at ${MAX_BULK_BATCH}.`);
          return merged.slice(0, MAX_BULK_BATCH);
        }
        return merged;
      });
    }
  };

  const runSingleGateAction = async (
    regId: string,
    payload: {
      action: "enable_payment" | "extend_deadline" | "request_willingness" | "revoke_payment" | "waitlist" | "reject";
      payment_due_at?: string;
      due_in_hours?: number;
      note?: string;
      send_email?: boolean;
    }
  ) => {
    setGateBusy(true);
    setGateMsg(null);
    try {
      const res = await apiFetch<{ registration: Registration }>(`/admin/registrations/${regId}/payment-access`, {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify(payload),
      });
      setGateMsg(`Updated ${res.registration.registration_code} → ${res.registration.registration_status}`);
      if (selectedReg?.id === regId) {
        setSelectedReg(res.registration);
      }
      loadOverview();
      loadRegistrations();
      loadOperations();
    } catch (err) {
      setGateMsg((err as Error).message || "Unable to update payment access.");
    } finally {
      setGateBusy(false);
    }
  };

  const runBulkGateAction = async (payload: {
    action: "enable_payment" | "extend_deadline" | "request_willingness" | "revoke_payment" | "waitlist" | "reject";
    payment_due_at?: string;
    due_in_hours?: number;
    note?: string;
    send_email?: boolean;
  }) => {
    if (selectedIds.length === 0) return;
    setGateBusy(true);
    setGateMsg(null);
    try {
      const res = await apiFetch<{
        result: { succeeded: string[]; skipped: { id: string; reason: string }[]; emails_queued?: number };
      }>(`/admin/registrations/bulk-payment-access`, {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({
          registration_ids: selectedIds,
          ...payload,
        }),
      });
      const okCount = res.result.succeeded.length;
      const skipCount = res.result.skipped.length;
      const emailCount = res.result.emails_queued ?? 0;
      setGateMsg(
        `Bulk ${payload.action.replaceAll("_", " ")}: ${okCount} updated${skipCount > 0 ? `, ${skipCount} skipped` : ""}${emailCount > 0 ? ` • ${emailCount} email(s) queued safely` : ""}.`
      );
      setSelectedIds([]);
      loadOverview();
      loadRegistrations();
      loadOperations();
    } catch (err) {
      setGateMsg((err as Error).message || "Bulk operation failed.");
    } finally {
      setGateBusy(false);
    }
  };

  const handleConfirmDeadlineModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deadlineModal) return;
    const payload: {
      action: "enable_payment" | "extend_deadline";
      due_in_hours?: number;
      payment_due_at?: string;
      note?: string;
      send_email?: boolean;
    } = {
      action: deadlineModal.action,
      note: deadlineNote.trim() || undefined,
      send_email: deadlineSendEmail,
    };
    if (deadlinePreset === "24h") payload.due_in_hours = 24;
    else if (deadlinePreset === "48h") payload.due_in_hours = 48;
    else if (deadlinePreset === "72h") payload.due_in_hours = 72;
    else if (deadlinePreset === "7d") payload.due_in_hours = 168;
    else {
      if (!deadlineCustom) {
        setGateMsg("Please select a custom deadline date and time.");
        return;
      }
      payload.payment_due_at = new Date(deadlineCustom).toISOString();
    }

    if (deadlineModal.mode === "single" && deadlineModal.regId) {
      await runSingleGateAction(deadlineModal.regId, payload);
    } else if (deadlineModal.mode === "bulk") {
      await runBulkGateAction(payload);
    }
    setDeadlineModal(null);
    setDeadlineNote("");
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <header className="border-b border-white/10 bg-[#0A1022]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#00D4FF]" />
            <div>
              <h1 className="text-base font-bold text-white">All-India Innovation Code Challenge — Admin Console</h1>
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
              { id: "accounts", label: "Users & Admins", icon: Users, show: admin.role === "super_admin" },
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

            {/* Demand & Willingness Forecast Strip */}
            <div className="glass-panel rounded-2xl border border-[#00D4FF]/25 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#00D4FF]">
                  Payment Gate & Pre-Activation Revenue Forecast
                </h2>
                <span className="text-[11px] text-[#AAB4C8]">
                  Helps decide when & whom to unlock for payment
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                  <p className="text-xs text-[#AAB4C8]">Willing to Pay (YES)</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-emerald-300">{overview.willing_yes_count ?? 0}</p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">
                    {overview.willing_no_count ?? 0} declined • {overview.willing_pending_count ?? 0} pending
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                  <p className="text-xs text-[#AAB4C8]">Projected Unpaid Initial Revenue</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#00D4FF]">
                    ₹{fmt(overview.projected_initial_revenue_inr ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">From Willing-YES teams before unlock</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                  <p className="text-xs text-[#AAB4C8]">Under Review Queue</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-amber-300">{overview.under_review_count ?? 0}</p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">
                    {overview.waitlisted_count ?? 0} waitlisted • {overview.rejected_count ?? 0} rejected
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-4">
                  <p className="text-xs text-[#AAB4C8]">Unlocked vs Expired Windows</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-white">
                    {overview.payment_eligible_count ?? 0} / {overview.payment_expired_count ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">Active eligible vs expired slots</p>
                </div>
              </div>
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
                {challenges.map((ch) => (
                  <option key={ch.slug} value={ch.slug}>
                    {ch.sector} — {ch.code}
                  </option>
                ))}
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
                value={filters.registration_status}
                onChange={(e) => setFilters({ ...filters, registration_status: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Reg Status</option>
                <option value="UNDER_REVIEW">UNDER REVIEW</option>
                <option value="PAYMENT_ELIGIBLE">PAYMENT ELIGIBLE</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="WAITLISTED">WAITLISTED</option>
                <option value="PAYMENT_EXPIRED">PAYMENT EXPIRED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
              <select
                value={filters.willing_to_pay}
                onChange={(e) => setFilters({ ...filters, willing_to_pay: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Seat Priority</option>
                <option value="YES">Priority: CONFIRMED</option>
                <option value="PENDING">Priority: PENDING</option>
                <option value="NO">Priority: SKIPPED</option>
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
              <select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">Sort: Newest</option>
                <option value="intent_score_desc">Sort: Intent Score ↓</option>
                <option value="willingness">Sort: Ready & Intent</option>
              </select>
              <button
                onClick={() => loadRegistrations(1)}
                className="rounded-xl bg-[#4263FF] px-4 py-2 text-xs font-bold text-white"
              >
                Apply Filters
              </button>
              <a
                href={`${getApiBaseUrl()}/admin/registrations/export?${buildFilterQuery()}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-2 text-xs font-bold text-[#00D4FF]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </a>
            </div>

            {gateMsg && (
              <div className="flex items-center justify-between rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-4 py-3 text-xs text-[#D8E2F8]">
                <span>{gateMsg}</span>
                <button type="button" onClick={() => setGateMsg(null)} className="text-[#AAB4C8] hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Sticky Bulk Payment Gate Action Bar */}
            {canGatePayment && selectedIds.length > 0 && (
              <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00D4FF]/50 bg-[#0B142A] px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-[#00D4FF] px-2.5 py-0.5 font-extrabold text-[#080D1B]">
                    {selectedIds.length} / {MAX_BULK_BATCH}
                  </span>
                  <span className="font-semibold text-white">registration(s) selected (batch limit: {MAX_BULK_BATCH})</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={gateBusy}
                    onClick={() =>
                      setDeadlineModal({
                        mode: "bulk",
                        action: "enable_payment",
                        count: selectedIds.length,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 font-bold text-white disabled:opacity-50"
                  >
                    <Unlock className="h-3.5 w-3.5" /> Unlock Payment Window
                  </button>
                  <button
                    type="button"
                    disabled={gateBusy}
                    onClick={() => runBulkGateAction({ action: "request_willingness", send_email: true })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                  >
                    <Mail className="h-3.5 w-3.5" /> Invite Seat Priority
                  </button>
                  <button
                    type="button"
                    disabled={gateBusy}
                    onClick={() => runBulkGateAction({ action: "waitlist" })}
                    className="rounded-lg border border-white/20 px-3 py-2 font-semibold text-[#AAB4C8] hover:text-white disabled:opacity-50"
                  >
                    Waitlist
                  </button>
                  <button
                    type="button"
                    disabled={gateBusy}
                    onClick={() => runBulkGateAction({ action: "revoke_payment" })}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-2 font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    <Lock className="h-3.5 w-3.5" /> Revoke Lock
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="px-2 py-2 text-[#AAB4C8] hover:text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="glass-panel overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#AAB4C8]">
                  <tr>
                    {canGatePayment && (
                      <th className="p-3.5 w-8">
                        <input
                          type="checkbox"
                          checked={regs.length > 0 && regs.every((r) => selectedIds.includes(r.id))}
                          onChange={toggleSelectAllPage}
                          aria-label="Select all on page"
                        />
                      </th>
                    )}
                    <th className="p-3.5">Reg ID</th>
                    <th className="p-3.5">Team / Leader</th>
                    <th className="p-3.5">Challenge</th>
                    <th className="p-3.5">Intent & Readiness</th>
                    <th className="p-3.5">Seat Priority</th>
                    <th className="p-3.5">Fee (incl. GST)</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {regs.map((r) => (
                    <tr key={r.id} className="hover:bg-white/5">
                      {canGatePayment && (
                        <td className="p-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(r.id)}
                            onChange={() => toggleSelectReg(r.id)}
                            aria-label={`Select ${r.registration_code}`}
                          />
                        </td>
                      )}
                      <td className="p-3.5 font-mono font-bold text-[#00D4FF]">
                        <p>{r.registration_code}</p>
                        {r.payment_due_at && r.payment_unlocked && r.registration_status === "PAYMENT_ELIGIBLE" && (
                          <p className="mt-0.5 text-[10px] font-sans font-normal text-amber-300">
                            Due: {new Date(r.payment_due_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5">
                        <p className="font-semibold text-white">{r.team_name || r.leader_name}</p>
                        <p className="text-[#AAB4C8]">{r.team_leader_email} • {r.leader_state}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="text-white">{r.challenge_sector}</p>
                        <p className="uppercase text-[10px] text-[#AAB4C8]">{r.registration_type.replace("_", " ")}</p>
                      </td>
                      <td className="p-3.5">
                        <span className="inline-block rounded bg-[#4263FF]/25 px-2 py-0.5 font-bold text-[#00D4FF]">
                          Score {r.intent_score ?? 0}
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#AAB4C8]">{r.payment_readiness || "SELF_OR_TEAM"}</p>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`rounded px-2 py-0.5 font-bold ${
                            r.willing_to_pay === "YES"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : r.willing_to_pay === "NO"
                                ? "bg-rose-500/20 text-rose-300"
                                : r.willingness_requested_at
                                  ? "bg-[#00D4FF]/20 text-[#00D4FF]"
                                  : "bg-white/10 text-[#AAB4C8]"
                          }`}
                        >
                          {r.willing_to_pay === "YES"
                            ? "CONFIRMED"
                            : r.willing_to_pay === "NO"
                              ? "SKIPPED"
                              : r.willingness_requested_at
                                ? "INVITED"
                                : "NOT INVITED"}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <p className="font-semibold text-white">₹{fmt(r.initial_fee_inr || r.total_amount)}</p>
                        {(r.initial_gst_inr ?? 0) > 0 && (
                          <p className="text-[10px] text-[#AAB4C8]">
                            Base ₹{fmt(r.initial_base_fee_inr || 0)} + {r.gst_rate_percent ?? 18}% GST ₹{fmt(r.initial_gst_inr || 0)}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`rounded px-2 py-0.5 font-semibold ${
                            r.registration_status === "CONFIRMED"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : r.registration_status === "PAYMENT_ELIGIBLE"
                                ? "bg-[#00D4FF]/20 text-[#00D4FF]"
                                : r.registration_status === "PAYMENT_EXPIRED" || r.registration_status === "REJECTED"
                                  ? "bg-rose-500/20 text-rose-300"
                                  : "bg-white/10 text-white"
                          }`}
                        >
                          {r.registration_status}
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#AAB4C8]">Pay: {r.payment_status}</p>
                      </td>
                      <td className="p-3.5 space-y-1">
                        <button
                          onClick={() =>
                            apiFetch<{ registration: Registration }>(`/admin/registrations/${r.id}`, {
                              isAdmin: true,
                            }).then((res) => setSelectedReg(res.registration))
                          }
                          className="block text-[#00D4FF] hover:underline"
                        >
                          View Team
                        </button>
                        {canGatePayment && r.registration_status !== "CONFIRMED" && r.payment_status !== "SUCCESS" && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeadlineModal({
                                mode: "single",
                                regId: r.id,
                                regCode: r.registration_code,
                                action: r.payment_unlocked ? "extend_deadline" : "enable_payment",
                              })
                            }
                            className="inline-flex items-center gap-1 rounded bg-[#00D4FF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25"
                          >
                            <Unlock className="h-3 w-3" /> {r.payment_unlocked ? "Extend" : "Unlock"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {regs.length === 0 && (
                    <tr>
                      <td colSpan={canGatePayment ? 9 : 8} className="p-8 text-center text-[#AAB4C8]">
                        No matching registrations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedReg && (
              <div className="glass-panel rounded-2xl border border-[#00D4FF]/30 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Team Details — {selectedReg.registration_code} ({selectedReg.team_name || "Solo"})
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#AAB4C8]">
                      <span>Status: <strong className="text-white">{selectedReg.registration_status}</strong></span>
                      <span>• Intent: <strong className="text-[#00D4FF]">{selectedReg.intent_score ?? 0}/100</strong></span>
                      <span>• Readiness: <strong className="text-white">{selectedReg.payment_readiness || "SELF_OR_TEAM"}</strong></span>
                      <span>• Willingness: <strong className="text-white">{selectedReg.willing_to_pay || "PENDING"}</strong></span>
                      {selectedReg.payment_due_at && (
                        <span>
                          • Payment Due:{" "}
                          <strong className="text-amber-300">
                            {new Date(selectedReg.payment_due_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                          </strong>
                        </span>
                      )}
                    </div>
                    {selectedReg.willingness_note && (
                      <p className="mt-1.5 text-xs text-rose-200">Participant Willingness Note: {selectedReg.willingness_note}</p>
                    )}
                    {selectedReg.admin_decision_note && (
                      <p className="mt-1 text-xs text-amber-200">Organizer Note: {selectedReg.admin_decision_note}</p>
                    )}
                  </div>
                  <button onClick={() => setSelectedReg(null)} className="text-xs text-[#AAB4C8] hover:text-white">
                    Close
                  </button>
                </div>

                {canGatePayment && selectedReg.registration_status !== "CONFIRMED" && selectedReg.payment_status !== "SUCCESS" && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={gateBusy}
                      onClick={() =>
                        setDeadlineModal({
                          mode: "single",
                          regId: selectedReg.id,
                          regCode: selectedReg.registration_code,
                          action: selectedReg.payment_unlocked ? "extend_deadline" : "enable_payment",
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 font-bold text-white disabled:opacity-50"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      {selectedReg.payment_unlocked ? "Extend Payment Deadline" : "Enable Payment Access"}
                    </button>
                    <button
                      type="button"
                      disabled={gateBusy}
                      onClick={() =>
                        runSingleGateAction(selectedReg.id, { action: "request_willingness", send_email: true })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 font-semibold text-amber-200 disabled:opacity-50"
                    >
                      <Mail className="h-3.5 w-3.5" /> Send Seat Priority Invite
                    </button>
                    <button
                      type="button"
                      disabled={gateBusy}
                      onClick={() => runSingleGateAction(selectedReg.id, { action: "waitlist" })}
                      className="rounded-lg border border-white/20 px-3 py-2 font-semibold text-[#AAB4C8] hover:text-white disabled:opacity-50"
                    >
                      Move to Waitlist
                    </button>
                    {selectedReg.payment_unlocked && (
                      <button
                        type="button"
                        disabled={gateBusy}
                        onClick={() => runSingleGateAction(selectedReg.id, { action: "revoke_payment" })}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-2 font-semibold text-amber-200 disabled:opacity-50"
                      >
                        <Lock className="h-3.5 w-3.5" /> Revoke Lock
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={gateBusy}
                      onClick={() => runSingleGateAction(selectedReg.id, { action: "reject" })}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 font-semibold text-rose-300 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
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
              <form onSubmit={handleReconcile} noValidate className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-white">
                  Manual Payment Reconciliation ({reconcileOrder})
                </h3>
                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Final Status *</label>
                    <select
                      value={reconcileForm.status}
                      onChange={(e) => setReconcileForm({ ...reconcileForm, status: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                    >
                      <option value="SUCCESS">SUCCESS</option>
                      <option value="FAILED">FAILED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Bank / Gateway Tx Ref * (min 3 chars)</label>
                    <input
                      required
                      minLength={3}
                      placeholder="e.g. pay_Px92kL01 / UTR123456"
                      value={reconcileForm.transaction_id}
                      onChange={(e) => {
                        setReconcileForm({ ...reconcileForm, transaction_id: e.target.value });
                        if (reconcileErrors.transaction_id) setReconcileErrors({ ...reconcileErrors, transaction_id: undefined });
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-white ${reconcileErrors.transaction_id ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                    />
                    {reconcileErrors.transaction_id && <p className="mt-1 text-[11px] text-rose-400">{reconcileErrors.transaction_id}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Audit Evidence Note * (min 5 chars)</label>
                    <input
                      required
                      minLength={5}
                      placeholder="e.g. Verified in Razorpay dashboard settlement batch #14"
                      value={reconcileForm.evidence_note}
                      onChange={(e) => {
                        setReconcileForm({ ...reconcileForm, evidence_note: e.target.value });
                        if (reconcileErrors.evidence_note) setReconcileErrors({ ...reconcileErrors, evidence_note: undefined });
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-white ${reconcileErrors.evidence_note ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                    />
                    {reconcileErrors.evidence_note && <p className="mt-1 text-[11px] text-rose-400">{reconcileErrors.evidence_note}</p>}
                  </div>
                </div>
                {reconcileErrors.api && <p className="text-xs text-rose-400">{reconcileErrors.api}</p>}
                <div className="flex gap-3">
                  <button type="submit" className="rounded-xl bg-[#00D4FF] px-5 py-2 text-xs font-bold text-[#080D1B]">
                    Confirm Audit-Logged Reconciliation
                  </button>
                  <button type="button" onClick={() => { setReconcileOrder(null); setReconcileErrors({}); }} className="text-xs text-[#AAB4C8]">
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

        {/* USERS & ADMINS TAB (Super Admin only) */}
        {tab === "accounts" && admin.role === "super_admin" && (
          <AdminAccountsPanel
            onMutated={() => {
              loadOverview();
              loadRegistrations();
              loadOperations();
            }}
          />
        )}

        {/* PRICING & TIERS TAB (Dedicated Finance/Event API) */}
        {tab === "pricing" && (canConfig || canFinance) && eventCfg && (
          <div className="space-y-6">
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">Registration Tiers, Split Pricing & Automatic GST</h2>
                  <p className="text-xs text-[#AAB4C8]">
                    Dedicated API (<code className="text-[#00D4FF]">PUT /admin/event-tiers</code>): Enter{" "}
                    <strong>Base Fees (excl. GST)</strong> — backend automatically calculates GST and payable totals.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5 text-xs">
                    <span className="text-[#AAB4C8]">GST Rate:</span>
                    <input
                      type="number"
                      min={0}
                      max={28}
                      value={eventCfg.gst_rate_percent ?? 18}
                      onChange={(e) => {
                        const rate = Math.max(0, Math.min(28, Number(e.target.value) || 0));
                        const next = (eventCfg.registration_tiers || []).map((t) => {
                          const ib = t.initial_base_fee_inr ?? t.initial_fee_inr ?? t.fee_inr ?? 0;
                          const sb = t.selection_base_fee_inr ?? t.selection_fee_inr ?? 0;
                          const iG = calcGSTPreview(ib, rate);
                          const sG = calcGSTPreview(sb, rate);
                          return {
                            ...t,
                            initial_base_fee_inr: ib,
                            initial_gst_inr: iG.gst,
                            initial_fee_inr: iG.total,
                            selection_base_fee_inr: sb,
                            selection_gst_inr: sG.gst,
                            selection_fee_inr: sG.total,
                            base_fee_inr: ib + sb,
                            gst_amount_inr: iG.gst + sG.gst,
                            fee_inr: iG.total + sG.total,
                          };
                        });
                        setEventCfg({ ...eventCfg, gst_rate_percent: rate, registration_tiers: next });
                      }}
                      className="w-14 bg-transparent font-bold text-[#00D4FF] focus:outline-none"
                    />
                    <span className="text-[#AAB4C8]">%</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const rate = eventCfg.gst_rate_percent ?? 18;
                      const sG = calcGSTPreview(1500, rate);
                      setEventCfg({
                        ...eventCfg,
                        registration_tiers: [
                          ...(eventCfg.registration_tiers || []),
                          {
                            code: `tier_${(eventCfg.registration_tiers?.length || 0) + 1}`,
                            label: "New Tier",
                            team_size: 3,
                            base_fee_inr: 1500,
                            gst_amount_inr: sG.gst,
                            fee_inr: sG.total,
                            initial_base_fee_inr: 0,
                            initial_gst_inr: 0,
                            initial_fee_inr: 0,
                            selection_base_fee_inr: 1500,
                            selection_gst_inr: sG.gst,
                            selection_fee_inr: sG.total,
                            description: "3 Members",
                            is_active: true,
                            sort_order: (eventCfg.registration_tiers?.length || 0) + 1,
                          },
                        ],
                      });
                    }}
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
                {(eventCfg.registration_tiers || []).map((tier, idx) => {
                  const rate = eventCfg.gst_rate_percent ?? 18;
                  const initBase = tier.initial_base_fee_inr ?? tier.initial_fee_inr ?? tier.fee_inr ?? 0;
                  const selBase = tier.selection_base_fee_inr ?? tier.selection_fee_inr ?? 0;
                  const initCalc = calcGSTPreview(initBase, rate);
                  const selCalc = calcGSTPreview(selBase, rate);
                  return (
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
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Initial Base (₹)</label>
                      <input
                        type="number"
                        min={0}
                        title="Base Fee Excl. GST — set 0 for free Round 1"
                        value={initBase}
                        onChange={(e) => {
                          const ib = Math.max(0, Number(e.target.value) || 0);
                          const iG = calcGSTPreview(ib, rate);
                          const sG = calcGSTPreview(selBase, rate);
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = {
                            ...tier,
                            initial_base_fee_inr: ib,
                            initial_gst_inr: iG.gst,
                            initial_fee_inr: iG.total,
                            selection_base_fee_inr: selBase,
                            selection_gst_inr: sG.gst,
                            selection_fee_inr: sG.total,
                            base_fee_inr: ib + selBase,
                            gst_amount_inr: iG.gst + sG.gst,
                            fee_inr: iG.total + sG.total,
                          };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                      <p className="mt-1 text-[10px] text-[#00D4FF]">
                        +{rate}% GST ₹{fmt(initCalc.gst)} = <strong>₹{fmt(initCalc.total)}</strong>
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Selection Base (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={selBase}
                        onChange={(e) => {
                          const sb = Math.max(0, Number(e.target.value) || 0);
                          const iG = calcGSTPreview(initBase, rate);
                          const sG = calcGSTPreview(sb, rate);
                          const next = [...(eventCfg.registration_tiers || [])];
                          next[idx] = {
                            ...tier,
                            initial_base_fee_inr: initBase,
                            initial_gst_inr: iG.gst,
                            initial_fee_inr: iG.total,
                            selection_base_fee_inr: sb,
                            selection_gst_inr: sG.gst,
                            selection_fee_inr: sG.total,
                            base_fee_inr: initBase + sb,
                            gst_amount_inr: iG.gst + sG.gst,
                            fee_inr: iG.total + sG.total,
                          };
                          setEventCfg({ ...eventCfg, registration_tiers: next });
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                      <p className="mt-1 text-[10px] text-[#AAB4C8]">
                        +{rate}% GST ₹{fmt(selCalc.gst)} = <strong>₹{fmt(selCalc.total)}</strong>
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">
                        Description (Total Payable: ₹{fmt(initCalc.total + selCalc.total)})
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
                  );
                })}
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
                <div className="flex items-center gap-2">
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
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-[#00D4FF]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Prize
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSavePrizes()}
                    className="rounded-lg bg-[#4263FF] px-4 py-2 text-xs font-bold text-white"
                  >
                    Save Prizes
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <label className="mb-1 block text-[#AAB4C8]">Total Prize Pool (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={eventCfg.prize_pool_total_inr}
                    onChange={(e) => setEventCfg({ ...eventCfg, prize_pool_total_inr: Number(e.target.value) })}
                    className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="space-y-2 text-xs">
                {(eventCfg.prizes || []).map((pr, idx) => (
                  <div key={idx} className="grid gap-2 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3 sm:grid-cols-5">
                    <input
                      type="number"
                      min={1}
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
                      min={0}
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
            </div>
          </div>
        )}

        {/* EVENT CONFIG TAB */}
        {tab === "config" && canConfig && eventCfg && (
          <form onSubmit={handleSaveConfig} noValidate className="glass-panel rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white">Event Configuration</h2>
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label className="text-[#AAB4C8]">Event Name * (3-150 chars)</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={150}
                  placeholder="All-India Innovation Code Challenge"
                  value={eventCfg.name}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, name: e.target.value });
                    if (configErrors.name) setConfigErrors({ ...configErrors, name: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.name ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.name && <p className="mt-1 text-[11px] text-rose-400">{configErrors.name}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Tagline * (3-200 chars)</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="Build for India's real-world societal challenges"
                  value={eventCfg.tagline}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, tagline: e.target.value });
                    if (configErrors.tagline) setConfigErrors({ ...configErrors, tagline: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.tagline ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.tagline && <p className="mt-1 text-[11px] text-rose-400">{configErrors.tagline}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 text-xs">
              <div>
                <label className="text-[#AAB4C8]">Total Prize Pool (INR, &ge; 0)</label>
                <input
                  type="number"
                  min={0}
                  value={eventCfg.prize_pool_total_inr}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, prize_pool_total_inr: Number(e.target.value) });
                    if (configErrors.prize_pool_total_inr) setConfigErrors({ ...configErrors, prize_pool_total_inr: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.prize_pool_total_inr ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.prize_pool_total_inr && <p className="mt-1 text-[11px] text-rose-400">{configErrors.prize_pool_total_inr}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Registration Capacity (&ge; 1, blank = unlimited)</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={eventCfg.registration_capacity ?? ""}
                  onChange={(e) => {
                    setEventCfg({
                      ...eventCfg,
                      registration_capacity: e.target.value ? Number(e.target.value) : null,
                    });
                    if (configErrors.registration_capacity) setConfigErrors({ ...configErrors, registration_capacity: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.registration_capacity ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.registration_capacity && <p className="mt-1 text-[11px] text-rose-400">{configErrors.registration_capacity}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Finale Venue (max 200 chars)</label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Bengaluru Innovation Hub / Hybrid"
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
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, event_start_date: e.target.value });
                    if (configErrors.event_start_date) setConfigErrors({ ...configErrors, event_start_date: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.event_start_date ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.event_start_date && <p className="mt-1 text-[11px] text-rose-400">{configErrors.event_start_date}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Registration Deadline (ISO)</label>
                <input
                  type="text"
                  placeholder="2026-12-10T23:59:59Z"
                  value={eventCfg.registration_deadline || ""}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, registration_deadline: e.target.value });
                    if (configErrors.registration_deadline) setConfigErrors({ ...configErrors, registration_deadline: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.registration_deadline ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.registration_deadline && <p className="mt-1 text-[11px] text-rose-400">{configErrors.registration_deadline}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Finale Date (ISO)</label>
                <input
                  type="text"
                  placeholder="2027-01-15T10:00:00Z"
                  value={eventCfg.finale_date || ""}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, finale_date: e.target.value });
                    if (configErrors.finale_date) setConfigErrors({ ...configErrors, finale_date: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.finale_date ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.finale_date && <p className="mt-1 text-[11px] text-rose-400">{configErrors.finale_date}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Official Contact Email</label>
                <input
                  type="email"
                  placeholder="support@pmrgsolution.com"
                  value={eventCfg.contact_email || ""}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, contact_email: e.target.value });
                    if (configErrors.contact_email) setConfigErrors({ ...configErrors, contact_email: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.contact_email ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.contact_email && <p className="mt-1 text-[11px] text-rose-400">{configErrors.contact_email}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Official Contact Phone (7-30 chars)</label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={eventCfg.contact_phone || ""}
                  onChange={(e) => {
                    setEventCfg({ ...eventCfg, contact_phone: e.target.value });
                    if (configErrors.contact_phone) setConfigErrors({ ...configErrors, contact_phone: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${configErrors.contact_phone ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {configErrors.contact_phone && <p className="mt-1 text-[11px] text-rose-400">{configErrors.contact_phone}</p>}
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
              {(eventCfg.registration_tiers || []).map((tier, idx) => {
                const rate = eventCfg.gst_rate_percent ?? 18;
                const initBase = tier.initial_base_fee_inr ?? tier.initial_fee_inr ?? tier.fee_inr ?? 0;
                const selBase = tier.selection_base_fee_inr ?? tier.selection_fee_inr ?? 0;
                const initCalc = calcGSTPreview(initBase, rate);
                const selCalc = calcGSTPreview(selBase, rate);
                return (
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
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Initial Base (₹)</label>
                    <input
                      type="number"
                      min={0}
                      title="Base Fee Excl. GST — set 0 for free Round 1"
                      value={initBase}
                      onChange={(e) => {
                        const ib = Math.max(0, Number(e.target.value) || 0);
                        const iG = calcGSTPreview(ib, rate);
                        const sG = calcGSTPreview(selBase, rate);
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = {
                          ...tier,
                          initial_base_fee_inr: ib,
                          initial_gst_inr: iG.gst,
                          initial_fee_inr: iG.total,
                          selection_base_fee_inr: selBase,
                          selection_gst_inr: sG.gst,
                          selection_fee_inr: sG.total,
                          base_fee_inr: ib + selBase,
                          gst_amount_inr: iG.gst + sG.gst,
                          fee_inr: iG.total + sG.total,
                        };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="0"
                      className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                    <p className="mt-1 text-[10px] text-[#00D4FF]">
                      +{rate}% GST ₹{fmt(initCalc.gst)} = <strong>₹{fmt(initCalc.total)}</strong>
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Selection Base (₹)</label>
                    <input
                      type="number"
                      min={0}
                      title="Remaining Base Fee After Round 1 Selection (INR)"
                      value={selBase}
                      onChange={(e) => {
                        const sb = Math.max(0, Number(e.target.value) || 0);
                        const iG = calcGSTPreview(initBase, rate);
                        const sG = calcGSTPreview(sb, rate);
                        const next = [...(eventCfg.registration_tiers || [])];
                        next[idx] = {
                          ...tier,
                          initial_base_fee_inr: initBase,
                          initial_gst_inr: iG.gst,
                          initial_fee_inr: iG.total,
                          selection_base_fee_inr: sb,
                          selection_gst_inr: sG.gst,
                          selection_fee_inr: sG.total,
                          base_fee_inr: initBase + sb,
                          gst_amount_inr: iG.gst + sG.gst,
                          fee_inr: iG.total + sG.total,
                        };
                        setEventCfg({ ...eventCfg, registration_tiers: next });
                      }}
                      placeholder="1500"
                      className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                    <p className="mt-1 text-[10px] text-[#AAB4C8]">
                      +{rate}% GST ₹{fmt(selCalc.gst)} = <strong>₹{fmt(selCalc.total)}</strong>
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">
                      Description (Total: ₹{fmt(initCalc.total + selCalc.total)})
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
                );
              })}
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
                  checked={eventCfg.payment_approval_required ?? true}
                  onChange={(e) =>
                    setEventCfg({ ...eventCfg, payment_approval_required: e.target.checked })
                  }
                />
                <span>Require Admin Approval Before Payment (Hold as Under Review until unlocked)</span>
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

      {/* Dynamic Payment Activation / Extension Deadline Modal */}
      {deadlineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleConfirmDeadlineModal}
            className="glass-panel w-full max-w-lg rounded-2xl border border-[#00D4FF]/40 p-6 space-y-5"
          >
            <div className="flex items-start justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                  {deadlineModal.mode === "bulk"
                    ? `Bulk Unlock (${deadlineModal.count} Registrations)`
                    : deadlineModal.action === "extend_deadline"
                      ? `Extend Payment Deadline — ${deadlineModal.regCode}`
                      : `Unlock Payment — ${deadlineModal.regCode}`}
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">Set Custom Payment Deadline</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeadlineModal(null)}
                className="text-[#AAB4C8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="font-semibold text-white">Choose Window Duration</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { id: "24h" as const, label: "24 Hours" },
                  { id: "48h" as const, label: "48 Hours" },
                  { id: "72h" as const, label: "72 Hours" },
                  { id: "7d" as const, label: "7 Days" },
                  { id: "custom" as const, label: "Custom" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeadlinePreset(opt.id)}
                    className={`rounded-xl border px-3 py-2 font-bold ${
                      deadlinePreset === opt.id
                        ? "border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]"
                        : "border-white/15 bg-[#080D1B] text-[#AAB4C8] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {deadlinePreset === "custom" && (
                <div>
                  <label className="mb-1 block text-[#AAB4C8]">Exact Closing Date & Time (Local Time)</label>
                  <input
                    type="datetime-local"
                    required
                    value={deadlineCustom}
                    onChange={(e) => setDeadlineCustom(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[#AAB4C8]">Organizer Note (optional — shown on Dashboard)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={deadlineNote}
                  onChange={(e) => setDeadlineNote(e.target.value)}
                  placeholder="e.g. Cohort #1 shortlisted — complete fee before window closes."
                  className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-[#D8E2F8]">
                <input
                  type="checkbox"
                  checked={deadlineSendEmail}
                  onChange={(e) => setDeadlineSendEmail(e.target.checked)}
                />
                <span>Send Payment Unlocked email to Leader & Team Members (paced cleanly via Priority Queue)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 pt-4 text-xs">
              <button
                type="button"
                onClick={() => setDeadlineModal(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={gateBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2 font-bold text-white disabled:opacity-50"
              >
                <Clock className="h-3.5 w-3.5" />
                {gateBusy ? "Applying..." : "Confirm & Unlock"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
