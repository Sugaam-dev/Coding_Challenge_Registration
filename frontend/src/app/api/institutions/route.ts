import { NextRequest, NextResponse } from "next/server";
import { getAllCollegesAndUniversities, getCollegesByState, IndianCollegeRecord } from "indian-colleges";
import { DESIGN_TOKENS } from "@/lib/tokens";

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

function cleanInstitutionName(raw: string): string {
  return raw
    .replace(/\s*\(Id:\s*[UC]-\d+\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

const FEATURED_INSTITUTIONS: InstitutionOption[] = [
  { value: "Indian Institute of Technology Delhi", label: "Indian Institute of Technology Delhi (New Delhi, Delhi)", state: "Delhi", district: "New Delhi" },
  { value: "Indian Institute of Technology Bombay", label: "Indian Institute of Technology Bombay (Mumbai, Maharashtra)", state: "Maharashtra", district: "Mumbai" },
  { value: "Indian Institute of Technology Madras", label: "Indian Institute of Technology Madras (Chennai, Tamil Nadu)", state: "Tamil Nadu", district: "Chennai" },
  { value: "Indian Institute of Technology Kanpur", label: "Indian Institute of Technology Kanpur (Kanpur, Uttar Pradesh)", state: "Uttar Pradesh", district: "Kanpur Nagar" },
  { value: "Indian Institute of Technology Kharagpur", label: "Indian Institute of Technology Kharagpur (Kharagpur, West Bengal)", state: "West Bengal", district: "Paschim Medinipur" },
  { value: "Indian Institute of Technology Roorkee", label: "Indian Institute of Technology Roorkee (Roorkee, Uttarakhand)", state: "Uttarakhand", district: "Haridwar" },
  { value: "National Institute of Technology Tiruchirappalli", label: "National Institute of Technology Tiruchirappalli (Tiruchirappalli, Tamil Nadu)", state: "Tamil Nadu", district: "Tiruchirappalli" },
  { value: "National Institute of Technology Karnataka, Surathkal", label: "National Institute of Technology Karnataka, Surathkal (Mangaluru, Karnataka)", state: "Karnataka", district: "Dakshina Kannada" },
  { value: "Birla Institute of Technology & Science, Pilani", label: "Birla Institute of Technology & Science, Pilani (Pilani, Rajasthan)", state: "Rajasthan", district: "Jhunjhunu" },
  { value: "Vellore Institute of Technology", label: "Vellore Institute of Technology (Vellore, Tamil Nadu)", state: "Tamil Nadu", district: "Vellore" },
  { value: "Delhi Technological University", label: "Delhi Technological University (New Delhi, Delhi)", state: "Delhi", district: "New Delhi" },
  { value: "Jadavpur University", label: "Jadavpur University (Kolkata, West Bengal)", state: "West Bengal", district: "Kolkata" },
  { value: "Anna University, Chennai", label: "Anna University, Chennai (Chennai, Tamil Nadu)", state: "Tamil Nadu", district: "Chennai" },
  { value: "SRM Institute of Science and Technology", label: "SRM Institute of Science and Technology (Chennai, Tamil Nadu)", state: "Tamil Nadu", district: "Chengalpattu" },
  { value: "Manipal Academy of Higher Education", label: "Manipal Academy of Higher Education (Manipal, Karnataka)", state: "Karnataka", district: "Udupi" },
];

async function getCatalog(): Promise<IndexedInstitution[]> {
  if (cachedCatalog) return cachedCatalog;
  if (catalogBuildPromise) return catalogBuildPromise;

  catalogBuildPromise = (async () => {
    const byKey = new Map<string, IndexedInstitution>();
    const addItem = (nameRaw: string, state?: string, district?: string) => {
      const value = cleanInstitutionName(nameRaw);
      if (!value || value.length < 3) return;
      const key = value.toLowerCase();
      if (byKey.has(key)) return;
      const loc = [district, state].filter(Boolean).join(", ");
      const label = loc ? `${value} (${loc})` : value;
      byKey.set(key, {
        value,
        label,
        state: state || undefined,
        district: district || undefined,
        searchLower: `${value} ${loc}`.toLowerCase(),
      });
    };

    for (const f of FEATURED_INSTITUTIONS) {
      addItem(f.value, f.state, f.district);
    }

    // Load structured state records (includes state + district)
    const stateResults: IndianCollegeRecord[][] = await Promise.all(
      DESIGN_TOKENS.indianStates.map((st) => getCollegesByState(st).catch(() => [] as IndianCollegeRecord[]))
    );
    for (const rows of stateResults) {
      for (const row of rows) {
        if (row.university) addItem(row.university, row.state);
        if (row.college) addItem(row.college, row.state, row.district);
      }
    }

    // Backfill any union territories / remaining entries from the full dataset
    const allNames = await getAllCollegesAndUniversities().catch(() => [] as string[]);
    for (const rawName of allNames) {
      addItem(rawName);
    }

    cachedCatalog = Array.from(byKey.values());
    return cachedCatalog;
  })();

  return catalogBuildPromise;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const stateFilter = (searchParams.get("state") || "").trim().toLowerCase();
  const limitParam = Number(searchParams.get("limit") || "35");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 5), 60) : 35;

  const catalog = await getCatalog();

  if (!q) {
    const initial = stateFilter
      ? catalog.filter((item) => item.state?.toLowerCase() === stateFilter).slice(0, limit)
      : catalog.slice(0, Math.min(20, limit));
    return NextResponse.json({
      options: initial.map(({ value, label, state, district }) => ({ value, label, state, district })),
    });
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const exactPrefix: IndexedInstitution[] = [];
  const stateMatches: IndexedInstitution[] = [];
  const otherMatches: IndexedInstitution[] = [];

  for (const item of catalog) {
    if (!tokens.every((tok) => item.searchLower.includes(tok))) continue;
    if (item.value.toLowerCase().startsWith(q)) {
      exactPrefix.push(item);
    } else if (stateFilter && item.state?.toLowerCase() === stateFilter) {
      stateMatches.push(item);
    } else {
      otherMatches.push(item);
    }
    if (exactPrefix.length >= limit && !stateFilter) break;
  }

  const combined = [...exactPrefix, ...stateMatches, ...otherMatches].slice(0, limit);
  return NextResponse.json({
    options: combined.map(({ value, label, state, district }) => ({ value, label, state, district })),
  });
}
