import { z } from "zod";
import { isValidPhoneNumber } from "react-phone-number-input";
import { Participant, ParticipantCategory } from "@/types";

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

export function validateParticipant(p: Participant): Record<string, string> {
  const errs: Record<string, string> = {};
  if (!p.full_name.trim()) errs.full_name = "Full name is required.";
  else if (p.full_name.trim().length > 150) errs.full_name = "Full name must be 150 characters or fewer.";
  if (!emailRegex.test(p.email.trim())) errs.email = "Enter a valid email address.";
  if (!isValidPhone(p.phone)) errs.phone = "Enter a valid mobile number (8–15 digits).";
  if (!p.city.trim() || p.city.trim().length > 100) errs.city = "Valid city (1–100 chars) is required.";
  if (!p.state.trim() || p.state.trim().length > 100) errs.state = "Valid state (1–100 chars) is required.";
  if (!p.country.trim()) errs.country = "Country is required.";
  if (!isValidHttpUrl(p.portfolio_url)) errs.portfolio_url = "Portfolio URL must start with http:// or https://.";
  if (!isValidHttpUrl(p.github_url)) errs.github_url = "GitHub URL must start with http:// or https://.";
  if (!isValidHttpUrl(p.linkedin_url)) errs.linkedin_url = "LinkedIn URL must start with http:// or https://.";

  switch (p.participant_category) {
    case "college_student":
      if (!p.college_name?.trim()) errs.college_name = "College/University name is required.";
      if (!p.degree?.trim()) errs.degree = "Degree/Course is required.";
      if (!p.branch?.trim()) errs.branch = "Branch/Department is required.";
      if (!p.current_year_of_study?.trim()) errs.current_year_of_study = "Current year of study is required.";
      if (!p.graduation_year || p.graduation_year < 2020 || p.graduation_year > 2035) {
        errs.graduation_year = "Enter expected graduation year (2020–2035).";
      }
      if (!p.college_city?.trim()) errs.college_city = "College city is required.";
      if (!p.college_state?.trim()) errs.college_state = "College state is required.";
      break;
    case "recent_graduate":
      if (!p.college_name?.trim()) errs.college_name = "College/University is required.";
      if (!p.degree?.trim()) errs.degree = "Degree is required.";
      if (!p.branch?.trim()) errs.branch = "Branch is required.";
      if (!p.graduation_year || p.graduation_year < 2015 || p.graduation_year > 2030) {
        errs.graduation_year = "Enter graduation year (2015–2030).";
      }
      if (!p.current_occupation?.trim()) errs.current_occupation = "Current occupation is required.";
      break;
    case "working_professional":
      if (!p.organisation?.trim()) errs.organisation = "Current organisation is required.";
      if (!p.designation?.trim()) errs.designation = "Job designation is required.";
      if (p.experience_years === null || p.experience_years === undefined || p.experience_years < 0 || p.experience_years > 60) {
        errs.experience_years = "Years of experience must be between 0 and 60.";
      }
      if (!p.industry_domain?.trim()) errs.industry_domain = "Industry/Domain is required.";
      break;
    case "freelancer":
      if (!p.current_occupation?.trim()) errs.current_occupation = "Current occupation is required.";
      if (!p.primary_skills || p.primary_skills.length === 0) {
        errs.primary_skills = "Enter at least one primary technical skill.";
      }
      break;
    case "other":
      if (!p.current_occupation?.trim()) errs.current_occupation = "Current occupation is required.";
      if (!p.technical_background?.trim()) errs.technical_background = "Technical background is required.";
      break;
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
  technical_interests: z.string().optional(),
});
