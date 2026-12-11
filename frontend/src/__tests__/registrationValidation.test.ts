import { describe, expect, it } from "vitest";
import { emptyParticipant, validateParticipant, validateTeamInfo } from "@/features/registration/validation";

describe("Dynamic Participant Validation", () => {
  it("validates college student required fields", () => {
    const p = emptyParticipant(true, "student@example.com");
    p.full_name = "Rohan Verma";
    p.phone = "+919876543210";
    p.city = "Pune";
    p.state = "Maharashtra";
    p.participant_category = "college_student";

    const errsMissing = validateParticipant(p);
    expect(errsMissing.college_name).toBeDefined();
    expect(errsMissing.degree).toBeDefined();

    p.college_name = "COEP";
    p.degree = "B.Tech";
    p.branch = "IT";
    p.current_year_of_study = "3rd Year";
    p.graduation_year = 2027;
    p.college_city = "Pune";
    p.college_state = "Maharashtra";

    expect(Object.keys(validateParticipant(p))).toHaveLength(0);
  });

  it("validates working professional required fields without college errors", () => {
    const p = emptyParticipant(false, "pro@example.com");
    p.full_name = "Sneha Iyer";
    p.phone = "9876543211";
    p.city = "Bengaluru";
    p.state = "Karnataka";
    p.participant_category = "working_professional";
    p.organisation = "Acme Systems";
    p.designation = "Senior Engineer";
    p.experience_years = 4;
    p.industry_domain = "Healthcare";

    expect(Object.keys(validateParticipant(p))).toHaveLength(0);
  });

  it("validates team info length bounds and URLs", () => {
    const errs = validateTeamInfo(
      {
        team_name: "A",
        primary_languages: [],
        technical_skills: [],
        tech_stack: [],
        github_url: "ftp://invalid",
        linkedin_url: "not-a-url",
        technical_interests: "x".repeat(2001),
      },
      "team_2"
    );
    expect(errs.team_name).toBeDefined();
    expect(errs.primary_languages).toBeDefined();
    expect(errs.technical_skills).toBeDefined();
    expect(errs.github_url).toBeDefined();
    expect(errs.linkedin_url).toBeDefined();
    expect(errs.technical_interests).toBeDefined();
  });
});
