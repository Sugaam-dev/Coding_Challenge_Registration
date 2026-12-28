"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ApiError, apiFetch, downloadProtectedFile } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { launchCashfreeCheckout } from "@/lib/cashfree";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentEvent } from "@/hooks/useCurrentEvent";
import { EventErrorState, EventLoadingState } from "@/components/ui/EventFetchState";
import {
  getActiveRegistrationTiers,
  getTierFeeBreakdown,
  trackAnalyticsEvent,
} from "@/services/eventService";
import {
  EventConfig,
  Participant,
  PaymentRecord,
  Registration,
  RegistrationType,
  TeamInfo,
} from "@/types";
import { ParticipantFormFields } from "./ParticipantFormFields";
import { CommaListInput } from "@/components/ui/CommaListInput";
import { OtpAuthInline } from "./OtpAuthInline";
import {
  CATEGORY_LABELS,
  SOLUTION_APPROACH_MAX_CHARS,
  SOLUTION_APPROACH_MIN_CHARS,
  emptyParticipant,
  validateParticipant,
  validateTeamInfo,
} from "./validation";

const STEP_LABELS = [
  "Challenge",
  "Team & Tier",
  "Team Leader",
  "Team Members",
  "Team Info",
  "Review",
  "Payment",
  "Confirmed",
];

const IS_DEV_MODE = process.env.NEXT_PUBLIC_APP_ENV !== "production";

export function RegistrationWizard() {
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, refetchUser } = useAuth();
  const {
    data: eventData,
    isLoading: eventLoading,
    isError: eventError,
    refetch: refetchEvent,
  } = useCurrentEvent();

  const event: EventConfig | undefined = eventData?.event;
  const challenges = eventData?.challenges ?? [];
  const categories = eventData?.categories ?? [];
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [step, setStep] = useState<number>(1);
  const [regType, setRegType] = useState<RegistrationType>("");
  const [challengeSlug, setChallengeSlug] = useState<string>("");
  const [leader, setLeader] = useState<Participant>(() => emptyParticipant(true));
  const [members, setMembers] = useState<Participant[]>(() => [emptyParticipant(false)]);
  const [teamInfo, setTeamInfo] = useState<TeamInfo>({
    team_name: "",
    primary_languages: [],
    technical_skills: [],
    tech_stack: [],
    github_url: "",
    linkedin_url: "",
    technical_interests: "",
  });

  const [consent, setConsent] = useState({
    accurate: false,
    rules: false,
    terms: false,
    privacy: false,
  });
  const [paymentReadiness, setPaymentReadiness] = useState<"SELF_OR_TEAM" | "REIMBURSEMENT" | "NEED_WAIVER">("SELF_OR_TEAM");
  const [feeCommitmentAccepted, setFeeCommitmentAccepted] = useState(false);

  const toast = useToast();
  const [fieldErrors, setFieldErrors] = useState<Record<string, Record<string, string>>>({});
  const setGlobalError = (msg: string | null) => {
    if (msg) toast.error(msg);
  };
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftStatusMsg, setDraftStatusMsg] = useState<string | null>(null);
  const [resumableDraft, setResumableDraft] = useState<{
    current_step: number;
    payload: any;
  } | null>(null);

  const [pendingReg, setPendingReg] = useState<Registration | null>(null);
  const [userRegistrations, setUserRegistrations] = useState<Registration[]>([]);
  const [activePayment, setActivePayment] = useState<PaymentRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [expandedChallenge, setExpandedChallenge] = useState<string | null>(null);
  const prevStepRef = useRef<number>(step);

  useEffect(() => {
    if (prevStepRef.current !== step) {
      prevStepRef.current = step;
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }
    }
  }, [step]);

  const activeTiers = useMemo(() => getActiveRegistrationTiers(event), [event]);
  const selectedTier = useMemo(
    () => activeTiers.find((t) => t.code === regType) || activeTiers[0],
    [activeTiers, regType]
  );
  const isSoloTier = (selectedTier?.team_size ?? 1) === 1;

  const approvalRequired = event?.payment_approval_required ?? true;
  const stepLabels = useMemo(
    () =>
      approvalRequired
        ? [
            "Challenge",
            isSoloTier ? "Participation Tier" : "Team & Tier",
            isSoloTier ? "Participant Details" : "Team Leader",
            "Team Members",
            isSoloTier ? "Technical Profile" : "Team Info",
            "Review & Intent",
            "Payment Gate",
            "Application Status",
          ]
        : [
            "Challenge",
            isSoloTier ? "Participation Tier" : STEP_LABELS[1],
            isSoloTier ? "Participant Details" : STEP_LABELS[2],
            STEP_LABELS[3],
            isSoloTier ? "Technical Profile" : STEP_LABELS[4],
            STEP_LABELS[5],
            STEP_LABELS[6],
            STEP_LABELS[7],
          ],
    [approvalRequired, isSoloTier]
  );

  // Sync URL pre-selections and live defaults once event data arrives
  useEffect(() => {
    trackAnalyticsEvent("registration_visit", { page_path: "/register" });
    const t = searchParams.get("type");
    if (t) setRegType(t);
    const ch = searchParams.get("challenge");
    if (ch) setChallengeSlug(ch);
  }, [searchParams]);

  const maxChallenges = Math.max(1, event?.max_challenges_per_participant ?? 1);
  const activeUserRegs = useMemo(
    () =>
      userRegistrations.filter((r) =>
        ["DRAFT", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "CONFIRMED"].includes(
          r.registration_status
        )
      ),
    [userRegistrations]
  );
  const quotaReached = activeUserRegs.length >= maxChallenges;
  const selectedChallengeActiveReg = useMemo(
    () => activeUserRegs.find((r) => r.challenge_slug === challengeSlug) || null,
    [activeUserRegs, challengeSlug]
  );

  useEffect(() => {
    if (challenges.length > 0 && !challenges.some((c) => c.slug === challengeSlug)) {
      const taken = new Set(activeUserRegs.map((r) => r.challenge_slug));
      const nextAvailable = challenges.find((c) => !taken.has(c.slug)) || challenges[0];
      setChallengeSlug(nextAvailable.slug);
    }
  }, [challenges, challengeSlug, activeUserRegs]);

  useEffect(() => {
    if (activeTiers.length > 0 && !activeTiers.some((t) => t.code === regType)) {
      setRegType(activeTiers[0].code);
    }
  }, [activeTiers, regType]);

  // Adjust team member slots when selected tier changes
  useEffect(() => {
    const extraCount = Math.max(0, (selectedTier?.team_size ?? 1) - 1);
    setMembers((prev) => {
      const next = [...prev];
      while (next.length < extraCount) next.push(emptyParticipant(false));
      return next.slice(0, extraCount);
    });
  }, [selectedTier]);

  // Sync authenticated email into leader form & load server-side draft / existing registration
  useEffect(() => {
    if (!user) return;
    setLeader((prev) => ({
      ...prev,
      email: user.email,
      full_name: prev.full_name || user.full_name || "",
      phone: prev.phone || user.phone || "",
    }));

    // Check existing registration state unless user explicitly wants a new attempt (?new=1)
    const forceNew = searchParams.get("new") === "1";
    const urlChallenge = searchParams.get("challenge") || "";
    apiFetch<{ registrations: Registration[] }>("/registrations/me")
      .then((res) => {
        const list = res.registrations || [];
        setUserRegistrations(list);
        const activeList = list.filter((r) =>
          ["CONFIRMED", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(
            r.registration_status
          )
        );
        if (!urlChallenge && challenges.length > 0 && activeList.length > 0) {
          const taken = new Set(activeList.map((r) => r.challenge_slug));
          const openTrack = challenges.find((c) => !taken.has(c.slug));
          if (openTrack) {
            setChallengeSlug(openTrack.slug);
          }
        }

        // If user clicked a specific challenge URL that is NOT registered yet and quota remains, keep them in Step 1!
        if (urlChallenge) {
          const sameCh = list.find(
            (r) =>
              r.challenge_slug === urlChallenge &&
              ["CONFIRMED", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING", "PAYMENT_EXPIRED", "REJECTED"].includes(
                r.registration_status
              )
          );
          if (!sameCh || forceNew) return;
          if (["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(sameCh.registration_status)) {
            setPendingReg(sameCh);
            setActivePayment(sameCh.payments?.[0] || null);
            setStep(7);
          } else {
            setPendingReg(sameCh);
            setActivePayment(sameCh.payments?.[0] || null);
            setStep(8);
          }
          return;
        }

        if (forceNew) return;

        const maxCap = Math.max(1, event?.max_challenges_per_participant ?? 1);
        const canEnterMore = activeList.length < maxCap;
        if (canEnterMore && activeList.length > 0) {
          // User has remaining challenge quota: let them pick a 2nd challenge on Step 1 instead of locking into Step 8.
          return;
        }

        const terminalOrReview = list.find((r) =>
          ["CONFIRMED", "UNDER_REVIEW", "WAITLISTED", "PAYMENT_EXPIRED", "REJECTED"].includes(r.registration_status)
        );
        if (terminalOrReview) {
          setPendingReg(terminalOrReview);
          setActivePayment(terminalOrReview.payments?.[0] || null);
          setStep(8);
          return;
        }
        const pending = list.find((r) =>
          ["PAYMENT_ELIGIBLE", "PENDING_PAYMENT", "PAYMENT_PROCESSING"].includes(r.registration_status)
        );
        if (pending) {
          setPendingReg(pending);
          setActivePayment(pending.payments?.[0] || null);
          setStep(7);
          return;
        }
      })
      .catch(() => {});
  }, [user, event?.max_challenges_per_participant]);

  // Load challenge-scoped draft when challenge selection changes on Step 1
  useEffect(() => {
    if (!user || !challengeSlug || step !== 1) return;
    apiFetch<{ draft: { current_step: number; payload: any } | null }>(
      `/registrations/draft?challenge_slug=${encodeURIComponent(challengeSlug)}`
    )
      .then((res) => {
        if (res.draft && res.draft.payload && Object.keys(res.draft.payload).length > 0) {
          setResumableDraft(res.draft);
        } else {
          setResumableDraft(null);
        }
      })
      .catch(() => {});
  }, [user, challengeSlug, step]);

  const totalFee = useMemo(() => {
    return selectedTier?.initial_fee_inr ?? selectedTier?.fee_inr ?? 0;
  }, [selectedTier]);

  const feeBreakdown = useMemo(() => {
    const gstRate = event?.gst_rate_percent ?? 18;
    if (selectedTier) {
      return getTierFeeBreakdown(selectedTier, gstRate);
    }
    return getTierFeeBreakdown(
      {
        code: regType,
        label: regType,
        team_size: 1,
        fee_inr: totalFee,
        initial_fee_inr: totalFee,
        selection_fee_inr: 0,
        description: "",
        is_active: true,
        sort_order: 1,
      },
      gstRate
    );
  }, [selectedTier, event?.gst_rate_percent, regType, totalFee]);

  const selectedChallenge = useMemo(
    () => challenges.find((c) => c.slug === challengeSlug) || challenges[0],
    [challenges, challengeSlug]
  );

  const persistDraft = async (nextStep: number) => {
    if (!user) return;
    setSavingDraft(true);
    try {
      await apiFetch("/registrations/draft", {
        method: "PUT",
        body: JSON.stringify({
          current_step: nextStep,
          registration_type: regType,
          challenge_slug: challengeSlug,
          payload: {
            regType,
            challengeSlug,
            leader,
            members,
            teamInfo,
            paymentReadiness,
            feeCommitmentAccepted,
          },
        }),
      });
      setDraftStatusMsg("Draft saved");
    } catch {
      // Non-blocking autosave
    } finally {
      setSavingDraft(false);
    }
  };

  const applySavedDraft = () => {
    if (!resumableDraft?.payload) return;
    const p = resumableDraft.payload;
    if (p.regType) setRegType(p.regType);
    if (p.challengeSlug) setChallengeSlug(p.challengeSlug);
    if (p.leader) setLeader(p.leader);
    if (Array.isArray(p.members)) setMembers(p.members);
    if (p.teamInfo) setTeamInfo(p.teamInfo);
    if (p.paymentReadiness) setPaymentReadiness(p.paymentReadiness);
    if (typeof p.feeCommitmentAccepted === "boolean") setFeeCommitmentAccepted(p.feeCommitmentAccepted);
    setStep(Math.min(Math.max(resumableDraft.current_step || 1, 1), 6));
    setResumableDraft(null);
    setDraftStatusMsg("Saved draft restored");
  };

  const goNext = async () => {
    setGlobalError(null);

    if (step === 1) {
      if (!challengeSlug) {
        setGlobalError("Please select one challenge track.");
        return;
      }
      if (selectedChallengeActiveReg && selectedChallengeActiveReg.registration_status !== "PENDING_PAYMENT") {
        setGlobalError(
          `You already have an active entry for "${selectedChallenge?.title || challengeSlug}" (${selectedChallengeActiveReg.registration_code}). Please choose a different challenge or manage this entry in Dashboard.`
        );
        return;
      }
      if (quotaReached && !selectedChallengeActiveReg) {
        setGlobalError(
          `You have reached the maximum of ${maxChallenges} active challenge entries allowed per participant for this event.`
        );
        return;
      }
      setStep(2);
      void persistDraft(2);
      return;
    }

    if (step === 2) {
      trackAnalyticsEvent("registration_started", { registration_type: regType });
      setStep(3);
      void persistDraft(3);
      return;
    }

    if (step === 3) {
      if (!user) {
        setGlobalError("Please verify your email via OTP before continuing.");
        return;
      }
      const errs = validateParticipant(leader);
      if (Object.keys(errs).length > 0) {
        setFieldErrors({ leader: errs });
        setGlobalError("Please complete all required Team Leader fields.");
        return;
      }
      try {
        const chk = await apiFetch<{ conflicts: { email: string; message: string }[] }>(
          "/registrations/check-participants",
          {
            method: "POST",
            body: JSON.stringify({ challenge_slug: challengeSlug, emails: [leader.email.trim()] }),
          }
        );
        if (chk.conflicts && chk.conflicts.length > 0) {
          const msg = chk.conflicts[0].message;
          setFieldErrors({ leader: { email: msg } });
          setGlobalError(msg);
          return;
        }
      } catch {
        // Non-blocking fallback: final submit still enforces server-side transaction check.
      }
      setFieldErrors({});
      const next = isSoloTier ? 5 : 4;
      setStep(next);
      void persistDraft(next);
      return;
    }

    if (step === 4) {
      const nextErrs: Record<string, Record<string, string>> = {};
      const seenEmails = new Set<string>([leader.email.trim().toLowerCase()]);
      let hasErr = false;

      members.forEach((m, idx) => {
        const e = validateParticipant(m);
        const norm = m.email.trim().toLowerCase();
        if (norm && seenEmails.has(norm)) {
          e.email = "Email must be unique across all team members.";
        }
        if (norm) seenEmails.add(norm);
        if (Object.keys(e).length > 0) {
          hasErr = true;
          nextErrs[`member_${idx}`] = e;
        }
      });

      if (hasErr) {
        setFieldErrors(nextErrs);
        setGlobalError("Please fix errors in your team member forms.");
        return;
      }

      try {
        const chk = await apiFetch<{ conflicts: { email: string; message: string }[] }>(
          "/registrations/check-participants",
          {
            method: "POST",
            body: JSON.stringify({ challenge_slug: challengeSlug, emails: members.map((m) => m.email.trim()) }),
          }
        );
        if (chk.conflicts && chk.conflicts.length > 0) {
          const conflictMap = new Map(chk.conflicts.map((c) => [c.email.toLowerCase(), c.message]));
          members.forEach((m, idx) => {
            const msg = conflictMap.get(m.email.trim().toLowerCase());
            if (msg) {
              nextErrs[`member_${idx}`] = { ...(nextErrs[`member_${idx}`] || {}), email: msg };
            }
          });
          setFieldErrors(nextErrs);
          setGlobalError(chk.conflicts[0].message);
          return;
        }
      } catch {
        // Non-blocking fallback: final submit still enforces server-side transaction check.
      }

      setFieldErrors({});
      setStep(5);
      void persistDraft(5);
      return;
    }

    if (step === 5) {
      const errs = validateTeamInfo(teamInfo, regType);
      if (Object.keys(errs).length > 0) {
        setFieldErrors({ team: errs });
        setGlobalError("Please complete the required team details.");
        return;
      }
      setFieldErrors({});
      setStep(6);
      void persistDraft(6);
      return;
    }
  };

  const goBack = () => {
    setGlobalError(null);
    if (step === 5 && isSoloTier) {
      setStep(3);
      return;
    }
    if (step > 1 && step <= 6) {
      setStep(step - 1);
    }
  };

  const handleSubmitForPayment = async () => {
    setGlobalError(null);
    if (!feeCommitmentAccepted) {
      setGlobalError("Please acknowledge the fee readiness commitment before submitting.");
      return;
    }
    if (!consent.accurate || !consent.rules || !consent.terms || !consent.privacy) {
      setGlobalError("Please review and accept all four mandatory consent checkboxes.");
      return;
    }
    setSubmitting(true);
    try {
      const participants = [leader, ...members].map((p, idx) => ({
        ...p,
        is_team_leader: idx === 0,
      }));
      const regRes = await apiFetch<{ registration: Registration }>("/registrations", {
        method: "POST",
        body: JSON.stringify({
          registration_type: regType,
          challenge_slug: challengeSlug,
          team_info: {
            ...teamInfo,
            team_name: isSoloTier ? "" : teamInfo.team_name,
          },
          participants,
          payment_readiness: paymentReadiness,
          fee_commitment_accepted: feeCommitmentAccepted,
          consent_accurate: consent.accurate,
          consent_rules: consent.rules,
          consent_terms: consent.terms,
          consent_privacy: consent.privacy,
        }),
      });
      setPendingReg(regRes.registration);

      const st = regRes.registration.registration_status;
      if (["CONFIRMED", "UNDER_REVIEW", "WAITLISTED"].includes(st)) {
        trackAnalyticsEvent("registration_completed", {
          challenge_slug: regRes.registration.challenge_slug,
          registration_type: regRes.registration.registration_type,
        });
        toast.success(
          st === "CONFIRMED"
            ? "Registration confirmed!"
            : st === "UNDER_REVIEW"
            ? "Application submitted for review."
            : "Application added to the waitlist."
        );
        setStep(8);
        return;
      }

      const orderRes = await apiFetch<{ payment: PaymentRecord }>("/payments/create-order", {
        method: "POST",
        headers: {
          "Idempotency-Key": `order_${regRes.registration.id}_${Date.now()}`,
        },
        body: JSON.stringify({ registration_id: regRes.registration.id }),
      });
      setActivePayment(orderRes.payment);
      setStep(7);
    } catch (err) {
      if (err instanceof ApiError && err.details && typeof err.details === "object") {
        const detailsObj = err.details as Record<string, string>;
        const nextErrs: Record<string, Record<string, string>> = {};
        for (const [k, msg] of Object.entries(detailsObj)) {
          if (k === "participants.0.email") {
            nextErrs.leader = { ...(nextErrs.leader || {}), email: msg };
          } else {
            const m = k.match(/^participants\.(\d+)\.(.+)$/);
            if (m) {
              const pIdx = Number(m[1]);
              if (pIdx === 0) nextErrs.leader = { ...(nextErrs.leader || {}), [m[2]]: msg };
              else nextErrs[`member_${pIdx - 1}`] = { ...(nextErrs[`member_${pIdx - 1}`] || {}), [m[2]]: msg };
            }
          }
        }
        if (Object.keys(nextErrs).length > 0) {
          setFieldErrors(nextErrs);
        }
        const firstDetail = Object.values(detailsObj)[0];
        setGlobalError(firstDetail ? firstDetail : err.message);
      } else {
        setGlobalError((err as Error).message || "Unable to submit registration.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async (outcome: "success" | "failed" | "cancelled" | "pending") => {
    if (!activePayment) return;
    setSubmitting(true);
    setGlobalError(null);
    try {
      const res = await apiFetch<{ payment: PaymentRecord; registration: Registration }>(
        "/payments/verify",
        {
          method: "POST",
          headers: {
            "Idempotency-Key": `verify_${activePayment.order_id}_${outcome}_${Date.now()}`,
          },
          body: JSON.stringify({
            order_id: activePayment.order_id,
            simulate_outcome: outcome,
          }),
        }
      );
      setActivePayment(res.payment);
      setPendingReg(res.registration);

      if (res.payment.payment_status === "SUCCESS" && res.registration.registration_status === "CONFIRMED") {
        trackAnalyticsEvent("registration_completed", {
          challenge_slug: res.registration.challenge_slug,
          registration_type: res.registration.registration_type,
        });
        setStep(8);
      }
    } catch (err) {
      setGlobalError((err as Error).message || "Payment verification error.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRetryOrder = async () => {
    if (!pendingReg) return;
    setSubmitting(true);
    setGlobalError(null);
    try {
      const orderRes = await apiFetch<{ payment: PaymentRecord }>("/payments/create-order", {
        method: "POST",
        headers: { "Idempotency-Key": `retry_${pendingReg.id}_${Date.now()}` },
        body: JSON.stringify({ registration_id: pendingReg.id }),
      });
      setActivePayment(orderRes.payment);
    } catch (err) {
      setGlobalError((err as Error).message || "Unable to create retry order.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyRegistrationId = () => {
    if (!pendingReg) return;
    navigator.clipboard?.writeText(pendingReg.registration_code);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const formatINR = (n: number) => new Intl.NumberFormat("en-IN").format(n);

  if (authLoading || eventLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="glass-panel rounded-2xl p-8 space-y-3">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#00D4FF]" />
          <p className="text-sm font-medium text-[#AAB4C8]">Loading live challenge registration...</p>
        </div>
      </div>
    );
  }

  if (eventError || !event) {
    return <EventErrorState message="Unable to load live registration configuration from server." onRetry={() => void refetchEvent()} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
            Free Account Setup • ₹0 Upfront to Apply
          </span>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Register for All-India Innovation Code Challenge
          </h1>
          <p className="text-sm text-[#AAB4C8]">
            Create your OTP-verified participant account (or sign in) first. Right after, you will choose your challenge track, team size, and submit your application for review.
          </p>
        </div>

        <OtpAuthInline
          initialEmail={leader.email}
          title="Step 1: Participant Account Sign Up or Sign In"
          subtitle="Verify your email via OTP to unlock the Challenge Application & Draft Auto-Save."
          onVerified={async (verifiedEmail) => {
            setLeader((prev) => ({ ...prev, email: verifiedEmail }));
            await refetchUser();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8 2xl:max-w-6xl min-[2200px]:max-w-7xl min-[3200px]:max-w-[1600px]">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
          <span className="font-bold uppercase tracking-wider text-[#00D4FF]">
            Step {step} of 8 — {stepLabels[step - 1]}
          </span>
          <span className="flex items-center gap-2">
            {savingDraft && <Loader2 className="h-3 w-3 animate-spin text-[#00D4FF]" />}
            {draftStatusMsg && <span>{draftStatusMsg}</span>}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {stepLabels.map((lbl, idx) => {
            const sNum = idx + 1;
            const active = sNum <= step;
            return (
              <div
                key={lbl}
                title={lbl}
                className={`h-2 rounded-full transition-all ${
                  active ? "bg-gradient-to-r from-[#4263FF] to-[#00D4FF]" : "bg-white/10"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Active Registration & Multi-Challenge Quota Notice */}
      {activeUserRegs.length > 0 && step < 7 && (
        <div
          className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm ${
            quotaReached
              ? "border-amber-400/40 bg-amber-500/10"
              : "border-[#00D4FF]/35 bg-[#00D4FF]/10"
          }`}
        >
          <div>
            <p className={`font-bold ${quotaReached ? "text-amber-200" : "text-white"}`}>
              Active Challenge Quota: {activeUserRegs.length} / {maxChallenges} Track
              {maxChallenges > 1 ? "s" : ""} Used
              {quotaReached ? " (Limit Reached)" : ""}
            </p>
            <p className="mt-0.5 text-xs text-[#DCE3F2]">
              {quotaReached
                ? `Your account (${user.email}) has reached the maximum of ${maxChallenges} active registration${maxChallenges > 1 ? "s" : ""} allowed for this event.`
                : `You already hold ${activeUserRegs.length} active entry (${activeUserRegs.map((r) => `${r.challenge_sector}: ${r.registration_code}`).join(", ")}). You can register and pay separately for ${maxChallenges - activeUserRegs.length} more distinct challenge track${maxChallenges - activeUserRegs.length > 1 ? "s" : ""}.`}
            </p>
          </div>
          <Link
            href="/dashboard"
            className={`rounded-lg px-4 py-1.5 text-xs font-bold text-[#080D1B] ${
              quotaReached ? "bg-amber-400" : "bg-[#00D4FF]"
            }`}
          >
            View in Dashboard
          </Link>
        </div>
      )}

      {/* Draft Recovery Banner */}
      {resumableDraft && step < 7 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-5 py-3.5 text-sm">
          <div>
            <p className="font-bold text-white">Incomplete Registration Draft Found</p>
            <p className="text-xs text-[#AAB4C8]">
              Resume your saved progress from Step {resumableDraft.current_step}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applySavedDraft}
              className="rounded-lg bg-[#00D4FF] px-4 py-1.5 text-xs font-bold text-[#080D1B]"
            >
              Resume Draft
            </button>
            <button
              type="button"
              onClick={() => setResumableDraft(null)}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-[#AAB4C8]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* STEP 1 — SELECT CHALLENGE */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Select Your Challenge</h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  Choose the societal challenge track you or your team wants to solve.
                </p>
              </div>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                      selectedCategory === "all"
                        ? "bg-[#00D4FF] text-[#080D1B]"
                        : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                    }`}
                  >
                    All ({challenges.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                        selectedCategory === cat.slug
                          ? "bg-[#00D4FF] text-[#080D1B]"
                          : "border border-white/15 bg-white/5 text-[#AAB4C8] hover:text-white"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                {challenges
                  .filter(
                    (ch) =>
                      selectedCategory === "all" ||
                      (ch.category_slug || "").toLowerCase() === selectedCategory.toLowerCase() ||
                      ch.sector.toLowerCase() === selectedCategory.toLowerCase()
                  )
                  .map((ch) => {
                  const selected = challengeSlug === ch.slug;
                  const expanded = expandedChallenge === ch.slug;
                  const existingOnTrack = activeUserRegs.find((r) => r.challenge_slug === ch.slug);
                  return (
                    <div
                      key={ch.slug}
                      onClick={() => setChallengeSlug(ch.slug)}
                      className={`cursor-pointer rounded-2xl p-5 transition ${
                        selected
                          ? "border-2 border-[#00D4FF] bg-[#132044]"
                          : existingOnTrack
                            ? "border border-emerald-400/35 bg-emerald-500/5 hover:border-emerald-400/60"
                            : "glass-panel hover:border-white/30"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: `${ch.accent_color}22`, color: ch.accent_color }}
                        >
                          {ch.code} • {ch.sector}
                        </span>
                        <div className="flex items-center gap-2">
                          {existingOnTrack && (
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              Entered • {existingOnTrack.registration_status.replaceAll("_", " ")}
                            </span>
                          )}
                          {selected && <CheckCircle2 className="h-5 w-5 text-[#00D4FF]" />}
                        </div>
                      </div>
                      <h3 className="mt-3 text-lg font-bold text-white">{ch.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#AAB4C8]">{ch.short_summary}</p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedChallenge(expanded ? null : ch.slug);
                        }}
                        className="mt-3 text-xs font-semibold text-[#00D4FF] hover:underline"
                      >
                        {expanded ? "Hide full problem statement" : "View full problem statement"}
                      </button>
                      {expanded && (
                        <div className="mt-3 border-t border-white/10 pt-3 text-xs text-[#AAB4C8] space-y-2">
                          <p><strong className="text-white">Problem:</strong> {ch.problem_statement}</p>
                          <p><strong className="text-white">Impact:</strong> {ch.expected_social_impact}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2 — TEAM SIZE & REGISTRATION TIER */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Select Participation Type &amp; Tier</h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  {approvalRequired
                    ? "Submit your application free today (₹0 upfront). Tier fees apply only if your entry is selected & payment is unlocked."
                    : "Consolidated fee paid once by the primary participant or Team Leader. Open to students and working professionals across India."}
                </p>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                {activeTiers.map((tier) => {
                  const selected = regType === tier.code;
                  const gstRate = event.gst_rate_percent ?? 18;
                  const b = getTierFeeBreakdown(tier, gstRate);
                  return (
                    <button
                      type="button"
                      key={tier.code}
                      onClick={() => setRegType(tier.code)}
                      className={`text-left rounded-2xl p-6 transition ${
                        selected
                          ? "card-3d border-2 border-[#00D4FF] bg-[#132044] shadow-xl shadow-[#00D4FF]/15"
                          : "glass-panel card-3d hover:border-white/30"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-white">{tier.label}</span>
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-[#00D4FF]">
                          {tier.team_size} {tier.team_size === 1 ? "Participant" : "Participants"}
                        </span>
                      </div>
                      <p className="mt-4 text-3xl font-extrabold text-white">
                        ₹{formatINR(b.initTotal)}
                      </p>
                      {b.initTotal > 0 && b.initGST > 0 && (
                        <p className="mt-0.5 text-[11px] text-[#AAB4C8]">
                          Base ₹{formatINR(b.initBase)} + {gstRate}% GST (₹{formatINR(b.initGST)})
                        </p>
                      )}
                      {b.selTotal > 0 && (
                        <p className="mt-1 text-[11px] font-medium text-[#00D4FF]">
                          + ₹{formatINR(b.selTotal)} ({b.selGST > 0 ? `incl. ${gstRate}% GST` : "no GST"}) after Round 1 selection
                        </p>
                      )}
                      {approvalRequired && (
                        <p className="mt-2 inline-block rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          ₹0 due now • Pay only if shortlisted
                        </p>
                      )}
                      <p className="mt-2 text-xs leading-relaxed text-[#AAB4C8]">{tier.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3 — PARTICIPANT / TEAM LEADER DETAILS */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  {isSoloTier ? "Participant Details" : "Team Leader Details"}
                </h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  Verify your email to enable secure draft saving and consolidated payment checkout.
                </p>
              </div>

              {!user ? (
                <OtpAuthInline
                  initialEmail={leader.email}
                  title="Step 1: Participant Account Sign In or Sign Up"
                  subtitle="Sign in with your account or create a new OTP-verified account first, then continue filling your Challenge Registration details."
                  onVerified={async (verifiedEmail) => {
                    setLeader((prev) => ({ ...prev, email: verifiedEmail }));
                    await refetchUser();
                  }}
                />
              ) : (
                <div className="glass-panel rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                    <span>
                      {isSoloTier ? "Verified Participant Email:" : "Verified Leader Email:"} <strong>{user.email}</strong>
                    </span>
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  </div>
                  <ParticipantFormFields
                    value={leader}
                    onChange={setLeader}
                    errors={fieldErrors.leader || {}}
                    lockEmail={true}
                    labelPrefix={isSoloTier ? "" : "Leader "}
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 4 — ADD TEAM MEMBERS */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Add Team Members</h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  Mixed teams across colleges, startups, and working professionals are welcome. All member emails must be unique.
                </p>
              </div>

              <div className="glass-panel rounded-xl p-4 text-xs text-[#AAB4C8] flex items-center justify-between">
                <span>
                  <Users className="inline h-4 w-4 text-[#00D4FF] mr-1.5" />
                  Leader: <strong className="text-white">{leader.full_name || leader.email}</strong>
                </span>
                <span>Total Team Size: <strong className="text-white">{1 + members.length}</strong></span>
              </div>

              {members.map((m, idx) => (
                <div key={idx} className="glass-panel rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="text-base font-bold text-white">Team Member #{idx + 2}</h3>
                    <span className="text-xs text-[#00D4FF]">
                      {CATEGORY_LABELS[m.participant_category]}
                    </span>
                  </div>
                  <ParticipantFormFields
                    value={m}
                    onChange={(updated) => {
                      const next = [...members];
                      next[idx] = updated;
                      setMembers(next);
                    }}
                    errors={fieldErrors[`member_${idx}`] || {}}
                  />
                </div>
              ))}
            </div>
          )}

          {/* STEP 5 — TEAM / TECHNICAL PROFILE */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  {isSoloTier ? "Technical Profile & Solution Plan" : "Team & Technical Profile"}
                </h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  Tell us about your technical stack. AI is optional—any engineering stack is welcome.
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                {!isSoloTier && (
                  <div>
                    <label className="block text-xs font-medium text-[#AAB4C8]">
                      Team Name *
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={teamInfo.team_name}
                      onChange={(e) => {
                        setTeamInfo({ ...teamInfo, team_name: e.target.value });
                        if (fieldErrors.team?.team_name) {
                          setFieldErrors({ ...fieldErrors, team: { ...fieldErrors.team, team_name: "" } });
                        }
                      }}
                      placeholder="e.g. CivicStack (2–150 chars)"
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none ${
                        fieldErrors.team?.team_name ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
                      }`}
                    />
                    {fieldErrors.team?.team_name && (
                      <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.team_name}</p>
                    )}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#AAB4C8]">
                      Primary Programming Languages (comma-separated) *
                    </label>
                    <CommaListInput
                      value={teamInfo.primary_languages}
                      onChange={(primary_languages) =>
                        setTeamInfo({
                          ...teamInfo,
                          primary_languages,
                        })
                      }
                      placeholder="TypeScript, Go, Python"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                    />
                    {fieldErrors.team?.primary_languages && (
                      <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.primary_languages}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#AAB4C8]">
                      Technical Skills (comma-separated) *
                    </label>
                    <CommaListInput
                      value={teamInfo.technical_skills}
                      onChange={(technical_skills) =>
                        setTeamInfo({
                          ...teamInfo,
                          technical_skills,
                        })
                      }
                      placeholder="REST APIs, Offline Storage, PostgreSQL"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                    />
                    {fieldErrors.team?.technical_skills && (
                      <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.technical_skills}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#AAB4C8]">Technology Stack (comma-separated)</label>
                  <CommaListInput
                    value={teamInfo.tech_stack}
                    onChange={(tech_stack) => {
                      setTeamInfo({
                        ...teamInfo,
                        tech_stack,
                      });
                      if (fieldErrors.team?.tech_stack) {
                        setFieldErrors({ ...fieldErrors, team: { ...fieldErrors.team, tech_stack: "" } });
                      }
                    }}
                    placeholder="Next.js, Go, PostgreSQL, Docker"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                  />
                  {fieldErrors.team?.tech_stack && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.tech_stack}</p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#AAB4C8]">GitHub URL (optional)</label>
                    <input
                      type="url"
                      maxLength={500}
                      value={teamInfo.github_url || ""}
                      onChange={(e) => {
                        setTeamInfo({ ...teamInfo, github_url: e.target.value });
                        if (fieldErrors.team?.github_url) {
                          setFieldErrors({ ...fieldErrors, team: { ...fieldErrors.team, github_url: "" } });
                        }
                      }}
                      placeholder="https://github.com/..."
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none ${
                        fieldErrors.team?.github_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
                      }`}
                    />
                    {fieldErrors.team?.github_url && (
                      <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.github_url}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#AAB4C8]">LinkedIn URL (optional)</label>
                    <input
                      type="url"
                      maxLength={500}
                      value={teamInfo.linkedin_url || ""}
                      onChange={(e) => {
                        setTeamInfo({ ...teamInfo, linkedin_url: e.target.value });
                        if (fieldErrors.team?.linkedin_url) {
                          setFieldErrors({ ...fieldErrors, team: { ...fieldErrors.team, linkedin_url: "" } });
                        }
                      }}
                      placeholder="https://linkedin.com/in/..."
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none ${
                        fieldErrors.team?.linkedin_url ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"
                      }`}
                    />
                    {fieldErrors.team?.linkedin_url && (
                      <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.linkedin_url}</p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#AAB4C8]">
                      Initial Solution Approach / Technical Interests * (40–2,000 chars)
                    </label>
                    {(() => {
                      const len = (teamInfo.technical_interests || "").trim().length;
                      const colorClass =
                        len > SOLUTION_APPROACH_MAX_CHARS
                          ? "text-rose-400 font-semibold"
                          : len >= SOLUTION_APPROACH_MIN_CHARS
                          ? "text-emerald-400"
                          : "text-[#AAB4C8]";
                      return (
                        <span className={`text-[11px] ${colorClass}`}>
                          {len} / {SOLUTION_APPROACH_MAX_CHARS} chars
                        </span>
                      );
                    })()}
                  </div>
                  <textarea
                    rows={3}
                    value={teamInfo.technical_interests || ""}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      const nextLen = nextVal.trim().length;
                      setTeamInfo({ ...teamInfo, technical_interests: nextVal });
                      if (nextLen > SOLUTION_APPROACH_MAX_CHARS) {
                        setFieldErrors({
                          ...fieldErrors,
                          team: {
                            ...fieldErrors.team,
                            technical_interests: `Maximum ${SOLUTION_APPROACH_MAX_CHARS.toLocaleString()} characters allowed (currently ${nextLen.toLocaleString()} / ${SOLUTION_APPROACH_MAX_CHARS.toLocaleString()}).`,
                          },
                        });
                      } else if (fieldErrors.team?.technical_interests) {
                        setFieldErrors({
                          ...fieldErrors,
                          team: { ...fieldErrors.team, technical_interests: "" },
                        });
                      }
                    }}
                    placeholder={
                      isSoloTier
                        ? "Briefly describe the architecture or prototype plan you intend to build for the selected problem (40–2,000 chars)..."
                        : "Briefly describe the architecture or prototype plan your team intends to build for the selected problem (40–2,000 chars)..."
                    }
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-white focus:border-[#00D4FF] focus:outline-none ${
                      fieldErrors.team?.technical_interests ||
                      (teamInfo.technical_interests || "").trim().length > SOLUTION_APPROACH_MAX_CHARS
                        ? "border-rose-500/80 bg-rose-500/5"
                        : "border-white/15 bg-[#080D1B]"
                    }`}
                  />
                  {fieldErrors.team?.technical_interests && (
                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.team.technical_interests}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6 — REVIEW AND CONFIRMATION */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Review & Confirm</h1>
                <p className="mt-1 text-sm text-[#AAB4C8]">
                  Verify all details below before submitting.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="glass-panel rounded-2xl p-5 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#00D4FF]">Event & Track</span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-xs text-[#AAB4C8] hover:text-white">
                        <Edit3 className="h-3 w-3" /> Edit Challenge
                      </button>
                      <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-1 text-xs text-[#AAB4C8] hover:text-white">
                        <Edit3 className="h-3 w-3" /> Edit Tier
                      </button>
                    </div>
                  </div>
                  <p className="font-bold text-white">{event.name}</p>
                  <p className="text-[#AAB4C8]">
                    Challenge: <strong className="text-white">{selectedChallenge?.sector} — {selectedChallenge?.title}</strong>
                  </p>
                  <p className="text-[#AAB4C8]">
                    Registration Type: <strong className="text-white uppercase">{regType.replace("_", " ")}</strong>
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-5 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#00D4FF]">
                      {isSoloTier ? "Participant & Payable Fee" : "Team & Payable Fee"}
                    </span>
                    <button onClick={() => setStep(5)} className="inline-flex items-center gap-1 text-xs text-[#AAB4C8] hover:text-white">
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  {!isSoloTier && (
                    <p className="text-[#AAB4C8]">Team Name: <strong className="text-white">{teamInfo.team_name || leader.full_name}</strong></p>
                  )}
                  <p className="text-[#AAB4C8]">
                    {isSoloTier ? "Participant:" : "Team Leader:"}{" "}
                    <strong className="text-white">{leader.full_name} ({leader.email})</strong>
                  </p>
                  <div className="pt-1">
                    <p className="text-xl font-extrabold text-[#00D4FF]">
                      Total Payable: ₹{formatINR(feeBreakdown.initTotal)}
                    </p>
                    {feeBreakdown.initGST > 0 && (
                      <p className="text-xs text-[#AAB4C8]">
                        Includes ₹{formatINR(feeBreakdown.initBase)} Base + {feeBreakdown.gstRate}% GST (₹{formatINR(feeBreakdown.initGST)})
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase text-[#00D4FF]">
                    {isSoloTier ? "Participant Profile" : `Participants (${1 + members.length})`}
                  </span>
                  <button
                    onClick={() => setStep(isSoloTier ? 3 : 4)}
                    className="inline-flex items-center gap-1 text-xs text-[#AAB4C8] hover:text-white"
                  >
                    <Edit3 className="h-3 w-3" /> {isSoloTier ? "Edit Profile" : "Edit Members"}
                  </button>
                </div>
                <div className="divide-y divide-white/10 text-sm">
                  {[leader, ...members].map((p, i) => (
                    <div key={i} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-white">{p.full_name}</span>
                        {i === 0 && (
                          <span className="ml-2 rounded bg-[#4263FF]/30 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF]">
                            {isSoloTier ? "INDIVIDUAL" : "LEADER"}
                          </span>
                        )}
                        <p className="text-xs text-[#AAB4C8]">{p.email} • {p.phone}</p>
                      </div>
                      <div className="text-right text-xs text-[#AAB4C8]">
                        <p>{CATEGORY_LABELS[p.participant_category]}</p>
                        <p>{p.city}, {p.state}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fee Readiness & Intent */}
              <div className="glass-panel rounded-2xl p-6 space-y-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                      Fee Readiness & Activation Flow
                    </p>
                    <p className="mt-0.5 text-xs text-[#AAB4C8]">
                      {approvalRequired
                        ? `No payment is collected now. If our organizing panel unlocks your cohort, the Round 1 fee (₹${formatINR(totalFee)}) becomes payable within the announced window.`
                        : `Your registration requires ₹${formatINR(totalFee)} checkout in the next step.`}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-white">
                    {isSoloTier ? "How will you cover the fee if unlocked?" : "How will your team cover the fee if unlocked?"}
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {[
                      {
                        val: "SELF_OR_TEAM" as const,
                        title: isSoloTier ? "Self Funded" : "Self / Team Funded",
                        sub: "Ready to pay directly via UPI, Card, or NetBanking when unlocked.",
                      },
                      {
                        val: "REIMBURSEMENT" as const,
                        title: "College / Employer Sponsored",
                        sub: "Will complete payment upon selection approval.",
                      },
                      {
                        val: "NEED_WAIVER" as const,
                        title: "Need Concession Review",
                        sub: "Request organizer review for fee waiver if eligible.",
                      },
                    ].map((opt) => {
                      const active = paymentReadiness === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setPaymentReadiness(opt.val)}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            active
                              ? "border-[#00D4FF] bg-[#00D4FF]/10 text-white"
                              : "border-white/10 bg-[#080D1B]/60 text-[#AAB4C8] hover:border-white/25"
                          }`}
                        >
                          <p className="text-xs font-bold text-white">{opt.title}</p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#AAB4C8]">{opt.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-[#4263FF]/30 bg-[#4263FF]/10 p-3.5 text-[#D8E2F8] hover:text-white">
                  <input
                    type="checkbox"
                    checked={feeCommitmentAccepted}
                    onChange={(e) => setFeeCommitmentAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-white/30 bg-[#080D1B] accent-[#00D4FF]"
                  />
                  <span className="text-xs leading-relaxed">
                    I acknowledge the participation fee is <strong>₹{formatINR(totalFee)}</strong>
                    {(selectedTier?.selection_fee_inr ?? 0) > 0
                      ? ` for Round 1 (+ ₹${formatINR(selectedTier!.selection_fee_inr!)} only if shortlisted for Round 2)`
                      : ""}
                    {approvalRequired
                      ? ", and that no fee is charged today — payment unlocks only after organizer shortlisting & fee confirmation within the announced window."
                      : ", and proceed to secure online checkout."}
                  </span>
                </label>
              </div>

              {/* Un-preselected Mandatory Consent Checkboxes */}
              <div className="glass-panel rounded-2xl p-6 space-y-3 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-white">Mandatory Declarations</p>
                {[
                  { key: "accurate" as const, label: "I confirm that the information provided is accurate." },
                  { key: "rules" as const, label: "I agree to the event participation rules." },
                  {
                    key: "terms" as const,
                    label: (
                      <>
                        I agree to the{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#00D4FF] underline hover:text-white"
                        >
                          Terms &amp; Conditions
                        </Link>
                        .
                      </>
                    ),
                  },
                  {
                    key: "privacy" as const,
                    label: (
                      <>
                        I agree to the{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#00D4FF] underline hover:text-white"
                        >
                          Privacy Policy
                        </Link>
                        .
                      </>
                    ),
                  },
                ].map((c) => (
                  <label key={c.key} className="flex items-start gap-3 cursor-pointer text-[#AAB4C8] hover:text-white">
                    <input
                      type="checkbox"
                      checked={consent[c.key]}
                      onChange={(e) => setConsent({ ...consent, [c.key]: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-white/30 bg-[#080D1B] accent-[#00D4FF]"
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitForPayment}
                className="w-full rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] py-3.5 text-sm font-bold text-white shadow-xl shadow-[#4263FF]/30 disabled:opacity-50"
              >
                {submitting
                  ? approvalRequired
                    ? "Submitting Application..."
                    : "Preparing Checkout..."
                  : approvalRequired
                    ? `Submit Application for Review (Fee ₹${formatINR(totalFee)} if unlocked)`
                    : `Proceed to Checkout — ₹${formatINR(totalFee)}`}
              </button>
            </div>
          )}

          {/* STEP 7 — PAYMENT CHECKOUT */}
          {step === 7 && pendingReg && (
            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                      Secure Checkout
                    </span>
                    <h1 className="mt-1 text-2xl font-bold text-white">Complete Payment</h1>
                    <p className="mt-1 text-xs font-semibold text-white">
                      {pendingReg.challenge_sector || selectedChallenge?.sector}:{" "}
                      {pendingReg.challenge_title || selectedChallenge?.title}
                    </p>
                    <p className="mt-1 text-xs text-[#AAB4C8]">
                      Registration Ref: <strong className="text-white">{pendingReg.registration_code}</strong> •{" "}
                      Order ID: <strong className="text-white">{activePayment?.order_id || "Pending"}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#AAB4C8]">
                      {(pendingReg.selection_fee_inr ?? 0) > 0 ? "1st Payment (Due Now)" : "Total Payable"}
                    </p>
                    <p className="text-3xl font-extrabold text-[#00D4FF]">
                      ₹{formatINR(pendingReg.initial_fee_inr ?? pendingReg.total_amount)}
                    </p>
                  </div>
                </div>

                {(pendingReg.selection_fee_inr ?? 0) > 0 && (
                  <div className="mt-5 rounded-xl border border-[#00D4FF]/25 bg-[#080D1B]/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                      Two-Stage Payment Schedule
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
                      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                        <p className="text-[#AAB4C8]">1st Payment (Now — Round 1)</p>
                        <p className="mt-1 text-base font-bold text-white">
                          ₹{formatINR(pendingReg.initial_fee_inr ?? pendingReg.total_amount)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                        <p className="text-[#AAB4C8]">2nd Payment (After Shortlist)</p>
                        <p className="mt-1 text-base font-bold text-[#00D4FF]">
                          ₹{formatINR(pendingReg.selection_fee_inr!)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                        <p className="text-[#AAB4C8]">Total Track Fee</p>
                        <p className="mt-1 text-base font-bold text-white">
                          ₹{formatINR((pendingReg.initial_fee_inr ?? pendingReg.total_amount) + pendingReg.selection_fee_inr!)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] text-[#AAB4C8]">
                      Once your Round 1 solution is shortlisted, your 1st payment is already deducted — you only pay the remaining ₹
                      {formatINR(pendingReg.selection_fee_inr!)} in your Dashboard to unlock Round 2.
                    </p>
                  </div>
                )}

                {activePayment && activePayment.payment_status !== "CREATED" && (
                  <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
                    Current Payment Status: <strong>{activePayment.payment_status}</strong>
                    {activePayment.failure_reason && <p className="mt-1 text-xs">{activePayment.failure_reason}</p>}
                  </div>
                )}

                {pendingReg.payment_due_at && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-4 py-2.5 text-xs text-[#D8E2F8]">
                    <Clock className="h-4 w-4 shrink-0 text-[#00D4FF]" />
                    <span>
                      Payment window closes:{" "}
                      <strong className="text-white">
                        {new Date(pendingReg.payment_due_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </strong>
                    </span>
                  </div>
                )}

                {!activePayment ? (
                  <div className="mt-6 rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 p-5">
                    <p className="text-sm font-bold text-white">Your payment access is unlocked!</p>
                    <p className="mt-1 text-xs text-[#AAB4C8]">
                      Generate your payment order below or continue checkout directly in your Participant Dashboard.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleCreateRetryOrder}
                        className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {submitting ? "Generating Order..." : "Generate Payment Order"}
                      </button>
                      <Link
                        href="/dashboard"
                        className="rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/5"
                      >
                        Go to Dashboard
                      </Link>
                    </div>
                  </div>
                ) : activePayment.provider === "cashfree" && activePayment.provider_session_id ? (
                  <div className="mt-6 rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <CreditCard className="h-4 w-4 text-[#00D4FF]" />
                      Pay Securely via Cashfree Gateway
                    </div>
                    <p className="text-xs text-[#AAB4C8]">
                      Supports UPI, Credit/Debit Cards, and NetBanking. Verification happens server-side immediately after completion.
                    </p>
                    {activePayment.payment_status === "FAILED" ||
                    activePayment.payment_status === "CANCELLED" ||
                    activePayment.payment_status === "EXPIRED" ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleCreateRetryOrder}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-xs font-bold text-[#080D1B] disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                        {submitting ? "Creating Retry Order..." : "Initiate Safe Payment Retry"}
                      </button>
                    ) : activePayment.payment_status === "PENDING" ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={async () => {
                          setSubmitting(true);
                          setGlobalError(null);
                          try {
                            const ver = await apiFetch<{ payment: PaymentRecord; registration: Registration }>("/payments/verify", {
                              method: "POST",
                              headers: { "Idempotency-Key": `cf_ver_${activePayment.order_id}_${Date.now()}` },
                              body: JSON.stringify({ order_id: activePayment.order_id }),
                            });
                            setActivePayment(ver.payment);
                            setPendingReg(ver.registration);
                            if (ver.payment.payment_status === "SUCCESS" && ver.registration.registration_status === "CONFIRMED") {
                              trackAnalyticsEvent("registration_completed", {
                                challenge_slug: ver.registration.challenge_slug,
                                registration_type: ver.registration.registration_type,
                              });
                              setStep(8);
                            }
                          } catch (err) {
                            setGlobalError((err as Error).message || "Unable to verify Cashfree payment status.");
                          } finally {
                            setSubmitting(false);
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#00D4FF]/50 bg-[#00D4FF]/15 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                        {submitting ? "Checking Status..." : "Refresh Payment Status"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={async () => {
                          setSubmitting(true);
                          setGlobalError(null);
                          try {
                            const cfRes = await launchCashfreeCheckout(
                              activePayment.provider_session_id!,
                              activePayment.provider_env
                            );
                            if (!cfRes.completed && cfRes.error) {
                              setGlobalError(cfRes.error);
                            }
                            const ver = await apiFetch<{ payment: PaymentRecord; registration: Registration }>("/payments/verify", {
                              method: "POST",
                              headers: { "Idempotency-Key": `cf_ver_${activePayment.order_id}_${Date.now()}` },
                              body: JSON.stringify({ order_id: activePayment.order_id }),
                            });
                            setActivePayment(ver.payment);
                            setPendingReg(ver.registration);
                            if (ver.payment.payment_status === "SUCCESS" && ver.registration.registration_status === "CONFIRMED") {
                              trackAnalyticsEvent("registration_completed", {
                                challenge_slug: ver.registration.challenge_slug,
                                registration_type: ver.registration.registration_type,
                              });
                              setStep(8);
                            }
                          } catch (err) {
                            setGlobalError((err as Error).message || "Unable to complete Cashfree checkout.");
                          } finally {
                            setSubmitting(false);
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                        {submitting ? "Verifying Payment..." : "Pay Now via Cashfree"}
                      </button>
                    )}
                  </div>
                ) : activePayment.provider === "dummy" || (!activePayment.provider && IS_DEV_MODE) ? (
                  <div className="mt-6 rounded-2xl border border-[#4263FF]/40 bg-[#4263FF]/10 p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <CreditCard className="h-4 w-4 text-[#00D4FF]" />
                      Test Payment Simulator
                    </div>
                    <p className="mt-1 text-xs text-[#AAB4C8]">
                      Simulate a payment outcome to verify registration confirmation end-to-end. Cashfree Checkout activates automatically once{" "}
                      <code className="text-cyan-300">PAYMENT_PROVIDER=cashfree</code> and API keys are set in{" "}
                      <code className="text-cyan-300">.env</code>.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSimulatePayment("success")}
                        className="rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        Simulate Successful Payment
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSimulatePayment("failed")}
                        className="rounded-xl bg-rose-600/80 px-4 py-3 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-50"
                      >
                        Simulate Failed Payment
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSimulatePayment("cancelled")}
                        className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50"
                      >
                        Simulate Cancelled Payment
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSimulatePayment("pending")}
                        className="rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 py-3 text-xs font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
                      >
                        Simulate Pending Payment
                      </button>
                    </div>

                    {(activePayment?.payment_status === "FAILED" || activePayment?.payment_status === "CANCELLED") && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleCreateRetryOrder}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-xs font-bold text-[#080D1B]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Initiate Safe Payment Retry
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-[#AAB4C8]">
                    Proceed via the configured payment gateway session.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 8 — CONFIRMED OR UNDER REVIEW STATUS */}
          {step === 8 && pendingReg && (
            pendingReg.registration_status === "CONFIRMED" ? (
              <div className="glass-panel rounded-2xl p-6 sm:p-10 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Payment Verified & Confirmed
                    </span>
                    <h1 className="mt-3 text-3xl font-extrabold text-white">Registration Confirmed!</h1>
                    <p className="mt-1 text-sm text-[#AAB4C8]">
                      {pendingReg.registration_type === "solo"
                        ? `You are officially registered for ${event.name}.`
                        : `Your team is officially registered for ${event.name}.`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00D4FF]/40 bg-[#080D1B] p-4 text-right">
                    <p className="text-[11px] uppercase tracking-wider text-[#AAB4C8]">Registration ID</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono text-lg font-extrabold text-[#00D4FF]">
                        {pendingReg.registration_code}
                      </span>
                      <button
                        type="button"
                        onClick={copyRegistrationId}
                        className="rounded-lg border border-white/15 p-1.5 text-[#AAB4C8] hover:text-white"
                        title="Copy Registration ID"
                      >
                        {copiedId ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 text-sm">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">Selected Challenge</p>
                    <p className="mt-1 font-bold text-white">{pendingReg.challenge_sector}: {pendingReg.challenge_title}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">
                      {pendingReg.registration_type === "solo" ? "Participation Tier" : "Team / Type"}
                    </p>
                    <p className="mt-1 font-bold text-white">
                      {pendingReg.registration_type === "solo"
                        ? "Individual (Solo)"
                        : `${pendingReg.team_name || "Team"} (${pendingReg.team_size} member${pendingReg.team_size > 1 ? "s" : ""})`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">Amount Paid</p>
                    <p className="mt-1 font-bold text-emerald-300">
                      ₹{formatINR(pendingReg.total_amount)} • {activePayment?.transaction_id || "Verified"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={async () => {
                      setSubmitting(true);
                      setGlobalError(null);
                      try {
                        await downloadProtectedFile(
                          `/registrations/${pendingReg.id}/pdf`,
                          `PMRG-Invoice-${pendingReg.registration_code}.pdf`
                        );
                      } catch (err) {
                        setGlobalError((err as Error).message || "Unable to download invoice PDF.");
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" /> Download Official Invoice PDF
                  </button>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/5"
                  >
                    Open Participant Dashboard <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-6 sm:p-10 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                      <Clock className="h-4 w-4" /> {pendingReg.registration_status.replaceAll("_", " ")} — No Payment Collected Yet
                    </span>
                    <h1 className="mt-3 text-3xl font-extrabold text-white">Application Received!</h1>
                    <p className="mt-1 text-sm text-[#AAB4C8]">
                      {pendingReg.registration_type === "solo"
                        ? `Your individual application for ${event.name} is saved and queued for organizer review.`
                        : `Your team application for ${event.name} is saved and queued for organizer review.`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00D4FF]/40 bg-[#080D1B] p-4 text-right">
                    <p className="text-[11px] uppercase tracking-wider text-[#AAB4C8]">Application Reference</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-mono text-lg font-extrabold text-[#00D4FF]">
                        {pendingReg.registration_code}
                      </span>
                      <button
                        type="button"
                        onClick={copyRegistrationId}
                        className="rounded-lg border border-white/15 p-1.5 text-[#AAB4C8] hover:text-white"
                        title="Copy Application Reference"
                      >
                        {copiedId ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 text-sm">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">Selected Challenge</p>
                    <p className="mt-1 font-bold text-white">{pendingReg.challenge_sector}: {pendingReg.challenge_title}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">
                      {pendingReg.registration_type === "solo" ? "Participation Tier" : "Team"}
                    </p>
                    <p className="mt-1 font-bold text-white">
                      {pendingReg.registration_type === "solo"
                        ? "Individual (Solo)"
                        : `${pendingReg.team_name || "Team"} (${pendingReg.team_size} member${pendingReg.team_size > 1 ? "s" : ""})`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-[#AAB4C8]">Track Fee (If Unlocked)</p>
                    <p className="mt-1 font-bold text-[#00D4FF]">
                      ₹{formatINR(pendingReg.initial_fee_inr ?? pendingReg.total_amount)} (Incl. GST)
                    </p>
                    {(pendingReg.initial_gst_inr ?? 0) > 0 && (
                      <p className="mt-0.5 text-[11px] text-[#AAB4C8]">
                        Base ₹{formatINR(pendingReg.initial_base_fee_inr || 0)} + {pendingReg.gst_rate_percent ?? 18}% GST ₹{formatINR(pendingReg.initial_gst_inr || 0)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-5 space-y-2.5 text-xs text-[#AAB4C8]">
                  <p className="font-bold uppercase tracking-wider text-white">What Happens Next</p>
                  <p>
                    {pendingReg.registration_type === "solo" ? (
                      <>
                        1. You will receive an acknowledgement email with reference{" "}
                        <strong className="text-white">{pendingReg.registration_code}</strong>.
                      </>
                    ) : (
                      <>
                        1. Your team leader and members receive an acknowledgement email with reference{" "}
                        <strong className="text-white">{pendingReg.registration_code}</strong>.
                      </>
                    )}
                  </p>
                  <p>
                    2. Shortlisted {pendingReg.registration_type === "solo" ? "entries" : "teams"} receive a Cohort Seat Priority invite via email and Dashboard before payment opens.
                  </p>
                  <p>3. Once your cohort payment window is unlocked, complete checkout in your Dashboard within the deadline to confirm your seat and unlock Round 1 submissions.</p>
                  {pendingReg.team_size > 1 && (
                    <p className="text-[#00D4FF]">
                      Note for Team Members: Members can view status and submit Round 1/2 solutions anytime by signing up with OTP on <strong>Participant Login</strong> using the same registered member email.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-6 py-3 text-sm font-bold text-white"
                  >
                    Open Participant Dashboard <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation Buttons for Steps 1..5 */}
      {step >= 1 && step <= 5 && (
        <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 1}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-[#AAB4C8] hover:text-white disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-7 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#4263FF]/25"
          >
            Continue <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
