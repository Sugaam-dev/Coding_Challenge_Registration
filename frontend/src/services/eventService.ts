import { ApiError, apiFetch } from "@/lib/api";
import { Challenge, ChallengeCategory, EventConfig, RegistrationTier, TimelineStage } from "@/types";

export interface CurrentEventPayload {
  event: EventConfig;
  challenges: Challenge[];
  categories?: ChallengeCategory[];
}

export async function fetchCurrentEvent(): Promise<CurrentEventPayload> {
  return apiFetch<CurrentEventPayload>("/events/current", {
    skipRefresh: true,
  });
}

export async function fetchChallengeBySlug(slug: string): Promise<Challenge | null> {
  try {
    const res = await apiFetch<{ challenge: Challenge }>(`/challenges/${encodeURIComponent(slug)}`, {
      skipRefresh: true,
    });
    return res.challenge;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

function getServerApiBase(): string {
  return (
    process.env.INTERNAL_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:8080/api/v1"
  );
}

export async function getServerCurrentEvent(): Promise<CurrentEventPayload | null> {
  try {
    const res = await fetch(`${getServerApiBase()}/events/current`, {
      next: { revalidate: 3600, tags: ["event-data"] },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: CurrentEventPayload };
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function getServerChallengeBySlug(slug: string): Promise<Challenge | null> {
  try {
    const res = await fetch(
      `${getServerApiBase()}/challenges/${encodeURIComponent(slug)}`,
      { next: { revalidate: 3600, tags: ["event-data"] } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: { challenge?: Challenge };
    };
    return json?.data?.challenge ?? null;
  } catch {
    return null;
  }
}

export async function triggerPublicRevalidation(slug?: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch("/api/revalidate", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(slug ? { slug } : {}),
    });
  } catch {
    // Non-fatal: SSE still updates connected clients immediately
  }
}

export function getActiveRegistrationTiers(ev: EventConfig | null | undefined): RegistrationTier[] {
  if (!ev?.registration_tiers || ev.registration_tiers.length === 0) {
    return [];
  }
  return ev.registration_tiers
    .filter((t) => t.is_active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export function getEventTimeline(ev: EventConfig | null | undefined): TimelineStage[] {
  if (!ev?.timeline || ev.timeline.length === 0) {
    return [];
  }
  return ev.timeline;
}

export function calcGSTPreview(baseINR: number, gstRate: number): { gst: number; total: number } {
  if (baseINR <= 0) return { gst: 0, total: 0 };
  if (gstRate <= 0) return { gst: 0, total: baseINR };
  const gst = Math.round((baseINR * gstRate) / 100);
  return { gst, total: baseINR + gst };
}

export function getTierFeeBreakdown(tier: RegistrationTier, gstRate: number) {
  const initTotal = tier.initial_fee_inr ?? tier.fee_inr ?? 0;
  const selTotal = tier.selection_fee_inr ?? 0;
  const hasExplicitInit =
    (tier.initial_base_fee_inr ?? 0) > 0 || (tier.initial_gst_inr ?? 0) > 0;
  const initBase = hasExplicitInit
    ? tier.initial_base_fee_inr!
    : gstRate > 0 && initTotal > 0
      ? Math.round((initTotal * 100) / (100 + gstRate))
      : initTotal;
  const initGST = hasExplicitInit ? (tier.initial_gst_inr ?? 0) : Math.max(0, initTotal - initBase);

  const hasExplicitSel =
    (tier.selection_base_fee_inr ?? 0) > 0 || (tier.selection_gst_inr ?? 0) > 0;
  const selBase = hasExplicitSel
    ? tier.selection_base_fee_inr!
    : gstRate > 0 && selTotal > 0
      ? Math.round((selTotal * 100) / (100 + gstRate))
      : selTotal;
  const selGST = hasExplicitSel ? (tier.selection_gst_inr ?? 0) : Math.max(0, selTotal - selBase);

  return {
    initBase,
    initGST,
    initTotal,
    selBase,
    selGST,
    selTotal,
    gstRate,
  };
}

export function trackAnalyticsEvent(
  event_name: string,
  extra?: { page_path?: string; challenge_slug?: string; registration_type?: string }
) {
  if (typeof window === "undefined") return;
  const pagePath = extra?.page_path || window.location.pathname;
  if (pagePath.startsWith("/admin")) return;
  try {
    if (window.localStorage.getItem("pmrg_admin_session") === "1") return;
  } catch {
    // Ignore storage access errors
  }

  let fp: string | null = null;
  try {
    fp = window.localStorage.getItem("pmrg_fp") || window.sessionStorage.getItem("pmrg_fp");
    if (!fp) {
      fp = Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    window.localStorage.setItem("pmrg_fp", fp);
  } catch {
    fp = Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  void apiFetch("/analytics/track", {
    method: "POST",
    skipRefresh: true,
    body: JSON.stringify({
      event_name,
      session_fingerprint: fp,
      page_path: pagePath,
      challenge_slug: extra?.challenge_slug || "",
      registration_type: extra?.registration_type || "",
    }),
  }).catch(() => {});
}
