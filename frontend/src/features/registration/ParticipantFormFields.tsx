"use client";

import React, { useCallback, useMemo } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { DESIGN_TOKENS } from "@/lib/tokens";
import { CommaListInput } from "@/components/ui/CommaListInput";
import { SearchableOtherSelect, SelectOptionMeta } from "@/components/ui/SearchableOtherSelect";
import { BRANCH_OPTIONS } from "@/data/branches";
import { DEGREE_OPTIONS } from "@/data/degrees";
import { Participant, ParticipantCategory } from "@/types";
import { CATEGORY_LABELS } from "./validation";

interface Props {
  value: Participant;
  onChange: (next: Participant) => void;
  errors?: Record<string, string>;
  lockEmail?: boolean;
  labelPrefix?: string;
}

const inputBaseCls =
  "mt-1.5 w-full rounded-xl border bg-[#080D1B] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none";
const fieldCls = (hasErr: boolean) =>
  `${inputBaseCls} ${hasErr ? "border-rose-500/80 bg-rose-500/5" : "border-white/15"}`;
const inputCls = `${inputBaseCls} border-white/15`;
const labelCls = "block text-xs font-medium text-[#AAB4C8]";

export function ParticipantFormFields({
  value,
  onChange,
  errors = {},
  lockEmail = false,
  labelPrefix = "",
}: Props) {
  const update = <K extends keyof Participant>(field: K, val: Participant[K]) => {
    onChange({ ...value, [field]: val });
  };

  const indianStateOptions = useMemo<SelectOptionMeta[]>(
    () => DESIGN_TOKENS.indianStates.map((st) => ({ value: st, label: st })),
    []
  );
  const roleKey = value.is_team_leader ? "leader" : "member";

  const loadInstitutions = useCallback(
    async (query: string): Promise<SelectOptionMeta[]> => {
      if (typeof window === "undefined") return [];
      try {
        const params = new URLSearchParams({ q: query, limit: "35" });
        if (value.college_state) params.set("state", value.college_state);
        const res = await fetch(`/api/institutions?${params.toString()}`);
        if (!res.ok) return [];
        const data = (await res.json()) as { options?: SelectOptionMeta[] };
        return data.options || [];
      } catch {
        return [];
      }
    },
    [value.college_state]
  );

  const handleCollegeSelect = (nextCollege: string, meta?: SelectOptionMeta) => {
    const next: Participant = { ...value, college_name: nextCollege };
    if (value.participant_category === "college_student" && meta) {
      if (meta.district && !value.college_city?.trim()) {
        next.college_city = meta.district;
      }
      if (
        meta.state &&
        !value.college_state?.trim() &&
        (DESIGN_TOKENS.indianStates as readonly string[]).includes(meta.state)
      ) {
        next.college_state = meta.state;
      }
    }
    onChange(next);
  };

  const errMsg = (k: string) =>
    errors[k] ? <p className="mt-1 text-xs text-rose-400">{errors[k]}</p> : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>{labelPrefix}Full Name *</label>
          <input
            type="text"
            maxLength={150}
            value={value.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className={fieldCls(Boolean(errors.full_name))}
          />
          {errMsg("full_name")}
        </div>
        <div>
          <label className={labelCls}>{labelPrefix}Email Address *</label>
          <input
            type="email"
            maxLength={254}
            value={value.email}
            disabled={lockEmail}
            onChange={(e) => update("email", e.target.value)}
            placeholder="name@example.com"
            className={`${fieldCls(Boolean(errors.email))} ${lockEmail ? "opacity-70 cursor-not-allowed" : ""}`}
          />
          {errMsg("email")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label className={labelCls}>Mobile Number *</label>
          <PhoneInput
            defaultCountry="IN"
            international
            countryCallingCodeEditable={false}
            limitMaxLength
            numberInputProps={{ maxLength: 18 }}
            value={value.phone || undefined}
            onChange={(val) => {
              if (val && val.replace(/\D/g, "").length > 15) return;
              update("phone", val || "");
            }}
            placeholder="+91 98765 43210"
            className="pmrg-phone-input mt-1.5"
          />
          {errMsg("phone")}
        </div>
        <div className="min-w-0">
          <label className={labelCls}>Participant Category *</label>
          <select
            value={value.participant_category}
            onChange={(e) => update("participant_category", e.target.value as ParticipantCategory)}
            className={inputCls}
          >
            {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          {errMsg("participant_category")}
        </div>
      </div>

      {/* Location */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <label className={labelCls}>Country *</label>
          <input
            type="text"
            maxLength={100}
            value={value.country || "India"}
            onChange={(e) => update("country", e.target.value)}
            className={inputCls}
          />
          {errMsg("country")}
        </div>
        <div className="min-w-0">
          <label className={labelCls}>State *</label>
          {value.country.toLowerCase() === "india" ? (
            <SearchableOtherSelect
              instanceId={`state-${roleKey}`}
              value={value.state}
              onChange={(nextState) => update("state", nextState)}
              options={indianStateOptions}
              allowOther={false}
              isClearable={false}
              placeholder="Search or select State..."
              hasError={Boolean(errors.state)}
            />
          ) : (
            <input
              type="text"
              maxLength={100}
              value={value.state}
              onChange={(e) => update("state", e.target.value)}
              className={inputCls}
            />
          )}
          {errMsg("state")}
        </div>
        <div className="min-w-0">
          <label className={labelCls}>City *</label>
          <input
            type="text"
            maxLength={100}
            value={value.city}
            onChange={(e) => update("city", e.target.value)}
            placeholder="e.g. Bengaluru"
            className={inputCls}
          />
          {errMsg("city")}
        </div>
      </div>

      {/* Dynamic Conditional Fields by Category */}
      {value.participant_category === "college_student" && (
        <div className="rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/5 p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">College Student Details</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className={labelCls}>College / University Name *</label>
              <SearchableOtherSelect
                instanceId={`college-student-${value.is_team_leader ? "leader" : "member"}`}
                value={value.college_name || ""}
                onChange={handleCollegeSelect}
                loadOptions={loadInstitutions}
                placeholder="Search college / university or select Other..."
                otherOptionLabel="Other (Not listed — write college manually)"
                manualPlaceholder="Enter your College / University name"
                maxLength={200}
                hasError={Boolean(errors.college_name)}
              />
              {errMsg("college_name")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Degree / Course *</label>
              <SearchableOtherSelect
                instanceId={`degree-student-${value.is_team_leader ? "leader" : "member"}`}
                value={value.degree || ""}
                onChange={(nextDegree) => update("degree", nextDegree)}
                options={DEGREE_OPTIONS}
                placeholder="Search degree / course or select Other..."
                otherOptionLabel="Other (Not listed — write degree manually)"
                manualPlaceholder="e.g. B.Tech / Diploma / MCA"
                maxLength={120}
                hasError={Boolean(errors.degree)}
              />
              {errMsg("degree")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Branch / Department *</label>
              <SearchableOtherSelect
                instanceId={`branch-student-${value.is_team_leader ? "leader" : "member"}`}
                value={value.branch || ""}
                onChange={(nextBranch) => update("branch", nextBranch)}
                options={BRANCH_OPTIONS}
                placeholder="Search branch / department or select Other..."
                otherOptionLabel="Other (Not listed — write branch manually)"
                manualPlaceholder="Enter your Branch / Department"
                maxLength={120}
                hasError={Boolean(errors.branch)}
              />
              {errMsg("branch")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Current Year of Study *</label>
              <input
                type="text"
                maxLength={40}
                value={value.current_year_of_study || ""}
                onChange={(e) => update("current_year_of_study", e.target.value)}
                placeholder="e.g. 3rd Year"
                className={inputCls}
              />
              {errMsg("current_year_of_study")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Expected Graduation Year *</label>
              <input
                type="number"
                value={value.graduation_year ?? ""}
                onChange={(e) =>
                  update("graduation_year", e.target.value ? Number(e.target.value) : null)
                }
                placeholder="2027"
                className={inputCls}
              />
              {errMsg("graduation_year")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>College City *</label>
              <input
                type="text"
                maxLength={100}
                value={value.college_city || ""}
                onChange={(e) => update("college_city", e.target.value)}
                className={inputCls}
              />
              {errMsg("college_city")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>College State *</label>
              <SearchableOtherSelect
                instanceId={`college-state-${roleKey}`}
                value={value.college_state || ""}
                onChange={(nextState) => update("college_state", nextState)}
                options={indianStateOptions}
                allowOther={false}
                placeholder="Search or select College State..."
                hasError={Boolean(errors.college_state)}
              />
              {errMsg("college_state")}
            </div>
          </div>
        </div>
      )}

      {value.participant_category === "recent_graduate" && (
        <div className="rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/5 p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">Recent Graduate Details</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className={labelCls}>College / University *</label>
              <SearchableOtherSelect
                instanceId={`college-grad-${value.is_team_leader ? "leader" : "member"}`}
                value={value.college_name || ""}
                onChange={handleCollegeSelect}
                loadOptions={loadInstitutions}
                placeholder="Search college / university or select Other..."
                otherOptionLabel="Other (Not listed — write college manually)"
                manualPlaceholder="Enter your College / University name"
                maxLength={200}
                hasError={Boolean(errors.college_name)}
              />
              {errMsg("college_name")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Degree *</label>
              <SearchableOtherSelect
                instanceId={`degree-grad-${value.is_team_leader ? "leader" : "member"}`}
                value={value.degree || ""}
                onChange={(nextDegree) => update("degree", nextDegree)}
                options={DEGREE_OPTIONS}
                placeholder="Search degree or select Other..."
                otherOptionLabel="Other (Not listed — write degree manually)"
                manualPlaceholder="e.g. B.Tech / BCA / MCA"
                maxLength={120}
                hasError={Boolean(errors.degree)}
              />
              {errMsg("degree")}
            </div>
            <div className="min-w-0">
              <label className={labelCls}>Branch *</label>
              <SearchableOtherSelect
                instanceId={`branch-grad-${value.is_team_leader ? "leader" : "member"}`}
                value={value.branch || ""}
                onChange={(nextBranch) => update("branch", nextBranch)}
                options={BRANCH_OPTIONS}
                placeholder="Search branch / department or select Other..."
                otherOptionLabel="Other (Not listed — write branch manually)"
                manualPlaceholder="Enter your Branch / Department"
                maxLength={120}
                hasError={Boolean(errors.branch)}
              />
              {errMsg("branch")}
            </div>
            <div>
              <label className={labelCls}>Graduation Year *</label>
              <input
                type="number"
                value={value.graduation_year ?? ""}
                onChange={(e) =>
                  update("graduation_year", e.target.value ? Number(e.target.value) : null)
                }
                placeholder="2025"
                className={inputCls}
              />
              {errMsg("graduation_year")}
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Current Occupation *</label>
              <input
                type="text"
                maxLength={150}
                value={value.current_occupation || ""}
                onChange={(e) => update("current_occupation", e.target.value)}
                placeholder="e.g. Junior Backend Developer / Job Seeker"
                className={inputCls}
              />
              {errMsg("current_occupation")}
            </div>
          </div>
        </div>
      )}

      {value.participant_category === "working_professional" && (
        <div className="rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/5 p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">Working Professional Details</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Current Organisation *</label>
              <input
                type="text"
                maxLength={200}
                value={value.organisation || ""}
                onChange={(e) => update("organisation", e.target.value)}
                className={inputCls}
              />
              {errMsg("organisation")}
            </div>
            <div>
              <label className={labelCls}>Job Designation *</label>
              <input
                type="text"
                maxLength={120}
                value={value.designation || ""}
                onChange={(e) => update("designation", e.target.value)}
                className={inputCls}
              />
              {errMsg("designation")}
            </div>
            <div>
              <label className={labelCls}>Years of Professional Experience *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={value.experience_years ?? ""}
                onChange={(e) =>
                  update("experience_years", e.target.value === "" ? null : Number(e.target.value))
                }
                className={inputCls}
              />
              {errMsg("experience_years")}
            </div>
            <div>
              <label className={labelCls}>Industry / Domain *</label>
              <input
                type="text"
                maxLength={120}
                value={value.industry_domain || ""}
                onChange={(e) => update("industry_domain", e.target.value)}
                placeholder="e.g. Healthcare, FinTech, SaaS"
                className={inputCls}
              />
              {errMsg("industry_domain")}
            </div>
          </div>
        </div>
      )}

      {value.participant_category === "freelancer" && (
        <div className="rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/5 p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
            Freelancer / Independent Developer Details
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Current Occupation *</label>
              <input
                type="text"
                maxLength={150}
                value={value.current_occupation || ""}
                onChange={(e) => update("current_occupation", e.target.value)}
                placeholder="e.g. Full-Stack Consultant"
                className={inputCls}
              />
              {errMsg("current_occupation")}
            </div>
            <div>
              <label className={labelCls}>Primary Technical Skills (comma-separated) *</label>
              <CommaListInput
                value={value.primary_skills || []}
                onChange={(skills) => update("primary_skills", skills)}
                placeholder="Go, TypeScript, PostgreSQL"
                className={inputCls}
              />
              {errMsg("primary_skills")}
            </div>
            <div>
              <label className={labelCls}>Portfolio URL (optional)</label>
              <input
                type="url"
                maxLength={500}
                value={value.portfolio_url || ""}
                onChange={(e) => update("portfolio_url", e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
              {errMsg("portfolio_url")}
            </div>
            <div>
              <label className={labelCls}>GitHub URL (optional)</label>
              <input
                type="url"
                maxLength={500}
                value={value.github_url || ""}
                onChange={(e) => update("github_url", e.target.value)}
                placeholder="https://github.com/..."
                className={inputCls}
              />
              {errMsg("github_url")}
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>LinkedIn URL (optional)</label>
              <input
                type="url"
                maxLength={500}
                value={value.linkedin_url || ""}
                onChange={(e) => update("linkedin_url", e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={inputCls}
              />
              {errMsg("linkedin_url")}
            </div>
          </div>
        </div>
      )}

      {value.participant_category === "other" && (
        <div className="rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/5 p-4 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">Participant Details</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Current Occupation *</label>
              <input
                type="text"
                maxLength={150}
                value={value.current_occupation || ""}
                onChange={(e) => update("current_occupation", e.target.value)}
                className={inputCls}
              />
              {errMsg("current_occupation")}
            </div>
            <div>
              <label className={labelCls}>Technical Background *</label>
              <input
                type="text"
                maxLength={2000}
                value={value.technical_background || ""}
                onChange={(e) => update("technical_background", e.target.value)}
                placeholder="e.g. Self-taught web & Python builder"
                className={inputCls}
              />
              {errMsg("technical_background")}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
