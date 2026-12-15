export type RegistrationType = string;

export interface RegistrationTier {
  code: string;
  label: string;
  team_size: number;
  base_fee_inr?: number;
  gst_amount_inr?: number;
  fee_inr: number;
  initial_base_fee_inr?: number;
  initial_gst_inr?: number;
  initial_fee_inr?: number;
  selection_base_fee_inr?: number;
  selection_gst_inr?: number;
  selection_fee_inr?: number;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface ChallengeCategory {
  id: string;
  event_id: string;
  slug: string;
  name: string;
  description: string;
  accent_color: string;
  sort_order: number;
  is_active: boolean;
}

export interface Submission {
  id: string;
  registration_id: string;
  registration_code?: string;
  team_name?: string;
  team_leader_email?: string;
  challenge_title?: string;
  challenge_sector?: string;
  round_number: number;
  title: string;
  summary: string;
  pitch_url?: string;
  repo_url?: string;
  demo_video_url?: string;
  live_url?: string;
  setup_notes?: string;
  test_results?: string;
  review_status: string;
  score?: number | null;
  reviewer_notes?: string;
  reviewed_at?: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface TimelineStage {
  stage: string;
  title: string;
  window: string;
  description: string;
  deadline_at?: string;
}

export interface EventFAQItem {
  id: string;
  event_id: string;
  q: string;
  a: string;
  sort_order: number;
}

export interface EventTimelineItem {
  id: string;
  event_id: string;
  stage: string;
  title: string;
  window: string;
  description: string;
  deadline_at?: string;
  sort_order: number;
}

export interface EventPrizeItem {
  id: string;
  event_id: string;
  rank: number;
  title: string;
  amount_inr: number;
  status: string;
  sort_order: number;
}

export interface EventTierItem {
  id: string;
  event_id: string;
  code: string;
  label: string;
  team_size: number;
  initial_base_fee_inr: number;
  selection_base_fee_inr: number;
  initial_gst_inr: number;
  initial_fee_inr: number;
  selection_gst_inr: number;
  selection_fee_inr: number;
  fee_inr: number;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED" | string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  recipient_email: string;
  recipient_name: string;
  template_key: string;
  subject: string;
  provider: string;
  delivery_status: string;
  error_message?: string;
  attempts?: number;
  max_attempts?: number;
  next_attempt_at?: string | null;
  created_at: string;
  sent_at?: string | null;
}

export interface AuditLogRecord {
  id: string;
  actor_type: string;
  actor_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Record<string, unknown>;
  ip_address: string;
  created_at: string;
}

export type ParticipantCategory =
  | "college_student"
  | "recent_graduate"
  | "working_professional"
  | "freelancer"
  | "other";

export interface EventPrize {
  rank: number;
  title: string;
  amount_inr: number;
  status: string;
}

export interface EventFAQ {
  q: string;
  a: string;
}

export interface EventConfig {
  id: string;
  slug: string;
  name: string;
  organiser: string;
  tagline: string;
  description: string;
  is_registration_open: boolean;
  payment_approval_required?: boolean;
  max_challenges_per_participant?: number;
  registration_capacity?: number | null;
  registration_deadline?: string | null;
  event_start_date?: string | null;
  finale_date?: string | null;
  finale_venue?: string | null;
  solo_fee_inr: number;
  team2_fee_inr: number;
  team4_fee_inr: number;
  gst_rate_percent?: number;
  registration_tiers?: RegistrationTier[];
  timeline?: TimelineStage[];
  prize_pool_total_inr: number;
  prize_pool_confirmed: boolean;
  prizes: EventPrize[];
  faqs: EventFAQ[];
  contact_email?: string | null;
  contact_phone?: string | null;
  social_links: Record<string, string>;
  announcement_banner?: string | null;
  refund_policy?: string | null;
  terms_version: string;
  privacy_version: string;
}

export interface ChallengeDemoScenario {
  title: string;
  steps: string[];
}

export interface ChallengeRubricCriterion {
  criterion: string;
  weight_percent: number;
  description: string;
}

export interface ChallengeSampleInput {
  label: string;
  example: string;
}

export interface ChallengeSubmissionGuide {
  round1_checklist?: string[];
  round2_checklist?: string[];
  tech_rules?: string;
}

export interface Challenge {
  id: string;
  event_id: string;
  category_id?: string | null;
  category_slug?: string;
  category_name?: string;
  slug: string;
  code: string;
  sector: string;
  title: string;
  short_summary: string;
  problem_statement: string;
  what_to_build: string[];
  expected_features: string[];
  live_demo_scenario: ChallengeDemoScenario;
  expected_social_impact: string;
  important_notes?: string | null;
  deliverables: string[];
  judging_rubric?: ChallengeRubricCriterion[];
  sample_test_inputs?: ChallengeSampleInput[];
  submission_guide?: ChallengeSubmissionGuide;
  accent_color: string;
  sort_order: number;
  is_active?: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  email_verified: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "event_manager" | "finance_manager" | "read_only_analyst";
  is_active: boolean;
}

export interface Participant {
  id?: string;
  full_name: string;
  email: string;
  phone: string;
  participant_category: ParticipantCategory;
  college_name?: string;
  degree?: string;
  branch?: string;
  current_year_of_study?: string;
  graduation_year?: number | null;
  college_city?: string;
  college_state?: string;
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
  is_team_leader: boolean;
}

export interface TeamInfo {
  team_name: string;
  primary_languages: string[];
  technical_skills: string[];
  tech_stack: string[];
  github_url?: string;
  linkedin_url?: string;
  technical_interests?: string;
}

export interface PaymentRecord {
  id: string;
  registration_id: string;
  registration_code?: string;
  team_leader_email?: string;
  team_name?: string;
  challenge_id?: string;
  challenge_slug?: string;
  challenge_sector?: string;
  challenge_title?: string;
  order_id: string;
  transaction_id?: string;
  amount: number;
  currency: string;
  provider: string;
  provider_env?: string;
  payment_stage?: "INITIAL" | "SELECTION";
  payment_status: "CREATED" | "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED" | "REFUNDED";
  provider_reference?: string;
  provider_session_id?: string;
  failure_reason?: string;
  refund_id?: string;
  refund_amount?: number;
  refunded_at?: string;
  verified_at?: string;
  created_at: string;
}

export interface PaymentException {
  id: string;
  payment_id?: string | null;
  registration_id?: string | null;
  order_id: string;
  evidence_ref?: string;
  code: string;
  details: string;
  resolved_at?: string | null;
  resolved_by?: string | null;
  resolution_note?: string;
  created_at: string;
}

export interface Registration {
  id: string;
  registration_code: string;
  challenge_id: string;
  challenge_slug: string;
  challenge_title: string;
  challenge_sector: string;
  registration_type: RegistrationType;
  team_size: number;
  team_name?: string;
  team_leader_email: string;
  total_amount: number;
  gst_rate_percent?: number;
  initial_base_fee_inr?: number;
  initial_gst_inr?: number;
  initial_fee_inr?: number;
  selection_base_fee_inr?: number;
  selection_gst_inr?: number;
  selection_fee_inr?: number;
  initial_paid_amount?: number;
  selection_paid_amount?: number;
  selection_status?: string;
  currency: string;
  registration_status:
    | "DRAFT"
    | "UNDER_REVIEW"
    | "PAYMENT_ELIGIBLE"
    | "PENDING_PAYMENT"
    | "PAYMENT_PROCESSING"
    | "PAYMENT_EXPIRED"
    | "WAITLISTED"
    | "REJECTED"
    | "CONFIRMED"
    | "CANCELLED"
    | "EXPIRED";
  payment_status: "CREATED" | "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED";
  payment_readiness?: "SELF_OR_TEAM" | "REIMBURSEMENT" | "NEED_WAIVER" | string;
  fee_commitment_accepted?: boolean;
  intent_score?: number;
  willing_to_pay?: "PENDING" | "YES" | "NO" | string;
  willingness_note?: string;
  willingness_requested_at?: string | null;
  willingness_responded_at?: string | null;
  payment_unlocked?: boolean;
  payment_unlocked_at?: string | null;
  payment_due_at?: string | null;
  admin_decision_note?: string;
  consent_accepted_at?: string;
  confirmed_at?: string;
  created_at: string;
  team?: TeamInfo;
  participants?: Participant[];
  payments?: PaymentRecord[];
  submissions?: Submission[];
}
