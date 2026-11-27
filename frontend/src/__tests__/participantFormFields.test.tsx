import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ParticipantFormFields } from "@/features/registration/ParticipantFormFields";
import { emptyParticipant } from "@/features/registration/validation";

describe("ParticipantFormFields dynamic rendering", () => {
  it("shows only relevant fields when switching participant category", () => {
    const p = emptyParticipant(true, "test@example.com");
    const onChange = vi.fn();

    const { rerender } = render(<ParticipantFormFields value={p} onChange={onChange} />);
    expect(screen.getByText(/College Student Details/i)).toBeTruthy();
    expect(screen.queryByText(/Working Professional Details/i)).toBeNull();

    const pro = { ...p, participant_category: "working_professional" as const };
    rerender(<ParticipantFormFields value={pro} onChange={onChange} />);
    expect(screen.getByText(/Working Professional Details/i)).toBeTruthy();
    expect(screen.queryByText(/College Student Details/i)).toBeNull();

    const select = screen.getByDisplayValue("Working Professional");
    fireEvent.change(select, { target: { value: "freelancer" } });
    expect(onChange).toHaveBeenCalled();
  });
});
