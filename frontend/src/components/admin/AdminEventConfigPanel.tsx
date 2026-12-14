"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import type { EventConfig, EventFAQItem, EventTimelineItem } from "@/types";
import { CalendarClock, HelpCircle, Link2, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";

interface Props {
  eventCfg: EventConfig;
  onEventUpdated: (updated: EventConfig) => void;
}

export function AdminEventConfigPanel({ eventCfg, onEventUpdated }: Props) {
  const toast = useToast();

  // --- Section 1: Identity & Schedule ---
  const [identity, setIdentity] = useState({
    name: eventCfg.name || "",
    tagline: eventCfg.tagline || "",
    description: eventCfg.description || "",
    event_start_date: eventCfg.event_start_date || "",
    registration_deadline: eventCfg.registration_deadline || "",
    finale_date: eventCfg.finale_date || "",
    finale_venue: eventCfg.finale_venue || "",
  });
  const [identityBusy, setIdentityBusy] = useState(false);

  // --- Section 2: Controls, Capacity & Policy ---
  const [controls, setControls] = useState({
    is_registration_open: eventCfg.is_registration_open,
    payment_approval_required: eventCfg.payment_approval_required ?? true,
    max_challenges_per_participant: String(eventCfg.max_challenges_per_participant ?? 2),
    registration_capacity: eventCfg.registration_capacity != null ? String(eventCfg.registration_capacity) : "",
    announcement_banner: eventCfg.announcement_banner || "",
    refund_policy: eventCfg.refund_policy || "",
    terms_version: eventCfg.terms_version || "v1.0",
    privacy_version: eventCfg.privacy_version || "v1.0",
  });
  const [controlsBusy, setControlsBusy] = useState(false);

  // --- Section 3: Contact & Social Links ---
  const [contact, setContact] = useState({
    contact_email: eventCfg.contact_email || "",
    contact_phone: eventCfg.contact_phone || "",
    website: eventCfg.social_links?.website || "",
    github: eventCfg.social_links?.github || "",
    linkedin: eventCfg.social_links?.linkedin || "",
    discord: eventCfg.social_links?.discord || "",
    x: eventCfg.social_links?.x || "",
  });
  const [contactBusy, setContactBusy] = useState(false);

  // --- Section 4: Timeline Stages (Normalized CRUD) ---
  const [stages, setStages] = useState<EventTimelineItem[]>([]);
  const [stagesLoading, setStagesLoading] = useState(true);
  const [newStage, setNewStage] = useState({
    stage: "",
    title: "",
    window: "",
    description: "",
    deadline_at: "",
    sort_order: 0,
  });
  const [stageBusyId, setStageBusyId] = useState<string | null>(null);

  // --- Section 5: FAQs (Normalized CRUD) ---
  const [faqs, setFaqs] = useState<EventFAQItem[]>([]);
  const [faqsLoading, setFaqsLoading] = useState(true);
  const [newFAQ, setNewFAQ] = useState({ q: "", a: "", sort_order: 0 });
  const [faqBusyId, setFaqBusyId] = useState<string | null>(null);

  useEffect(() => {
    setIdentity({
      name: eventCfg.name || "",
      tagline: eventCfg.tagline || "",
      description: eventCfg.description || "",
      event_start_date: eventCfg.event_start_date || "",
      registration_deadline: eventCfg.registration_deadline || "",
      finale_date: eventCfg.finale_date || "",
      finale_venue: eventCfg.finale_venue || "",
    });
    setControls({
      is_registration_open: eventCfg.is_registration_open,
      payment_approval_required: eventCfg.payment_approval_required ?? true,
      max_challenges_per_participant: String(eventCfg.max_challenges_per_participant ?? 2),
      registration_capacity: eventCfg.registration_capacity != null ? String(eventCfg.registration_capacity) : "",
      announcement_banner: eventCfg.announcement_banner || "",
      refund_policy: eventCfg.refund_policy || "",
      terms_version: eventCfg.terms_version || "v1.0",
      privacy_version: eventCfg.privacy_version || "v1.0",
    });
    setContact({
      contact_email: eventCfg.contact_email || "",
      contact_phone: eventCfg.contact_phone || "",
      website: eventCfg.social_links?.website || "",
      github: eventCfg.social_links?.github || "",
      linkedin: eventCfg.social_links?.linkedin || "",
      discord: eventCfg.social_links?.discord || "",
      x: eventCfg.social_links?.x || "",
    });
  }, [eventCfg]);

  const loadCollections = useCallback(async () => {
    setStagesLoading(true);
    setFaqsLoading(true);
    try {
      const [tlRes, faqRes] = await Promise.all([
        apiFetch<{ timeline: EventTimelineItem[] }>("/admin/event-timeline", { isAdmin: true }),
        apiFetch<{ faqs: EventFAQItem[] }>("/admin/event-faqs", { isAdmin: true }),
      ]);
      setStages(tlRes.timeline || []);
      setFaqs(faqRes.faqs || []);
    } catch (err) {
      toast.error((err as Error).message || "Failed to load timeline and FAQ records.");
    } finally {
      setStagesLoading(false);
      setFaqsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (identity.name.trim().length < 3 || identity.name.trim().length > 150) {
      toast.error("Event Name must be 3–150 characters.");
      return;
    }
    if (identity.tagline.trim().length < 3 || identity.tagline.trim().length > 200) {
      toast.error("Tagline must be 3–200 characters.");
      return;
    }
    for (const [val, label] of [
      [identity.event_start_date, "Event Start Date"],
      [identity.registration_deadline, "Registration Deadline"],
      [identity.finale_date, "Finale Date"],
    ]) {
      if (val.trim() && Number.isNaN(Date.parse(val.trim()))) {
        toast.error(`${label} must be a valid ISO-8601 date (e.g. 2026-12-15T10:00:00Z).`);
        return;
      }
    }
    setIdentityBusy(true);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-config", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          name: identity.name.trim(),
          tagline: identity.tagline.trim(),
          description: identity.description.trim(),
          event_start_date: identity.event_start_date.trim(),
          registration_deadline: identity.registration_deadline.trim(),
          finale_date: identity.finale_date.trim(),
          finale_venue: identity.finale_venue.trim(),
        }),
      });
      onEventUpdated(res.event);
      toast.success("Identity & schedule saved.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to save identity & schedule.");
    } finally {
      setIdentityBusy(false);
    }
  };

  const handleSaveControls = async (e: React.FormEvent) => {
    e.preventDefault();
    const capNum = controls.registration_capacity.trim() ? Number(controls.registration_capacity.trim()) : null;
    if (capNum !== null && (!Number.isInteger(capNum) || capNum <= 0)) {
      toast.error("Registration Capacity must be a positive whole number (or blank for unlimited).");
      return;
    }
    const maxChNum = Number(controls.max_challenges_per_participant.trim() || "1");
    if (!Number.isInteger(maxChNum) || maxChNum < 1 || maxChNum > 20) {
      toast.error("Max Challenges Per Participant must be a whole number between 1 and 20.");
      return;
    }
    setControlsBusy(true);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-config", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          is_registration_open: controls.is_registration_open,
          payment_approval_required: controls.payment_approval_required,
          max_challenges_per_participant: maxChNum,
          registration_capacity: capNum,
          announcement_banner: controls.announcement_banner.trim(),
          refund_policy: controls.refund_policy.trim(),
          terms_version: controls.terms_version.trim() || "v1.0",
          privacy_version: controls.privacy_version.trim() || "v1.0",
        }),
      });
      onEventUpdated(res.event);
      toast.success("Registration controls & policies saved.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to save controls & policies.");
    } finally {
      setControlsBusy(false);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contact.contact_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.contact_email.trim())) {
      toast.error("Enter a valid contact email address.");
      return;
    }
    if (contact.contact_phone.trim() && (contact.contact_phone.trim().length < 7 || contact.contact_phone.trim().length > 30)) {
      toast.error("Contact phone must be 7–30 characters.");
      return;
    }
    setContactBusy(true);
    try {
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-config", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          contact_email: contact.contact_email.trim(),
          contact_phone: contact.contact_phone.trim(),
          social_links: {
            website: contact.website.trim(),
            github: contact.github.trim(),
            linkedin: contact.linkedin.trim(),
            discord: contact.discord.trim(),
            x: contact.x.trim(),
          },
        }),
      });
      onEventUpdated(res.event);
      toast.success("Contact details & social links saved.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to save contact & social links.");
    } finally {
      setContactBusy(false);
    }
  };

  // --- Timeline Stage CRUD ---
  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStage.stage.trim() || !newStage.title.trim()) {
      toast.error("Timeline stage label and title are required.");
      return;
    }
    setStageBusyId("new");
    try {
      const res = await apiFetch<{ stage: EventTimelineItem; event: EventConfig }>("/admin/event-timeline", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({
          stage: newStage.stage.trim(),
          title: newStage.title.trim(),
          window: newStage.window.trim(),
          description: newStage.description.trim(),
          deadline_at: newStage.deadline_at.trim(),
          sort_order: Number(newStage.sort_order) || 0,
        }),
      });
      setStages((prev) => [...prev, res.stage].sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      setNewStage({ stage: "", title: "", window: "", description: "", deadline_at: "", sort_order: 0 });
      toast.success("Timeline stage added.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to add timeline stage.");
    } finally {
      setStageBusyId(null);
    }
  };

  const handleUpdateStage = async (item: EventTimelineItem) => {
    if (!item.stage.trim() || !item.title.trim()) {
      toast.error("Timeline stage and title are required.");
      return;
    }
    setStageBusyId(item.id);
    try {
      const res = await apiFetch<{ stage: EventTimelineItem; event: EventConfig }>(`/admin/event-timeline/${item.id}`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          stage: item.stage.trim(),
          title: item.title.trim(),
          window: item.window.trim(),
          description: item.description.trim(),
          deadline_at: (item.deadline_at || "").trim(),
          sort_order: Number(item.sort_order) || 0,
        }),
      });
      setStages((prev) => prev.map((s) => (s.id === item.id ? res.stage : s)).sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      toast.success(`Saved timeline stage "${res.stage.title}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update timeline stage.");
    } finally {
      setStageBusyId(null);
    }
  };

  const handleDeleteStage = async (item: EventTimelineItem) => {
    setStageBusyId(item.id);
    try {
      const res = await apiFetch<{ event: EventConfig }>(`/admin/event-timeline/${item.id}`, {
        method: "DELETE",
        isAdmin: true,
      });
      setStages((prev) => prev.filter((s) => s.id !== item.id));
      onEventUpdated(res.event);
      toast.success(`Deleted stage "${item.title}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete timeline stage.");
    } finally {
      setStageBusyId(null);
    }
  };

  // --- FAQ CRUD ---
  const handleAddFAQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newFAQ.q.trim().length < 3 || newFAQ.a.trim().length < 2) {
      toast.error("FAQ question (3+ chars) and answer (2+ chars) are required.");
      return;
    }
    setFaqBusyId("new");
    try {
      const res = await apiFetch<{ faq: EventFAQItem; event: EventConfig }>("/admin/event-faqs", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({
          q: newFAQ.q.trim(),
          a: newFAQ.a.trim(),
          sort_order: Number(newFAQ.sort_order) || 0,
        }),
      });
      setFaqs((prev) => [...prev, res.faq].sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      setNewFAQ({ q: "", a: "", sort_order: 0 });
      toast.success("FAQ created.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to create FAQ.");
    } finally {
      setFaqBusyId(null);
    }
  };

  const handleUpdateFAQ = async (item: EventFAQItem) => {
    if (item.q.trim().length < 3 || item.a.trim().length < 2) {
      toast.error("FAQ question (3+ chars) and answer (2+ chars) are required.");
      return;
    }
    setFaqBusyId(item.id);
    try {
      const res = await apiFetch<{ faq: EventFAQItem; event: EventConfig }>(`/admin/event-faqs/${item.id}`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          q: item.q.trim(),
          a: item.a.trim(),
          sort_order: Number(item.sort_order) || 0,
        }),
      });
      setFaqs((prev) => prev.map((f) => (f.id === item.id ? res.faq : f)).sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      toast.success("FAQ saved.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update FAQ.");
    } finally {
      setFaqBusyId(null);
    }
  };

  const handleDeleteFAQ = async (item: EventFAQItem) => {
    setFaqBusyId(item.id);
    try {
      const res = await apiFetch<{ event: EventConfig }>(`/admin/event-faqs/${item.id}`, {
        method: "DELETE",
        isAdmin: true,
      });
      setFaqs((prev) => prev.filter((f) => f.id !== item.id));
      onEventUpdated(res.event);
      toast.success("FAQ deleted.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete FAQ.");
    } finally {
      setFaqBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Identity & Schedule */}
      <form onSubmit={handleSaveIdentity} noValidate className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <CalendarClock className="h-5 w-5 text-[#00D4FF]" />
              1. Event Identity & Schedule
            </h2>
            <p className="text-xs text-[#AAB4C8]">
              Scoped save (<code className="text-[#00D4FF]">PUT /admin/event-config</code>) — updates event details & dates without touching pricing, timeline, or FAQs.
            </p>
          </div>
          <button
            type="submit"
            disabled={identityBusy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {identityBusy ? "Saving..." : "Save Identity & Schedule"}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="text-[#AAB4C8]">Event Name * (3–150 chars)</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={150}
              value={identity.name}
              onChange={(e) => setIdentity({ ...identity, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Tagline * (3–200 chars)</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={200}
              value={identity.tagline}
              onChange={(e) => setIdentity({ ...identity, tagline: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[#AAB4C8]">Description</label>
            <textarea
              rows={3}
              value={identity.description}
              onChange={(e) => setIdentity({ ...identity, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Event Start Date (ISO-8601)</label>
            <input
              placeholder="2026-12-01T10:00:00Z"
              value={identity.event_start_date}
              onChange={(e) => setIdentity({ ...identity, event_start_date: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Registration Deadline (ISO-8601)</label>
            <input
              placeholder="2026-12-15T23:59:59Z"
              value={identity.registration_deadline}
              onChange={(e) => setIdentity({ ...identity, registration_deadline: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Finale Date (ISO-8601)</label>
            <input
              placeholder="2026-12-20T09:00:00Z"
              value={identity.finale_date}
              onChange={(e) => setIdentity({ ...identity, finale_date: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Finale Venue</label>
            <input
              value={identity.finale_venue}
              onChange={(e) => setIdentity({ ...identity, finale_venue: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
        </div>
      </form>

      {/* 2. Registration Controls, Capacity & Policy */}
      <form onSubmit={handleSaveControls} noValidate className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              2. Registration Controls, Capacity & Policy
            </h2>
            <p className="text-xs text-[#AAB4C8]">
              Control live intake, admin payment gating, announcement banner, and policy versions independently.
            </p>
          </div>
          <button
            type="submit"
            disabled={controlsBusy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {controlsBusy ? "Saving..." : "Save Controls & Policy"}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-4 text-xs">
          <div>
            <label className="text-[#AAB4C8]">Max Challenges / Participant (1–20)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={controls.max_challenges_per_participant}
              onChange={(e) => setControls({ ...controls, max_challenges_per_participant: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Registration Capacity (blank = unlimited)</label>
            <input
              type="number"
              min={1}
              value={controls.registration_capacity}
              onChange={(e) => setControls({ ...controls, registration_capacity: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Terms Version</label>
            <input
              value={controls.terms_version}
              onChange={(e) => setControls({ ...controls, terms_version: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Privacy Version</label>
            <input
              value={controls.privacy_version}
              onChange={(e) => setControls({ ...controls, privacy_version: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="text-[#AAB4C8]">Announcement Banner (optional)</label>
            <input
              value={controls.announcement_banner}
              onChange={(e) => setControls({ ...controls, announcement_banner: e.target.value })}
              placeholder="Registration open for Phase 1!"
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="text-[#AAB4C8]">Refund & Fee Policy Text</label>
            <textarea
              rows={2}
              value={controls.refund_policy}
              onChange={(e) => setControls({ ...controls, refund_policy: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-white pt-1">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={controls.is_registration_open}
              onChange={(e) => setControls({ ...controls, is_registration_open: e.target.checked })}
            />
            <span>Registrations Open</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={controls.payment_approval_required}
              onChange={(e) => setControls({ ...controls, payment_approval_required: e.target.checked })}
            />
            <span>Require Admin Approval Before Payment (Hold as Under Review until unlocked)</span>
          </label>
        </div>
      </form>

      {/* 3. Contact & Social Links */}
      <form onSubmit={handleSaveContact} noValidate className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Link2 className="h-5 w-5 text-violet-400" />
              3. Contact & Social Links
            </h2>
            <p className="text-xs text-[#AAB4C8]">
              Public organizer support contacts and verified community URLs.
            </p>
          </div>
          <button
            type="submit"
            disabled={contactBusy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {contactBusy ? "Saving..." : "Save Contact & Socials"}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 text-xs">
          <div>
            <label className="text-[#AAB4C8]">Contact Email</label>
            <input
              type="email"
              value={contact.contact_email}
              onChange={(e) => setContact({ ...contact, contact_email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Contact Phone (7–30 chars)</label>
            <input
              value={contact.contact_phone}
              onChange={(e) => setContact({ ...contact, contact_phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Website URL</label>
            <input
              type="url"
              value={contact.website}
              onChange={(e) => setContact({ ...contact, website: e.target.value })}
              placeholder="https://pmrgsolution.com"
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">GitHub URL</label>
            <input
              type="url"
              value={contact.github}
              onChange={(e) => setContact({ ...contact, github: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">LinkedIn URL</label>
            <input
              type="url"
              value={contact.linkedin}
              onChange={(e) => setContact({ ...contact, linkedin: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-[#AAB4C8]">Discord / X URL</label>
            <input
              type="url"
              value={contact.discord}
              onChange={(e) => setContact({ ...contact, discord: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>
        </div>
      </form>

      {/* 4. Event Timeline Stages (Normalized POST / PUT / DELETE) */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="border-b border-white/10 pb-3">
          <h2 className="text-lg font-bold text-white">4. Competition Rounds & Timeline</h2>
          <p className="text-xs text-[#AAB4C8]">
            Normalized table (<code className="text-[#00D4FF]">event_timeline_stages</code>) — create (<code className="text-[#00D4FF]">POST</code>), edit (<code className="text-[#00D4FF]">PUT</code>), or delete (<code className="text-[#00D4FF]">DELETE</code>) each stage independently.
          </p>
        </div>

        {/* Add Stage Form (POST) */}
        <form onSubmit={handleAddStage} className="rounded-xl border border-[#00D4FF]/30 bg-[#080D1B]/80 p-4 space-y-3 text-xs">
          <p className="font-semibold text-[#00D4FF]">Add New Timeline Stage</p>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <input
              placeholder="Stage (e.g. Round 2)"
              value={newStage.stage}
              onChange={(e) => setNewStage({ ...newStage, stage: e.target.value })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
            <input
              placeholder="Title *"
              value={newStage.title}
              onChange={(e) => setNewStage({ ...newStage, title: e.target.value })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white sm:col-span-2 lg:col-span-2"
            />
            <input
              placeholder="Window (e.g. Week 2)"
              value={newStage.window}
              onChange={(e) => setNewStage({ ...newStage, window: e.target.value })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
            <input
              placeholder="Deadline ISO (optional)"
              value={newStage.deadline_at}
              onChange={(e) => setNewStage({ ...newStage, deadline_at: e.target.value })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
            <input
              type="number"
              placeholder="Order"
              value={newStage.sort_order}
              onChange={(e) => setNewStage({ ...newStage, sort_order: Number(e.target.value) })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="Stage description..."
              value={newStage.description}
              onChange={(e) => setNewStage({ ...newStage, description: e.target.value })}
              className="w-full min-w-0 sm:flex-1 sm:min-w-[220px] rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
            <button
              type="submit"
              disabled={stageBusyId === "new"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-4 py-2 font-bold text-[#00D4FF] hover:bg-[#00D4FF]/30 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {stageBusyId === "new" ? "Adding..." : "Add Stage"}
            </button>
          </div>
        </form>

        {/* Existing Stages */}
        {stagesLoading ? (
          <p className="text-xs text-[#AAB4C8]">Loading timeline stages...</p>
        ) : (
          <div className="space-y-3 text-xs">
            {stages.map((st, idx) => (
              <div key={st.id} className="rounded-xl border border-white/10 bg-[#080D1B]/60 p-3.5 space-y-2">
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                  <input
                    value={st.stage}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, stage: e.target.value };
                      setStages(next);
                    }}
                    placeholder="Stage"
                    className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <input
                    value={st.title}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, title: e.target.value };
                      setStages(next);
                    }}
                    placeholder="Title"
                    className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2 lg:col-span-2"
                  />
                  <input
                    value={st.window}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, window: e.target.value };
                      setStages(next);
                    }}
                    placeholder="Window"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <input
                    value={st.deadline_at || ""}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, deadline_at: e.target.value };
                      setStages(next);
                    }}
                    placeholder="Deadline ISO"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <input
                    type="number"
                    value={st.sort_order}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, sort_order: Number(e.target.value) };
                      setStages(next);
                    }}
                    placeholder="Order"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={st.description}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...st, description: e.target.value };
                      setStages(next);
                    }}
                    placeholder="Description"
                    className="w-full min-w-0 sm:flex-1 sm:min-w-[220px] rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <button
                    type="button"
                    disabled={stageBusyId === st.id}
                    onClick={() => void handleUpdateStage(st)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF] px-3 py-1.5 font-semibold text-white hover:bg-[#3451d9] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    type="button"
                    disabled={stageBusyId === st.id}
                    onClick={() => void handleDeleteStage(st)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
            {stages.length === 0 && (
              <p className="text-xs text-[#AAB4C8]">No timeline stages configured yet.</p>
            )}
          </div>
        )}
      </div>

      {/* 5. FAQs (Normalized POST / PUT / DELETE) */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="border-b border-white/10 pb-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <HelpCircle className="h-5 w-5 text-amber-400" />
            5. Frequently Asked Questions (FAQs)
          </h2>
          <p className="text-xs text-[#AAB4C8]">
            Normalized table (<code className="text-[#00D4FF]">event_faqs</code>) — add (<code className="text-[#00D4FF]">POST</code>), edit (<code className="text-[#00D4FF]">PUT</code>), or delete (<code className="text-[#00D4FF]">DELETE</code>) each FAQ individually.
          </p>
        </div>

        {/* Add FAQ Form (POST) */}
        <form onSubmit={handleAddFAQ} className="rounded-xl border border-amber-400/30 bg-[#080D1B]/80 p-4 space-y-3 text-xs">
          <p className="font-semibold text-amber-300">Add New FAQ</p>
          <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-6">
            <input
              placeholder="Question * (3–500 chars)"
              value={newFAQ.q}
              onChange={(e) => setNewFAQ({ ...newFAQ, q: e.target.value })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-3 py-2 text-white sm:col-span-3 lg:col-span-5"
            />
            <input
              type="number"
              placeholder="Order"
              value={newFAQ.sort_order}
              onChange={(e) => setNewFAQ({ ...newFAQ, sort_order: Number(e.target.value) })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-2 text-white"
            />
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <textarea
              rows={2}
              placeholder="Answer * (2–3000 chars)"
              value={newFAQ.a}
              onChange={(e) => setNewFAQ({ ...newFAQ, a: e.target.value })}
              className="w-full min-w-0 sm:flex-1 sm:min-w-[240px] rounded-lg border border-white/15 bg-[#0E162B] px-3 py-2 text-white"
            />
            <button
              type="submit"
              disabled={faqBusyId === "new"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 px-4 py-2 font-bold text-amber-300 hover:bg-amber-500/30 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {faqBusyId === "new" ? "Adding..." : "Add FAQ"}
            </button>
          </div>
        </form>

        {/* Existing FAQs */}
        {faqsLoading ? (
          <p className="text-xs text-[#AAB4C8]">Loading FAQs...</p>
        ) : (
          <div className="space-y-3 text-xs">
            {faqs.map((faq, idx) => (
              <div key={faq.id} className="rounded-xl border border-white/10 bg-[#080D1B]/60 p-3.5 space-y-2">
                <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  <input
                    value={faq.q}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, q: e.target.value };
                      setFaqs(next);
                    }}
                    placeholder="Question"
                    className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 font-medium text-white sm:col-span-3 lg:col-span-5"
                  />
                  <input
                    type="number"
                    value={faq.sort_order}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, sort_order: Number(e.target.value) };
                      setFaqs(next);
                    }}
                    placeholder="Order"
                    className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, a: e.target.value };
                      setFaqs(next);
                    }}
                    placeholder="Answer"
                    className="w-full min-w-0 sm:flex-1 sm:min-w-[240px] rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={faqBusyId === faq.id}
                      onClick={() => void handleUpdateFAQ(faq)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF] px-3 py-1.5 font-semibold text-white hover:bg-[#3451d9] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      disabled={faqBusyId === faq.id}
                      onClick={() => void handleDeleteFAQ(faq)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {faqs.length === 0 && (
              <p className="text-xs text-[#AAB4C8]">No FAQs configured yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
