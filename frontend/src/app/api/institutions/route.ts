import { NextRequest, NextResponse } from "next/server";
import { getAllCollegesAndUniversities, getCollegesByState, IndianCollegeRecord } from "indian-colleges";
import { DESIGN_TOKENS } from "@/lib/tokens";
import { SUPPLEMENT_INSTITUTIONS } from "@/data/indianInstitutionsSupplement";

export interface InstitutionOption {
  value: string;
  label: string;
  state?: string;
  district?: string;
}

interface IndexedInstitution extends InstitutionOption {
  searchLower: string;
}

let cachedCatalog: IndexedInstitution[] | null = null;
let catalogBuildPromise: Promise<IndexedInstitution[]> | null = null;

// Normalize non-standard state spellings present in the indian-colleges JSON dataset.
const STATE_NORMALIZE_MAP: Record<string, string> = {
  chhatisgarh: "Chhattisgarh",
  uttrakhand: "Uttarakhand",
  "andaman & nicobar islands": "Andaman and Nicobar Islands",
  "dadra & nagar haveli": "Dadra and Nagar Haveli and Daman and Diu",
  "daman & diu": "Dadra and Nagar Haveli and Daman and Diu",
};

const RAW_DATASET_STATE_QUERIES: string[] = [
  ...DESIGN_TOKENS.indianStates,
  "Chhatisgarh",
  "Uttrakhand",
  "Andaman & Nicobar Islands",
  "Dadra & Nagar Haveli",
  "Daman & Diu",
];

const STOP_WORDS = new Set(["of", "and", "the", "for", "in", "at", "to", "a", "on"]);

function normalizeStateName(raw?: string): string | undefined {
  const trimmed = (raw || "").trim();
  if (!trimmed) return undefined;
  return STATE_NORMALIZE_MAP[trimmed.toLowerCase()] || trimmed;
}

function cleanInstitutionName(raw: string): string {
  return raw
    .replace(/\s*\(Id:\s*[UC]-\d+\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function buildAcronym(name: string): string {
  const words = name
    .replace(/[(),.&/-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP_WORDS.has(w.toLowerCase()));
  if (words.length < 2) return "";
  return words.map((w) => w[0]).join("").toLowerCase();
}

// Handles both ESM async exports and CJS synchronous array returns safely.
async function safeInvoke<T>(fn: () => T | Promise<T>, fallback: T): Promise<T> {
  try {
    return await Promise.resolve(fn());
  } catch {
    return fallback;
  }
}

async function getCatalog(): Promise<IndexedInstitution[]> {
  if (cachedCatalog) return cachedCatalog;
  if (catalogBuildPromise) return catalogBuildPromise;

  catalogBuildPromise = (async () => {
    const byKey = new Map<string, IndexedInstitution>();
    const addItem = (nameRaw: string, stateRaw?: string, districtRaw?: string, aliases?: string[]) => {
      const value = cleanInstitutionName(nameRaw);
      if (!value || value.length < 3) return;
      const key = value.toLowerCase();
      const state = normalizeStateName(stateRaw);
      const district = (districtRaw || "").trim() || undefined;
      const aliasStr = (aliases || []).join(" ");
      const acronym = buildAcronym(value);

      const existing = byKey.get(key);
      if (existing) {
        if (!existing.state && state) existing.state = state;
        if (!existing.district && district) existing.district = district;
        if (aliasStr) {
          existing.searchLower = `${existing.searchLower} ${aliasStr}`.toLowerCase();
        }
        return;
      }

      const loc = [district, state].filter(Boolean).join(", ");
      const label = loc ? `${value} (${loc})` : value;
      byKey.set(key, {
        value,
        label,
        state,
        district,
        searchLower: `${value} ${loc} ${acronym} ${aliasStr}`.toLowerCase(),
      });
    };

    // 1. Premier Institutes & Universities Supplement (IITs, NITs, IIITs, IISc, IISERs, IIMs, Private/State Universities)
    for (const s of SUPPLEMENT_INSTITUTIONS) {
      addItem(s.value, s.state, s.district, s.aliases);
    }

    // 2. Load structured state records from indian-colleges (handles both sync CJS & async ESM)
    const stateResults: IndianCollegeRecord[][] = await Promise.all(
      RAW_DATASET_STATE_QUERIES.map((st) => safeInvoke(() => getCollegesByState(st), [] as IndianCollegeRecord[]))
    );
    for (const rows of stateResults) {
      for (const row of rows) {
        if (row.university) addItem(row.university, row.state);
        if (row.college) addItem(row.college, row.state, row.district);
      }
    }

    // 3. Backfill any remaining entries from the full dataset
    const allNames = await safeInvoke(() => getAllCollegesAndUniversities(), [] as string[]);
    for (const rawName of allNames) {
      addItem(rawName);
    }

    cachedCatalog = Array.from(byKey.values());
    return cachedCatalog;
  })();

  return catalogBuildPromise;
}

async function fetchBackendCustomInstitutions(q: string, state: string): Promise<IndexedInstitution[]> {
  try {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8080/api/v1").replace(/\/+$/, "");
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (state) params.set("state", state);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${apiBase}/institutions/custom?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: { institutions?: Array<{ name: string; city?: string; state?: string }> };
      institutions?: Array<{ name: string; city?: string; state?: string }>;
    };
    const rows = data.data?.institutions || data.institutions || [];
    return rows.map((r) => {
      const loc = [r.city, r.state].filter(Boolean).join(", ");
      return {
        value: r.name,
        label: loc ? `${r.name} (${loc})` : r.name,
        state: r.state || undefined,
        district: r.city || undefined,
        searchLower: `${r.name} ${loc} ${buildAcronym(r.name)}`.toLowerCase(),
      };
    });
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const stateFilter = (searchParams.get("state") || "").trim().toLowerCase();
  const limitParam = Number(searchParams.get("limit") || "35");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 5), 60) : 35;

  const [catalog, customRows] = await Promise.all([
    getCatalog(),
    fetchBackendCustomInstitutions(q, searchParams.get("state") || ""),
  ]);

  const customSeen = new Set(customRows.map((c) => c.value.toLowerCase()));
  if (!q) {
    const localInitial = stateFilter
      ? catalog.filter((item) => item.state?.toLowerCase() === stateFilter)
      : catalog.slice(0, Math.min(35, limit));
    const merged = [...customRows, ...localInitial.filter((x) => !customSeen.has(x.value.toLowerCase()))].slice(0, limit);
    return NextResponse.json({
      options: merged.map(({ value, label, state, district }) => ({ value, label, state, district })),
    });
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const exactPrefix: IndexedInstitution[] = [];
  const stateMatches: IndexedInstitution[] = [];
  const otherMatches: IndexedInstitution[] = [];

  for (const item of catalog) {
    if (customSeen.has(item.value.toLowerCase())) continue;
    if (!tokens.every((tok) => item.searchLower.includes(tok))) continue;
    if (item.value.toLowerCase().startsWith(q) || buildAcronym(item.value) === q) {
      exactPrefix.push(item);
    } else if (stateFilter && item.state?.toLowerCase() === stateFilter) {
      stateMatches.push(item);
    } else {
      otherMatches.push(item);
    }
    if (exactPrefix.length >= limit && !stateFilter) break;
  }

  const combined = [...customRows, ...exactPrefix, ...stateMatches, ...otherMatches].slice(0, limit);
  return NextResponse.json({
    options: combined.map(({ value, label, state, district }) => ({ value, label, state, district })),
  });
}
