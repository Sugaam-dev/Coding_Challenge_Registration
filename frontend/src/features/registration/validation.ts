import { z } from "zod";
import { isValidPhoneNumber } from "react-phone-number-input";
import { Participant, ParticipantCategory, RegistrationType, TeamInfo } from "@/types";

export const CATEGORY_LABELS: Record<ParticipantCategory, string> = {
  college_student: "College Student",
  recent_graduate: "Recent Graduate",
  working_professional: "Working Professional",
  freelancer: "Freelancer / Independent Developer",
  other: "Other",
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9\s\-]{8,18}$/;

export function isValidPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (isValidPhoneNumber(trimmed)) return true;
  if (!phoneRegex.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export function isValidHttpUrl(raw?: string): boolean {
  const trimmed = (raw || "").trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function emptyParticipant(isLeader: boolean, defaultEmail = ""): Participant {
  return {
    full_name: "",
    email: defaultEmail,
    phone: "",
    participant_category: "college_student",
    college_name: "",
    degree: "",
    branch: "",
    current_year_of_study: "",
    graduation_year: null,
    college_city: "",
    college_state: "",
    organisation: "",
    designation: "",
    experience_years: null,
    industry_domain: "",
    current_occupation: "",
    primary_skills: [],
    technical_background: "",
    portfolio_url: "",
    github_url: "",
    linkedin_url: "",
    city: "",
    state: "",
    country: "India",
    is_team_leader: isLeader,
  };
}

export const SOLUTION_APPROACH_MIN_CHARS = 40;
export const SOLUTION_APPROACH_MAX_CHARS = 2000;
export const TEAM_TAG_MAX_ITEMS = 30;
export const TEAM_TAG_MAX_LEN = 60;

function checkRequiredStr(errs: Record<string, string>, key: string, label: string, raw: string | undefined, minLen: number, maxLen: number) {
  const len = (raw || "").trim().length;
  if (len < minLen) {
    errs[key] = minLen <= 1 ? `${label} is required.` : `${label} must be at least ${minLen} characters.`;
    return;
  }
  if (len > maxLen) {
    errs[key] = `${label} must be ${maxLen} characters or fewer.`;
  }
}

function checkTagList(
  errs: Record<string, string>,
  key: string,
  label: string,
  items: string[] | undefined,
  required: boolean
) {
  const clean = (items || []).map((s) => s.trim()).filter(Boolean);
  if (required && clean.length === 0) {
    errs[key] = `Enter at least one ${label}.`;
    return;
  }
  if (clean.length > TEAM_TAG_MAX_ITEMS) {
    errs[key] = `Maximum ${TEAM_TAG_MAX_ITEMS} ${label} items allowed.`;
    return;
  }
  if (clean.some((item) => item.length > TEAM_TAG_MAX_LEN)) {
    errs[key] = `Each ${label} item must be ${TEAM_TAG_MAX_LEN} characters or fewer.`;
  }
}

export function validateParticipant(p: Participant): Record<string, string> {
  const errs: Record<string, string> = {};
  checkRequiredStr(errs, "full_name", "Full name", p.full_name, 2, 150);
  if (!emailRegex.test(p.email.trim()) || p.email.trim().length > 255) {
    errs.email = "Enter a valid email address (255 chars or fewer).";
  }
  if (!isValidPhone(p.phone)) errs.phone = "Enter a valid mobile number (8–15 digits).";
  checkRequiredStr(errs, "city", "City", p.city, 1, 100);
  checkRequiredStr(errs, "state", "State", p.state, 1, 100);
  checkRequiredStr(errs, "country", "Country", p.country, 1, 100);
  if (!isValidHttpUrl(p.portfolio_url)) errs.portfolio_url = "Portfolio URL must start with http:// or https:// (max 500 chars).";
  if (!isValidHttpUrl(p.github_url)) errs.github_url = "GitHub URL must start with http:// or https:// (max 500 chars).";
  if (!isValidHttpUrl(p.linkedin_url)) errs.linkedin_url = "LinkedIn URL must start with http:// or https:// (max 500 chars).";

  switch (p.participant_category) {
    case "college_student":
      checkRequiredStr(errs, "college_name", "College/University name", p.college_name, 1, 200);
      checkRequiredStr(errs, "degree", "Degree/Course", p.degree, 1, 120);
      checkRequiredStr(errs, "branch", "Branch/Department", p.branch, 1, 120);
      checkRequiredStr(errs, "current_year_of_study", "Current year of study", p.current_year_of_study, 1, 40);
      if (!p.graduation_year || p.graduation_year < 2020 || p.graduation_year > 2035) {
        errs.graduation_year = "Enter expected graduation year (2020–2035).";
      }
      checkRequiredStr(errs, "college_city", "College city", p.college_city, 1, 100);
      checkRequiredStr(errs, "college_state", "College state", p.college_state, 1, 100);
      break;
    case "recent_graduate":
      checkRequiredStr(errs, "college_name", "College/University", p.college_name, 1, 200);
      checkRequiredStr(errs, "degree", "Degree", p.degree, 1, 120);
      checkRequiredStr(errs, "branch", "Branch", p.branch, 1, 120);
      if (!p.graduation_year || p.graduation_year < 2015 || p.graduation_year > 2030) {
        errs.graduation_year = "Enter graduation year (2015–2030).";
      }
      checkRequiredStr(errs, "current_occupation", "Current occupation", p.current_occupation, 1, 150);
      break;
    case "working_professional":
      checkRequiredStr(errs, "organisation", "Current organisation", p.organisation, 1, 200);
      checkRequiredStr(errs, "designation", "Job designation", p.designation, 1, 120);
      if (p.experience_years === null || p.experience_years === undefined || p.experience_years < 0 || p.experience_years > 60) {
        errs.experience_years = "Years of experience must be between 0 and 60.";
      }
      checkRequiredStr(errs, "industry_domain", "Industry/Domain", p.industry_domain, 1, 120);
      break;
    case "freelancer":
      checkRequiredStr(errs, "current_occupation", "Current occupation", p.current_occupation, 1, 150);
      checkTagList(errs, "primary_skills", "primary technical skill", p.primary_skills, true);
      break;
    case "other":
      checkRequiredStr(errs, "current_occupation", "Current occupation", p.current_occupation, 1, 150);
      checkRequiredStr(errs, "technical_background", "Technical background", p.technical_background, 1, 2000);
      break;
  }
  return errs;
}

export function validateTeamInfo(teamInfo: TeamInfo, regType: RegistrationType): Record<string, string> {
  const errs: Record<string, string> = {};
  const teamNameLen = (teamInfo.team_name || "").trim().length;
  if (regType !== "solo") {
    checkRequiredStr(errs, "team_name", "Team name", teamInfo.team_name, 2, 150);
  } else if (teamNameLen > 150) {
    errs.team_name = "Team name must be 150 characters or fewer.";
  }
  checkTagList(errs, "primary_languages", "programming language", teamInfo.primary_languages, true);
  checkTagList(errs, "technical_skills", "technical skill", teamInfo.technical_skills, true);
  checkTagList(errs, "tech_stack", "technology stack", teamInfo.tech_stack, false);
  if (!isValidHttpUrl(teamInfo.github_url)) {
    errs.github_url = "Team GitHub URL must start with http:// or https:// (max 500 chars).";
  }
  if (!isValidHttpUrl(teamInfo.linkedin_url)) {
    errs.linkedin_url = "Team LinkedIn URL must start with http:// or https:// (max 500 chars).";
  }
  const approachLen = (teamInfo.technical_interests || "").trim().length;
  if (approachLen < SOLUTION_APPROACH_MIN_CHARS) {
    errs.technical_interests = `Describe your solution approach in at least ${SOLUTION_APPROACH_MIN_CHARS} characters.`;
  } else if (approachLen > SOLUTION_APPROACH_MAX_CHARS) {
    errs.technical_interests = `Initial Solution Approach / Technical Interests must be ${SOLUTION_APPROACH_MAX_CHARS.toLocaleString()} characters or fewer (currently ${approachLen.toLocaleString()}).`;
  }
  return errs;
}

export const teamInfoSchema = z.object({
  team_name: z.string(),
  primary_languages: z.array(z.string()).min(1, "Add at least one programming language."),
  technical_skills: z.array(z.string()).min(1, "Add at least one technical skill."),
  tech_stack: z.array(z.string()),
  github_url: z.string().optional(),
  linkedin_url: z.string().optional(),
  technical_interests: z
    .string()
    .trim()
    .min(SOLUTION_APPROACH_MIN_CHARS, `Describe your solution approach in at least ${SOLUTION_APPROACH_MIN_CHARS} characters.`)
    .max(SOLUTION_APPROACH_MAX_CHARS, `Initial Solution Approach / Technical Interests must be ${SOLUTION_APPROACH_MAX_CHARS} characters or fewer.`),
});
