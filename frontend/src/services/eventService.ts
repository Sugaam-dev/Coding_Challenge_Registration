import { apiFetch } from "@/lib/api";
import { Challenge, ChallengeCategory, EventConfig, RegistrationTier, TimelineStage } from "@/types";

export const FALLBACK_EVENT: EventConfig = {
  id: "11111111-1111-1111-1111-111111111111",
  slug: "pmrg-code-for-society",
  name: "All-India Innovation Code Challenge",
  organiser: "PMRG Solutions",
  tagline: "30 Days. Real Problems. Meaningful Innovation.",
  description:
    "An All-India Innovation Challenge where technology meets real-world impact. Choose a challenge, build a solution, and create something that matters.",
  is_registration_open: true,
  registration_capacity: null,
  registration_deadline: null,
  event_start_date: null,
  finale_date: null,
  finale_venue: null,
  solo_fee_inr: 999,
  team2_fee_inr: 1499,
  team4_fee_inr: 1999,
  gst_rate_percent: 18,
  prize_pool_total_inr: 100000,
  prize_pool_confirmed: false,
  prizes: [
    { rank: 1, title: "First Place", amount_inr: 50000, status: "proposed" },
    { rank: 2, title: "Second Place", amount_inr: 25000, status: "proposed" },
    { rank: 3, title: "Third Place", amount_inr: 15000, status: "proposed" },
    { rank: 4, title: "Community Impact Award", amount_inr: 10000, status: "proposed" },
  ],
  faqs: [
    {
      q: "Who can participate?",
      a: "Registration is open across India to diploma students, undergraduate and postgraduate students, recent graduates, working professionals, freelancers, independent developers, and technology enthusiasts.",
    },
    {
      q: "Can working professionals participate?",
      a: "Yes. Working professionals, freelancers, and independent developers are warmly welcome to participate either individually or as part of a team.",
    },
    {
      q: "Can students from different colleges form a team?",
      a: "Yes. Teams do not need to belong to the same college or organisation, and mixed teams of students and working professionals are allowed.",
    },
    {
      q: "Can I participate individually?",
      a: "Yes. You can register as a Solo participant (1 member) for ₹999.",
    },
    {
      q: "Can I register with two or four members?",
      a: "Yes. We offer Team of Two (2 members, ₹1,499) and Team of Four (4 members, ₹1,999). All team members must work on the same selected challenge.",
    },
    {
      q: "Is AI compulsory?",
      a: "No. AI is completely optional. You may use conventional software engineering, web or mobile development, cloud technologies, AI/ML, or any appropriate stack.",
    },
    {
      q: "Can I change my challenge?",
      a: "Before completing payment, you can freely change your selected challenge in your registration draft. Once confirmed, challenge changes require an authorised review.",
    },
    {
      q: "What happens after registration?",
      a: "Once payment is verified, you receive a unique Registration ID, downloadable confirmation PDF, and access to your Participant Dashboard.",
    },
    {
      q: "What is the refund policy?",
      a: "Official refund policy details will be published here once finalised by PMRG Solutions.",
    },
    {
      q: "What are the deliverables?",
      a: "Round 1 requires a one-page problem pitch proposal. Shortlisted Round 2 teams submit a working prototype, setup notes, test results, and a three-minute demo video. Round 3 finalists present a five-minute live demo.",
    },
    {
      q: "Is physical attendance mandatory?",
      a: "Rounds 1 and 2 are conducted virtually. Round 3 (Finale and Awards) is planned as an in-person event; final venue and attendance details will be announced by PMRG Solutions.",
    },
    {
      q: "How will winners be selected?",
      a: "Entries are evaluated on problem understanding, practical execution, reliability during live demonstration, usability, and measurable societal impact.",
    },
  ],
  contact_email: null,
  contact_phone: null,
  social_links: {},
  announcement_banner: null,
  refund_policy: "Official refund policy details will be published here once finalised by PMRG Solutions.",
  terms_version: "v1.0",
  privacy_version: "v1.0",
};

export const FALLBACK_CHALLENGES: Challenge[] = [
  {
    id: "c1",
    event_id: FALLBACK_EVENT.id,
    slug: "medicine",
    code: "CHALLENGE 01",
    sector: "MEDICINE",
    title: "Help a Patient Collect a Prescribed Medicine After a Stock-Out",
    short_summary:
      "Connect dispensaries to verify exact medicine availability, reserve the last pack atomically, issue a pickup code, and record patient collection.",
    problem_statement:
      "Patients sometimes visit multiple dispensaries to find prescribed medicines. When one dispensary runs out of stock, patients need a reliable way to locate the exact medicine elsewhere.",
    what_to_build: [
      "Connect two dispensaries so a pharmacist can confirm the exact medicine",
      "Check real-time stock availability across connected dispensaries",
      "Reserve the medicine atomically with a unique pickup code",
      "Record successful collection by the patient",
    ],
    expected_features: [
      "Exact medicine matching (composition, strength, form)",
      "Atomic stock reservation preventing double-booking",
      "Reservation cancellation and instant stock release",
      "Pickup code verification and collection recording",
    ],
    live_demo_scenario: {
      title: "Concurrent Reservation & Recovery Demo",
      steps: [
        "Send two requests for the last available medicine pack.",
        "Accept one reservation and return a pickup code.",
        "Prevent a second reservation for the same stock.",
        "Allow cancellation of the first reservation.",
        "Record collection by the next patient.",
      ],
    },
    expected_social_impact:
      "Reduces wasted travel time for patients, prevents dangerous treatment delays after stock-outs, and eliminates phantom inventory disappointments at local dispensaries.",
    deliverables: [
      "One-page Round 1 proposal",
      "Working dual-dispensary prototype with concurrency-safe reservation",
      "Setup notes & test results",
      "Three-minute demo video",
    ],
    accent_color: "#00D4FF",
    sort_order: 1,
  },
  {
    id: "c2",
    event_id: FALLBACK_EVENT.id,
    slug: "water",
    code: "CHALLENGE 02",
    sector: "WATER",
    title: "Allocate Tankers During a Water Shortage",
    short_summary:
      "Build a ward dispatcher allocation engine that distributes limited tanker capacity by verified demand and priority, and dynamically reassigns deliveries on breakdown.",
    problem_statement:
      "During water shortages, local authorities need to distribute limited tanker capacity across multiple areas based on verified demand and local priorities.",
    what_to_build: [
      "A water tanker allocation system for ward dispatchers",
      "Collect verified water demand from affected zones",
      "Track fleet tanker capacities and availability",
      "Prioritise locations and generate a delivery plan",
      "Reassign deliveries automatically when a tanker becomes unavailable",
    ],
    expected_features: [
      "Verified ward demand intake with priority scoring",
      "Capacity-aware tanker dispatch planner",
      "Real-time tanker out-of-service handling",
      "Clear visibility of fulfilled vs. waiting areas",
    ],
    live_demo_scenario: {
      title: "Tanker Outage & Reallocation Demo",
      steps: [
        "Take one active tanker out of service mid-plan.",
        "Automatically reassign deliveries within the remaining available capacity.",
        "Clearly display which areas are reassigned and which areas are still waiting.",
      ],
    },
    expected_social_impact:
      "Improves transparency and fairness in emergency water distribution, ensuring vulnerable wards receive timely supply despite fleet disruptions.",
    deliverables: [
      "One-page Round 1 proposal",
      "Working tanker dispatch & reallocation prototype",
      "Setup notes & test results",
      "Three-minute demo video",
    ],
    accent_color: "#4263FF",
    sort_order: 2,
  },
  {
    id: "c3",
    event_id: FALLBACK_EVENT.id,
    slug: "reading",
    code: "CHALLENGE 03",
    sector: "READING",
    title: "Help Children Catch Up on Reading",
    short_summary:
      "Create an offline-capable reading assessment and adaptive practice application in one local language that tracks learner progress over time.",
    problem_statement:
      "Children with different reading abilities require appropriate learning activities and continuous progress tracking.",
    what_to_build: [
      "An offline-capable reading assessment and practice application in one local language",
      "Assess baseline reading ability",
      "Record learner performance locally and sync when online",
      "Recommend suitable exercises",
      "Adapt learning activities dynamically based on performance",
    ],
    expected_features: [
      "Offline-first storage for low-connectivity environments",
      "Local-language phonics, word, and sentence exercises",
      "Adaptive progression from word practice to sentence practice",
      "Fresh-passage progress benchmarking",
    ],
    live_demo_scenario: {
      title: "Adaptive Progression & Pilot Measurement Demo",
      steps: [
        "Enter a new assessment result for a fictional learner.",
        "Demonstrate how the next recommended activity transitions from word practice to sentence practice.",
        "Measure reading progress using a fresh passage during a simulated pilot.",
      ],
    },
    expected_social_impact:
      "Empowers teachers, volunteers, and parents to deliver personalised foundational literacy support in local languages without requiring constant internet access.",
    deliverables: [
      "One-page Round 1 proposal",
      "Offline-capable local-language reading app prototype",
      "Setup notes & pilot test results",
      "Three-minute demo video",
    ],
    accent_color: "#8B5CF6",
    sort_order: 3,
  },
  {
    id: "c4",
    event_id: FALLBACK_EVENT.id,
    slug: "fraud",
    code: "CHALLENGE 04",
    sector: "FRAUD",
    title: "Help a Victim Report an Unauthorised Payment Quickly",
    short_summary:
      "Build a structured incident reporting assistant that extracts debit details, prepares an accurate report fast, guides victims to official channels, and records acknowledgement.",
    problem_statement:
      "People who experience unauthorised digital transactions often struggle to prepare the information needed to report the incident.",
    what_to_build: [
      "A guided reporting assistant for unauthorised payment victims",
      "Collect transaction reference, amount, and transaction timestamp",
      "Prepare a structured, ready-to-submit incident report",
      "Guide the user clearly to the official reporting channel",
      "Record a simulated acknowledgement and track preparation time",
    ],
    expected_features: [
      "Rapid extraction/entry of transaction reference, amount, and time",
      "Standardised structured incident report export",
      "Direct guidance to official cybercrime/bank reporting channels",
      "Simulated acknowledgement logging and elapsed-time measurement",
    ],
    live_demo_scenario: {
      title: "Rapid Incident Report Demo",
      steps: [
        "Start with a fictional unauthorised debit alert.",
        "Generate a complete structured incident report.",
        "Record a simulated acknowledgement.",
        "Measure and display the total time required to prepare the complete report.",
      ],
    },
    expected_social_impact:
      "Cuts down critical minutes during the golden window after digital fraud, helping victims submit accurate evidence to official authorities without confusion.",
    important_notes:
      "Important: Do not claim that the system can reverse transactions or guarantee financial recovery. Always direct users to official reporting channels.",
    deliverables: [
      "One-page Round 1 proposal",
      "Working fraud reporting assistant prototype",
      "Setup notes & timing test results",
      "Three-minute demo video",
    ],
    accent_color: "#10B981",
    sort_order: 4,
  },
];

export async function fetchCurrentEvent(): Promise<{
  event: EventConfig;
  challenges: Challenge[];
  categories?: ChallengeCategory[];
}> {
  try {
    return await apiFetch<{
      event: EventConfig;
      challenges: Challenge[];
      categories?: ChallengeCategory[];
    }>("/events/current", {
      skipRefresh: true,
    });
  } catch {
    return { event: FALLBACK_EVENT, challenges: FALLBACK_CHALLENGES, categories: [] };
  }
}

export async function fetchChallengeBySlug(slug: string): Promise<Challenge | null> {
  try {
    const res = await apiFetch<{ challenge: Challenge }>(`/challenges/${slug}`, { skipRefresh: true });
    return res.challenge;
  } catch {
    return FALLBACK_CHALLENGES.find((c) => c.slug === slug) || null;
  }
}

export function getActiveRegistrationTiers(ev: EventConfig): RegistrationTier[] {
  if (ev.registration_tiers && ev.registration_tiers.length > 0) {
    const active = ev.registration_tiers
      .filter((t) => t.is_active)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    if (active.length > 0) return active;
  }
  return [
    {
      code: "solo",
      label: "Solo Participant",
      team_size: 1,
      fee_inr: ev.solo_fee_inr,
      description: "Participate individually as a builder, student, or independent developer.",
      is_active: true,
      sort_order: 1,
    },
    {
      code: "team_2",
      label: "Team of Two",
      team_size: 2,
      fee_inr: ev.team2_fee_inr,
      description: "Pair up across colleges or organisations on a single shared challenge.",
      is_active: true,
      sort_order: 2,
    },
    {
      code: "team_4",
      label: "Team of Four",
      team_size: 4,
      fee_inr: ev.team4_fee_inr,
      description: "Full 4-member squad with mixed students and professionals allowed.",
      is_active: true,
      sort_order: 3,
    },
  ];
}

export function getEventTimeline(ev: EventConfig): TimelineStage[] {
  if (ev.timeline && ev.timeline.length > 0) {
    return ev.timeline;
  }
  return [
    {
      stage: "ROUND 1 — PROBLEM PITCH",
      title: "Problem Pitch Proposal",
      window: "Days 1–7 | Virtual",
      description: "Submit a concise 1-page architecture and societal impact pitch for your selected challenge.",
    },
    {
      stage: "ROUND 2 — BUILD AND TEST",
      title: "Working Prototype & Demo Video",
      window: "Days 8–24 | Virtual",
      description: "Shortlisted teams build a working prototype with setup notes, test results, and a 3-minute demo video.",
    },
    {
      stage: "ROUND 3 — FINALE AND AWARDS",
      title: "Grand Finale & Live Demo",
      window: "Day 30 | In Person",
      description: "Finalists present a 5-minute live technical demonstration and edge-case verification before the jury.",
    },
  ];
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
  let fp = window.sessionStorage.getItem("pmrg_fp");
  if (!fp) {
    fp = Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.sessionStorage.setItem("pmrg_fp", fp);
  }
  void apiFetch("/analytics/track", {
    method: "POST",
    skipRefresh: true,
    body: JSON.stringify({
      event_name,
      session_fingerprint: fp,
      page_path: extra?.page_path || window.location.pathname,
      challenge_slug: extra?.challenge_slug || "",
      registration_type: extra?.registration_type || "",
    }),
  }).catch(() => {});
}
