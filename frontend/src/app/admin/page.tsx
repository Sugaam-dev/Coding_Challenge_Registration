"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, apiFetch, getApiBaseUrl, keepAliveSession, markSessionRefreshed } from "@/lib/api";
import { triggerPublicRevalidation } from "@/services/eventService";
import { useToast } from "@/components/ui/ToastProvider";
import {
  AdminUser,
  AuditLogRecord,
  Challenge,
  ChallengeCategory,
  ContactInquiry,
  EventConfig,
  NotificationRecord,
  PaymentException,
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
import { AdminEventConfigPanel } from "@/components/admin/AdminEventConfigPanel";
import { AdminPricingPanel } from "@/components/admin/AdminPricingPanel";
import {
  ArrowUpRight,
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
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Unlock,
  Users,
  Wallet,
  X,
} from "lucide-react";

interface OverviewData {
  total_users?: number;
  users_without_registration?: number;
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
  team_name?: string;
  challenge_id?: string;
  challenge_slug?: string;
  challenge_sector?: string;
  challenge_title?: string;
  amount: number;
  provider: string;
  payment_stage?: string;
  payment_status: string;
  refund_id?: string;
  refund_amount?: number;
  refunded_at?: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<
    "overview" | "registrations" | "payments" | "pricing" | "challenges" | "submissions" | "inquiries" | "operations" | "accounts" | "config"
  >("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [regs, setRegs] = useState<RegSummary[]>([]);
  const [regPage, setRegPage] = useState(1);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [payPage, setPayPage] = useState(1);
  const [payFilters, setPayFilters] = useState({
    search: "",
    challenge_slug: "",
    payment_stage: "",
    status: "",
  });
  const payFiltersRef = useRef(payFilters);
  payFiltersRef.current = payFilters;
  const [paymentExceptions, setPaymentExceptions] = useState<PaymentException[]>([]);
  const [excPage, setExcPage] = useState(1);
  const [eventCfg, setEventCfg] = useState<EventConfig | null>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [categories, setCategories] = useState<ChallengeCategory[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [subPage, setSubPage] = useState(1);
  const [subRoundFilter, setSubRoundFilter] = useState("");
  const subRoundRef = useRef(subRoundFilter);
  subRoundRef.current = subRoundFilter;
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [inqPage, setInqPage] = useState(1);
  const [inqStatusFilter, setInqStatusFilter] = useState("");
  const inqStatusRef = useRef(inqStatusFilter);
  inqStatusRef.current = inqStatusFilter;
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [notifPage, setNotifPage] = useState(1);
  const [notifStatusFilter, setNotifStatusFilter] = useState("");
  const notifStatusRef = useRef(notifStatusFilter);
  notifStatusRef.current = notifStatusFilter;
  const [notifSearch, setNotifSearch] = useState("");
  const notifSearchRef = useRef(notifSearch);
  notifSearchRef.current = notifSearch;
  const [notifCounts, setNotifCounts] = useState<{
    sent: number;
    queued: number;
    failed: number;
    logged_dev: number;
  }>({ sent: 0, queued: 0, failed: 0, logged_dev: 0 });
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [auditPage, setAuditPage] = useState(1);

  const [filters, setFilters] = useState({
    q: "",
    challenge: "",
    payment_status: "",
    type: "",
    registration_status: "",
    willing_to_pay: "",
    sort: "",
  });
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [gateBusy, setGateBusy] = useState(false);
  const setGateMsg = (m: string | null) => {
    if (!m) return;
    if (/fail|error|unable|please select/i.test(m)) toast.error(m);
    else if (/limit|cap/i.test(m)) toast.warning(m);
    else toast.success(m);
  };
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
  const [refundTarget, setRefundTarget] = useState<{ order_id: string; amount: number } | null>(null);
  const [refundForm, setRefundForm] = useState({ amount_inr: "", reason: "" });
  const [refundBusy, setRefundBusy] = useState(false);
  const [resolveNotes, setResolveNotes] = useState<Record<string, string>>({});
  const [resolveBusyId, setResolveBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab");
      if (t && ["overview", "registrations", "payments", "pricing", "challenges", "submissions", "inquiries", "operations", "accounts", "config"].includes(t)) {
        setTab(t as typeof tab);
      }
    }
    apiFetch<{ admin: AdminUser }>("/admin/auth/me", { isAdmin: true })
      .then((res) => {
        try { window.localStorage.setItem("pmrg_admin_session", "1"); } catch {}
        markSessionRefreshed(true);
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
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          try { window.localStorage.removeItem("pmrg_admin_session"); } catch {}
          router.replace("/admin/login");
          return;
        }
        toast.error((err as Error)?.message || "Unable to reach server. Retrying session...");
      });
  }, [router]);

  // Real-time SSE sync + 5s-debounced focus/visibility fallback
  const lastAdminSyncRef = useRef<number>(0);
  useEffect(() => {
    if (!admin) return;
    const canSeePayments = admin.role === "super_admin" || admin.role === "finance_manager";
    const syncAll = () => {
      loadOverview();
      loadRegistrations();
      loadSubmissions();
      loadInquiries();
      if (canSeePayments) {
        loadPayments();
      }
    };
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${getApiBaseUrl()}/admin/stream`, {
        withCredentials: true,
      });
      es.addEventListener("update", (evt) => {
        lastAdminSyncRef.current = Date.now();
        let eventName = "";
        try {
          const parsed = JSON.parse((evt as MessageEvent).data || "{}") as { type?: string };
          eventName = parsed.type || "";
        } catch {}

        if (eventName === "registrations_updated") {
          loadOverview();
          loadRegistrations();
        } else if (eventName === "payments_updated") {
          loadOverview();
          loadRegistrations();
          if (canSeePayments) loadPayments();
        } else if (eventName === "submissions_updated") {
          loadOverview();
          loadSubmissions();
        } else if (eventName === "inquiries_updated") {
          loadInquiries();
        } else if (eventName === "notifications_updated") {
          loadNotifications();
        } else if (eventName === "event_updated") {
          loadOverview();
          loadChallenges();
          loadCategories();
        } else {
          syncAll();
        }
      });
    } catch {
      // Fallback to focus/visibility sync
    }
    const refreshLive = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastAdminSyncRef.current < 5000) return;
      lastAdminSyncRef.current = now;
      syncAll();
    };
    window.addEventListener("focus", refreshLive);
    document.addEventListener("visibilitychange", refreshLive);
    return () => {
      es?.close();
      window.removeEventListener("focus", refreshLive);
      document.removeEventListener("visibilitychange", refreshLive);
    };
  }, [admin?.id]);

  const loadOverview = () => {
    void keepAliveSession(true);
    apiFetch<{ overview: OverviewData }>("/admin/overview", { isAdmin: true })
      .then((r) => setOverview(r.overview))
      .catch(() => {});
  };

  const buildFilterQuery = (page?: number, overrideFilters = filters) => {
    const params = new URLSearchParams();
    if (page !== undefined) params.set("page", String(page));
    if (overrideFilters.q) params.set("q", overrideFilters.q);
    if (overrideFilters.challenge) params.set("challenge", overrideFilters.challenge);
    if (overrideFilters.payment_status) params.set("payment_status", overrideFilters.payment_status);
    if (overrideFilters.type) params.set("type", overrideFilters.type);
    if (overrideFilters.registration_status) params.set("registration_status", overrideFilters.registration_status);
    if (overrideFilters.willing_to_pay) params.set("willing_to_pay", overrideFilters.willing_to_pay);
    if (overrideFilters.sort) params.set("sort", overrideFilters.sort);
    return params.toString();
  };

  const loadRegistrations = (page = regPage, overrideFilters = filters) => {
    apiFetch<{ registrations: RegSummary[] }>(`/admin/registrations?${buildFilterQuery(page, overrideFilters)}`, {
      isAdmin: true,
    })
      .then((r) => {
        setRegs(r.registrations || []);
        setRegPage(page);
      })
      .catch(() => {});
  };

  const loadPayments = (page = payPage, overrideFilters = payFiltersRef.current) => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (overrideFilters.status) params.set("status", overrideFilters.status);
    if (overrideFilters.challenge_slug) params.set("challenge_slug", overrideFilters.challenge_slug);
    if (overrideFilters.payment_stage) params.set("payment_stage", overrideFilters.payment_stage);
    if (overrideFilters.search.trim()) params.set("search", overrideFilters.search.trim());

    apiFetch<{ payments: PaymentRow[] }>(`/admin/payments?${params.toString()}`, { isAdmin: true })
      .then((r) => {
        setPayments(r.payments || []);
        setPayPage(page);
      })
      .catch(() => {});
    loadPaymentExceptions(excPage);
  };

  const loadPaymentExceptions = (page = excPage) => {
    apiFetch<{ exceptions: PaymentException[] }>(`/admin/payments/exceptions?only_open=true&page=${page}&limit=20`, { isAdmin: true })
      .then((r) => {
        setPaymentExceptions(r.exceptions || []);
        setExcPage(page);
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

  const loadSubmissions = (page = subPage, round = subRoundRef.current) => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (round) params.set("round", round);
    apiFetch<{ submissions: Submission[] }>(`/admin/submissions?${params.toString()}`, { isAdmin: true })
      .then((r) => {
        setSubmissions(r.submissions || []);
        setSubPage(page);
      })
      .catch(() => {});
  };

  const loadInquiries = (page = inqPage, status = inqStatusRef.current) => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (status) params.set("status", status);
    apiFetch<{ inquiries: ContactInquiry[] }>(`/admin/inquiries?${params.toString()}`, { isAdmin: true })
      .then((r) => {
        setInquiries(r.inquiries || []);
        setInqPage(page);
      })
      .catch(() => {});
  };

  const loadNotifications = (
    page = notifPage,
    status = notifStatusRef.current,
    search = notifSearchRef.current,
  ) => {
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (status) params.set("status", status);
    if (search.trim()) params.set("search", search.trim());
    apiFetch<{
      notifications: NotificationRecord[];
      counts?: { sent: number; queued: number; failed: number; logged_dev: number };
    }>(`/admin/notifications?${params.toString()}`, { isAdmin: true })
      .then((r) => {
        setNotifications(r.notifications || []);
        if (r.counts) setNotifCounts(r.counts);
        setNotifPage(page);
      })
      .catch(() => {});
  };

  const loadAuditLogs = (page = auditPage) => {
    apiFetch<{ audit_logs: AuditLogRecord[] }>(`/admin/audit-logs?page=${page}&limit=25`, { isAdmin: true })
      .then((r) => {
        setAuditLogs(r.audit_logs || []);
        setAuditPage(page);
      })
      .catch(() => {});
  };

  const loadOperations = () => {
    loadNotifications(notifPage);
    loadAuditLogs(auditPage);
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
      toast.success(`Order ${reconcileOrder} reconciled.`);
      loadPayments();
      loadOverview();
      loadRegistrations();
    } catch (err) {
      setReconcileErrors({ api: (err as Error).message || "Reconciliation failed." });
    }
  };

  const handleInitiateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amt = Number(refundForm.amount_inr || refundTarget.amount);
    if (!Number.isInteger(amt) || amt < 1 || amt > refundTarget.amount) {
      toast.error(`Refund amount must be between ₹1 and ₹${refundTarget.amount}.`);
      return;
    }
    const reason = refundForm.reason.trim();
    if (reason.length < 3 || reason.length > 500) {
      toast.error("Refund reason must be between 3 and 500 characters.");
      return;
    }
    setRefundBusy(true);
    try {
      const res = await apiFetch<{ payment: PaymentRow }>(`/admin/payments/${refundTarget.order_id}/refund`, {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({ amount_inr: amt, reason }),
      });
      toast.success(
        res.payment.payment_status === "REFUNDED"
          ? `Refund completed for ${refundTarget.order_id}.`
          : `Refund ${res.payment.refund_id || ""} initiated for ${refundTarget.order_id}.`
      );
      setRefundTarget(null);
      setRefundForm({ amount_inr: "", reason: "" });
      loadPayments();
      loadOverview();
      loadRegistrations();
    } catch (err) {
      toast.error((err as Error).message || "Unable to initiate refund.");
    } finally {
      setRefundBusy(false);
    }
  };

  const handleResolveException = async (id: string) => {
    const note = (resolveNotes[id] || "").trim();
    if (note.length < 3 || note.length > 500) {
      toast.error("Resolution note must be between 3 and 500 characters.");
      return;
    }
    setResolveBusyId(id);
    try {
      await apiFetch(`/admin/payments/exceptions/${id}/resolve`, {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({ note }),
      });
      toast.success("Payment exception marked resolved.");
      loadPayments();
    } catch (err) {
      toast.error((err as Error).message || "Failed to resolve payment exception.");
    } finally {
      setResolveBusyId(null);
    }
  };

  const adminLogout = async () => {
    try { window.localStorage.removeItem("pmrg_admin_session"); } catch {}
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

  const navTabs = [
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
  ].filter((t) => t.show);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#080D1B] text-white">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A1022]/95 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ShieldCheck className="h-6 w-6 shrink-0 text-[#00D4FF]" />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-white sm:text-base">
                  All-India Innovation Code Challenge — Admin Console
                </h1>
                <p className="truncate text-[11px] text-[#AAB4C8] sm:text-xs">
                  {admin.full_name} ({admin.email}) • Role: <strong className="text-[#00D4FF]">{admin.role}</strong>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle admin sections"
                aria-expanded={mobileMenuOpen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white xl:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4 text-[#00D4FF]" /> : <Menu className="h-4 w-4 text-[#00D4FF]" />}
                <span className="hidden sm:inline">Menu</span>
              </button>
              <button
                onClick={adminLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#AAB4C8] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          <div className="mt-3 hidden flex-wrap items-center gap-2 xl:flex">
            {navTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.id ? "bg-[#4263FF] text-white" : "bg-white/5 text-[#AAB4C8] hover:text-white"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {mobileMenuOpen && (
            <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-white/10 pt-3 sm:grid-cols-2 md:grid-cols-3 xl:hidden">
              {navTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id as typeof tab);
                    setMobileMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    tab === t.id ? "bg-[#4263FF] text-white" : "bg-white/5 text-[#AAB4C8] hover:text-white"
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[2200px]:max-w-[1760px] min-[3200px]:max-w-[2160px]">
        {/* OVERVIEW TAB */}
        {tab === "overview" && overview && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {[
                {
                  href: "/admin/overview/registered-users",
                  label: "Registered User Accounts",
                  val: overview.total_users ?? 0,
                  sub: `${overview.users_without_registration ?? 0} pending challenge entry`,
                },
                { href: "/admin/overview/total-registrations", label: "Total Registrations", val: overview.total_registrations },
                { href: "/admin/overview/confirmed-registrations", label: "Confirmed Registrations", val: overview.confirmed_registrations },
                { href: "/admin/overview/pending-registrations", label: "Pending / In-Progress", val: overview.pending_registrations },
                { href: "/admin/overview/verified-revenue", label: "Verified Revenue", val: `₹${fmt(overview.verified_revenue_inr)}` },
                { href: "/admin/overview/tier-breakdown", label: "Solo / Team 2 / Team 4", val: `${overview.solo_registrations} / ${overview.team2_registrations} / ${overview.team4_registrations}` },
                { href: "/admin/overview/college-students", label: "College Students", val: overview.student_registrations },
                { href: "/admin/overview/professionals-freelancers", label: "Professionals / Freelancers", val: `${overview.working_professionals} / ${overview.freelancer_registrations}` },
                { href: "/admin/overview/conversion-funnel", label: "Conversion Rate", val: `${overview.funnel.conversion_rate.toFixed(1)}%` },
              ].map((kpi) => (
                <Link
                  key={kpi.label}
                  href={kpi.href}
                  className="group glass-panel rounded-2xl border border-white/10 p-5 transition hover:border-[#00D4FF]/50 hover:bg-[#101A36]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[#AAB4C8]">{kpi.label}</p>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7D8AA4] transition group-hover:text-[#00D4FF]" />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-white">{kpi.val}</p>
                  {kpi.sub && <p className="mt-1 text-[11px] text-[#7D8AA4]">{kpi.sub}</p>}
                </Link>
              ))}
            </div>

            {/* Demand & Willingness Forecast Strip */}
            <div className="glass-panel rounded-2xl border border-[#00D4FF]/25 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#00D4FF]">
                  Payment Gate &amp; Pre-Activation Revenue Forecast
                </h2>
                <span className="text-[11px] text-[#AAB4C8]">
                  Click any card to inspect full team details
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                  href="/admin/overview/willing-yes"
                  className="group rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 transition hover:border-[#00D4FF]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#AAB4C8]">Willing to Pay (YES)</p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                  </div>
                  <p className="mt-1.5 text-2xl font-extrabold text-emerald-300">{overview.willing_yes_count ?? 0}</p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">
                    {overview.willing_no_count ?? 0} declined • {overview.willing_pending_count ?? 0} pending
                  </p>
                </Link>
                <Link
                  href="/admin/overview/projected-revenue"
                  className="group rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 transition hover:border-[#00D4FF]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#AAB4C8]">Projected Unpaid Initial Revenue</p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                  </div>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#00D4FF]">
                    ₹{fmt(overview.projected_initial_revenue_inr ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">From Willing-YES teams before unlock</p>
                </Link>
                <Link
                  href="/admin/overview/under-review"
                  className="group rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 transition hover:border-[#00D4FF]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#AAB4C8]">Under Review Queue</p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                  </div>
                  <p className="mt-1.5 text-2xl font-extrabold text-amber-300">{overview.under_review_count ?? 0}</p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">
                    {overview.waitlisted_count ?? 0} waitlisted • {overview.rejected_count ?? 0} rejected
                  </p>
                </Link>
                <Link
                  href="/admin/overview/payment-windows"
                  className="group rounded-xl border border-white/10 bg-[#080D1B]/70 p-4 transition hover:border-[#00D4FF]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#AAB4C8]">Unlocked vs Expired Windows</p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                  </div>
                  <p className="mt-1.5 text-2xl font-extrabold text-white">
                    {overview.payment_eligible_count ?? 0} / {overview.payment_expired_count ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAB4C8]">Active eligible vs expired slots</p>
                </Link>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">Challenge Distribution</h2>
                  <Link
                    href="/admin/overview/challenge-distribution"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D4FF] hover:underline"
                  >
                    View all <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {(overview.challenge_distribution || []).map((c) => {
                    const max = Math.max(...(overview.challenge_distribution || []).map((x) => x.count), 1);
                    return (
                      <Link
                        key={c.label}
                        href={`/admin/overview/challenge-distribution?sector=${encodeURIComponent(c.label)}`}
                        className="block rounded-lg p-1.5 transition hover:bg-white/5"
                      >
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
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-base font-bold text-white">Registration Funnel &amp; Payment Health</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <Link
                    href="/admin/overview/conversion-funnel"
                    className="group rounded-xl bg-white/5 p-3 transition hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[#AAB4C8]">Website Visitors</p>
                      <ArrowUpRight className="h-3 w-3 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                    </div>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.website_visitors}</p>
                  </Link>
                  <Link
                    href="/admin/overview/conversion-funnel"
                    className="group rounded-xl bg-white/5 p-3 transition hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[#AAB4C8]">Registration Started</p>
                      <ArrowUpRight className="h-3 w-3 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                    </div>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.registration_started}</p>
                  </Link>
                  <Link
                    href="/admin/overview/abandoned-drafts"
                    className="group rounded-xl bg-white/5 p-3 transition hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[#AAB4C8]">Abandoned Drafts</p>
                      <ArrowUpRight className="h-3 w-3 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                    </div>
                    <p className="mt-1 text-lg font-bold">{overview.funnel.abandoned_drafts}</p>
                  </Link>
                  <Link
                    href="/admin/overview/payment-health"
                    className="group rounded-xl bg-white/5 p-3 transition hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[#AAB4C8]">Payment Success Rate</p>
                      <ArrowUpRight className="h-3 w-3 text-[#7D8AA4] group-hover:text-[#00D4FF]" />
                    </div>
                    <p className="mt-1 text-lg font-bold text-emerald-400">
                      {overview.funnel.payment_success_rate.toFixed(1)}%
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REGISTRATIONS TAB */}
        {tab === "registrations" && (
          <div className="space-y-6">
            {overview && (
              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                {[
                  { key: "", label: "All Entries", count: overview.total_registrations },
                  { key: "solo", label: "Individual (Solo)", count: overview.solo_registrations },
                  { key: "team_2", label: "2-Member Groups", count: overview.team2_registrations },
                  { key: "team_4", label: "4-Member Groups", count: overview.team4_registrations },
                ].map((item) => {
                  const active = filters.type === item.key;
                  return (
                    <button
                      key={item.key || "all"}
                      type="button"
                      onClick={() => {
                        const nextFilters = { ...filters, type: item.key };
                        setFilters(nextFilters);
                        loadRegistrations(1, nextFilters);
                      }}
                      className={`glass-panel rounded-xl border px-4 py-3 text-left transition ${
                        active
                          ? "border-[#00D4FF] bg-[#00D4FF]/15"
                          : "border-white/10 hover:border-white/25"
                      }`}
                    >
                      <p className="text-[#AAB4C8]">{item.label}</p>
                      <p className="mt-1 text-xl font-extrabold text-white">{item.count}</p>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
              <div className="relative w-full min-w-0 sm:flex-1 sm:min-w-[200px]">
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
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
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
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Types</option>
                <option value="solo">Solo</option>
                <option value="team_2">Team of 2</option>
                <option value="team_4">Team of 4</option>
              </select>
              <select
                value={filters.registration_status}
                onChange={(e) => setFilters({ ...filters, registration_status: e.target.value })}
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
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
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
              >
                <option value="">All Seat Priority</option>
                <option value="YES">Priority: CONFIRMED</option>
                <option value="PENDING">Priority: PENDING</option>
                <option value="NO">Priority: SKIPPED</option>
              </select>
              <select
                value={filters.payment_status}
                onChange={(e) => setFilters({ ...filters, payment_status: e.target.value })}
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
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
                className="w-full min-w-0 sm:w-auto rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs text-white"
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
                    <th className="p-3.5">Participant / Team</th>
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
                        <p className="font-semibold text-white">
                          {r.registration_type === "solo" ? r.leader_name : r.team_name || r.leader_name}
                        </p>
                        <p className="text-[#AAB4C8]">{r.team_leader_email} • {r.leader_state}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="text-white">{r.challenge_sector}</p>
                        <p className="uppercase text-[10px] text-[#AAB4C8]">
                          {r.registration_type === "solo" ? "Individual (Solo)" : r.registration_type.replace("_", " ")}
                        </p>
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
                      <td className="p-3.5 space-y-1.5">
                        <Link
                          href={`/admin/registrations/${r.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#00D4FF] hover:underline"
                        >
                          {r.registration_type === "solo" ? "View Entry & Proposal" : "View Team & Proposal"} <ArrowUpRight className="h-3 w-3" />
                        </Link>
                        {canGatePayment && r.registration_status !== "CONFIRMED" && r.payment_status !== "SUCCESS" && (
                          <div>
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
                          </div>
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
            <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
              <input
                type="search"
                value={payFilters.search}
                onChange={(e) => setPayFilters({ ...payFilters, search: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    loadPayments(1, payFilters);
                  }
                }}
                placeholder="Search Order ID, Reg Code, Email, Team or Challenge..."
                className="w-full min-w-0 sm:min-w-[220px] sm:flex-1 rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white placeholder:text-[#7D8AA4]"
              />
              <select
                value={payFilters.challenge_slug}
                onChange={(e) => {
                  const next = { ...payFilters, challenge_slug: e.target.value };
                  setPayFilters(next);
                  loadPayments(1, next);
                }}
                aria-label="Filter payments by challenge"
                className="w-full min-w-0 sm:w-auto max-w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              >
                <option value="">All Challenges</option>
                {challenges.map((ch) => (
                  <option key={ch.slug} value={ch.slug}>
                    {ch.sector}: {ch.title}
                  </option>
                ))}
              </select>
              <select
                value={payFilters.payment_stage}
                onChange={(e) => {
                  const next = { ...payFilters, payment_stage: e.target.value };
                  setPayFilters(next);
                  loadPayments(1, next);
                }}
                aria-label="Filter payments by stage"
                className="w-full min-w-0 sm:w-auto max-w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              >
                <option value="">All Stages</option>
                <option value="INITIAL">INITIAL (Round 1 Fee)</option>
                <option value="SELECTION">SELECTION (Round 2 Fee)</option>
              </select>
              <select
                value={payFilters.status}
                onChange={(e) => {
                  const next = { ...payFilters, status: e.target.value };
                  setPayFilters(next);
                  loadPayments(1, next);
                }}
                aria-label="Filter payments by status"
                className="w-full min-w-0 sm:w-auto max-w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              >
                <option value="">All Statuses</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="PENDING">PENDING</option>
                <option value="CREATED">CREATED</option>
                <option value="FAILED">FAILED</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
              <button
                type="button"
                onClick={() => loadPayments(1, payFilters)}
                className="rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#4263FF]/80"
              >
                Filter
              </button>
              {(payFilters.search || payFilters.challenge_slug || payFilters.payment_stage || payFilters.status) && (
                <button
                  type="button"
                  onClick={() => {
                    const cleared = { search: "", challenge_slug: "", payment_stage: "", status: "" };
                    setPayFilters(cleared);
                    loadPayments(1, cleared);
                  }}
                  className="rounded-xl border border-white/15 px-3 py-2 text-[#AAB4C8] hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="glass-panel overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#AAB4C8]">
                  <tr>
                    <th className="p-3.5">Order ID</th>
                    <th className="p-3.5">Challenge Track</th>
                    <th className="p-3.5">Reg Code</th>
                    <th className="p-3.5">Participant / Team</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Provider / Tx Ref</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-[#AAB4C8]">
                        No payments match the selected filters.
                      </td>
                    </tr>
                  ) : payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-mono text-white">
                        <div>{p.order_id}</div>
                        {p.payment_stage && (
                          <span className="inline-block mt-0.5 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#00D4FF]">
                            {p.payment_stage === "SELECTION" ? "ROUND 2 SELECTION" : "ROUND 1 INITIAL"}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 max-w-[220px]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#00D4FF]">
                          {p.challenge_sector || "Challenge"}
                        </div>
                        <div className="font-medium text-white truncate" title={p.challenge_title || ""}>
                          {p.challenge_title || "—"}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-[#00D4FF]">{p.registration_code}</td>
                      <td className="p-3.5 text-[#AAB4C8]">
                        <div>{p.team_leader_email}</div>
                        {p.team_name && (
                          <div className="text-[10px] text-[#7D8AA4]">{p.team_name}</div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div>₹{p.amount}</div>
                        {p.refund_amount ? (
                          <div className="text-[10px] text-rose-300">Refund: ₹{p.refund_amount}</div>
                        ) : null}
                      </td>
                      <td className="p-3.5">
                        <div>{p.provider} / {p.transaction_id || "-"}</div>
                        {p.refund_id && (
                          <div className="font-mono text-[10px] text-rose-300">Ref: {p.refund_id}</div>
                        )}
                      </td>
                      <td className="p-3.5 font-bold">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                            p.payment_status === "SUCCESS"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : p.payment_status === "REFUNDED" || p.payment_status === "FAILED"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-amber-500/20 text-amber-200"
                          }`}
                        >
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.payment_status !== "SUCCESS" && p.payment_status !== "REFUNDED" && (
                            <button
                              type="button"
                              onClick={() => setReconcileOrder(p.order_id)}
                              className="rounded bg-[#4263FF]/30 px-2.5 py-1 text-[#00D4FF] hover:bg-[#4263FF]/50"
                            >
                              Reconcile
                            </button>
                          )}
                          {p.payment_status === "SUCCESS" && !p.refund_id && (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTarget({ order_id: p.order_id, amount: p.amount });
                                setRefundForm({ amount_inr: String(p.amount), reason: "" });
                              }}
                              className="rounded bg-rose-500/20 px-2.5 py-1 text-rose-300 hover:bg-rose-500/35"
                            >
                              Refund
                            </button>
                          )}
                          {p.payment_status === "SUCCESS" && p.refund_id && (
                            <span className="text-[11px] text-amber-300">Refund Pending</span>
                          )}
                        </div>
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

            {refundTarget && (
              <form onSubmit={handleInitiateRefund} noValidate className="glass-panel rounded-2xl border border-rose-500/35 p-6 space-y-4">
                <h3 className="text-base font-bold text-white">
                  Initiate Gateway Refund ({refundTarget.order_id})
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Refund Amount (₹ INR, max ₹{refundTarget.amount}) *</label>
                    <input
                      type="number"
                      min={1}
                      max={refundTarget.amount}
                      required
                      value={refundForm.amount_inr}
                      onChange={(e) => setRefundForm({ ...refundForm, amount_inr: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[#AAB4C8]">Refund Reason * (3–500 chars)</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={500}
                      placeholder="e.g. Squad withdrew before Round 1 or late payment reversal"
                      value={refundForm.reason}
                      onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={refundBusy}
                    className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    {refundBusy ? "Initiating Refund..." : "Confirm Audit-Logged Refund"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRefundTarget(null); setRefundForm({ amount_inr: "", reason: "" }); }}
                    className="text-xs text-[#AAB4C8]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Open Payment Exceptions Queue */}
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Open Payment Exceptions ({paymentExceptions.length})
                  </h3>
                  <p className="text-xs text-[#AAB4C8]">
                    Signature failures, amount mismatches, late post-expiry payments, and refund errors flagged for Finance review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadPaymentExceptions(excPage)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#AAB4C8] hover:text-white"
                >
                  Refresh
                </button>
              </div>
              {paymentExceptions.length === 0 ? (
                <p className="text-xs text-emerald-300">No unresolved payment exceptions.</p>
              ) : (
                <div className="space-y-3">
                  {paymentExceptions.map((ex) => (
                    <div key={ex.id} className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                            {ex.code}
                          </span>
                          {ex.order_id && <span className="font-mono text-[#00D4FF]">{ex.order_id}</span>}
                          {ex.evidence_ref && <span className="font-mono text-[#AAB4C8]">Ref: {ex.evidence_ref}</span>}
                        </div>
                        <span className="text-[#7D8AA4]">{new Date(ex.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-[#DCE3F2]">{ex.details}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          maxLength={500}
                          placeholder="Resolution note (3–500 chars)..."
                          value={resolveNotes[ex.id] || ""}
                          onChange={(e) => setResolveNotes({ ...resolveNotes, [ex.id]: e.target.value })}
                          className="w-full min-w-0 sm:flex-1 sm:min-w-[200px] rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5 text-white"
                        />
                        <button
                          type="button"
                          disabled={resolveBusyId === ex.id}
                          onClick={() => handleResolveException(ex.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          {resolveBusyId === ex.id ? "Resolving..." : "Mark Resolved"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-[#AAB4C8] pt-2">
                <button
                  type="button"
                  disabled={excPage <= 1}
                  onClick={() => loadPaymentExceptions(excPage - 1)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <span>Page {excPage}</span>
                <button
                  type="button"
                  disabled={paymentExceptions.length < 20}
                  onClick={() => loadPaymentExceptions(excPage + 1)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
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
            page={subPage}
            roundFilter={subRoundFilter}
            onPageChange={(nextPage) => loadSubmissions(nextPage, subRoundFilter)}
            onFilterChange={(nextRound) => {
              setSubRoundFilter(nextRound);
              loadSubmissions(1, nextRound);
            }}
            onRefresh={() => loadSubmissions(subPage, subRoundFilter)}
          />
        )}

        {/* INQUIRIES TAB */}
        {tab === "inquiries" && (
          <AdminInquiriesPanel
            inquiries={inquiries}
            canEdit={canConfig}
            page={inqPage}
            statusFilter={inqStatusFilter}
            onPageChange={(nextPage) => loadInquiries(nextPage, inqStatusFilter)}
            onFilterChange={(nextStatus) => {
              setInqStatusFilter(nextStatus);
              loadInquiries(1, nextStatus);
            }}
            onRefresh={() => loadInquiries(inqPage, inqStatusFilter)}
          />
        )}

        {/* NOTIFICATIONS & AUDIT LOGS TAB */}
        {tab === "operations" && (
          <AdminOperationsPanel
            notifications={notifications}
            auditLogs={auditLogs}
            canSend={canConfig}
            notifPage={notifPage}
            notifStatusFilter={notifStatusFilter}
            notifSearch={notifSearch}
            notifCounts={notifCounts}
            auditPage={auditPage}
            onNotifPageChange={(nextPage) => loadNotifications(nextPage)}
            onNotifFilterChange={(nextStatus) => {
              setNotifStatusFilter(nextStatus);
              loadNotifications(1, nextStatus, notifSearch);
            }}
            onNotifSearchChange={(nextSearch) => {
              setNotifSearch(nextSearch);
              loadNotifications(1, notifStatusFilter, nextSearch);
            }}
            onAuditPageChange={(nextPage) => loadAuditLogs(nextPage)}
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

        {/* PRICING & TIERS TAB (Dedicated Finance/Event Normalized APIs) */}
        {tab === "pricing" && (canConfig || canFinance) && eventCfg && (
          <AdminPricingPanel
            eventCfg={eventCfg}
            onEventUpdated={(updated) => {
              setEventCfg(updated);
              void triggerPublicRevalidation();
            }}
          />
        )}

        {/* EVENT CONFIG TAB (Scoped Saves + Normalized Timeline & FAQ CRUD) */}
        {tab === "config" && canConfig && eventCfg && (
          <AdminEventConfigPanel
            eventCfg={eventCfg}
            onEventUpdated={(updated) => {
              setEventCfg(updated);
              void triggerPublicRevalidation();
            }}
          />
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
                <span>Send Payment Unlocked email to Participant(s) (paced cleanly via Priority Queue)</span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4 text-xs">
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
