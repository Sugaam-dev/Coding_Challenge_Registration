"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { triggerPublicRevalidation } from "@/services/eventService";
import { useToast } from "@/components/ui/ToastProvider";
import {
  AuditLogRecord,
  Challenge,
  ChallengeCategory,
  ContactInquiry,
  NotificationRecord,
  Submission,
} from "@/types";
import { ChallengeCollectionsManager } from "./ChallengePointEditors";
import { Award, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Mail, MessageSquare, Plus, Shield, Trash2 } from "lucide-react";

interface ChallengesPanelProps {
  challenges: Challenge[];
  categories: ChallengeCategory[];
  canEdit: boolean;
  onRefresh: () => void;
  onRefreshCategories: () => void;
}

const EMPTY_CHALLENGE = {
  category_id: "",
  slug: "",
  code: "",
  sector: "",
  title: "",
  short_summary: "",
  problem_statement: "",
  expected_social_impact: "",
  important_notes: "",
  accent_color: "#00D4FF",
  sort_order: 5,
  is_active: true,
};

export function AdminChallengesPanel({
  challenges,
  categories,
  canEdit,
  onRefresh,
  onRefreshCategories,
}: ChallengesPanelProps) {
  const toast = useToast();
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_CHALLENGE);
  const [catForm, setCatForm] = useState({ name: "", slug: "", accent_color: "#00D4FF" });
  const setMsg = (m: string | null) => {
    if (!m) return;
    if (/fail|error|invalid/i.test(m)) toast.error(m);
    else toast.success(m);
  };

  const startCreate = () => {
    setEditingSlug(null);
    setCreating(true);
    setForm({ ...EMPTY_CHALLENGE, sort_order: challenges.length + 1, category_id: categories[0]?.id || "" });
    setMsg(null);
  };

  const startEdit = (ch: Challenge) => {
    setCreating(false);
    setEditingSlug(ch.slug);
    setForm({
      category_id: ch.category_id || "",
      slug: ch.slug,
      code: ch.code,
      sector: ch.sector,
      title: ch.title,
      short_summary: ch.short_summary,
      problem_statement: ch.problem_statement,
      expected_social_impact: ch.expected_social_impact,
      important_notes: ch.important_notes || "",
      accent_color: ch.accent_color || "#00D4FF",
      sort_order: ch.sort_order || 1,
      is_active: ch.is_active !== false,
    });
    setMsg(null);
  };

  const [catErrors, setCatErrors] = useState<Record<string, string>>({});
  const [challengeErrors, setChallengeErrors] = useState<Record<string, string>>({});

  const validateCategory = () => {
    const errs: Record<string, string> = {};
    if (catForm.name.trim().length < 2 || catForm.name.trim().length > 100) {
      errs.name = "Category name must be 2–100 characters.";
    }
    if (catForm.slug.trim() && !/^[a-z0-9-]+$/.test(catForm.slug.trim())) {
      errs.slug = "Slug must use lowercase letters, numbers, and hyphens only (e.g. clean-energy).";
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(catForm.accent_color.trim())) {
      errs.accent_color = "Hex color must be 6 hex digits starting with # (e.g. #00D4FF).";
    }
    setCatErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!validateCategory()) return;
    try {
      await apiFetch("/admin/challenge-categories", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify(catForm),
      });
      setCatForm({ name: "", slug: "", accent_color: "#00D4FF" });
      setCatErrors({});
      setMsg("Category created.");
      onRefreshCategories();
      void triggerPublicRevalidation();
    } catch (err) {
      setMsg((err as Error).message || "Failed to create category.");
    }
  };

  const handleDeleteCategory = async (slug: string) => {
    try {
      await apiFetch(`/admin/challenge-categories/${slug}`, { method: "DELETE", isAdmin: true });
      setMsg("Category deleted.");
      onRefreshCategories();
      void triggerPublicRevalidation();
    } catch (err) {
      setMsg((err as Error).message || "Failed to delete category.");
    }
  };

  const validateChallenge = () => {
    const errs: Record<string, string> = {};
    if (!/^[a-z0-9-]{2,80}$/.test(form.slug.trim())) {
      errs.slug = "Slug must be 2–80 chars using lowercase letters, numbers, and hyphens.";
    }
    if (form.sector.trim().length < 2 || form.sector.trim().length > 60) {
      errs.sector = "Sector must be 2–60 characters (e.g. HEALTHCARE).";
    }
    if (form.title.trim().length < 3 || form.title.trim().length > 150) {
      errs.title = "Title must be 3–150 characters.";
    }
    if (form.short_summary.trim().length < 10 || form.short_summary.trim().length > 300) {
      errs.short_summary = "Short summary must be 10–300 characters.";
    }
    if (form.problem_statement.trim().length < 20) {
      errs.problem_statement = "Problem statement must be at least 20 characters.";
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(form.accent_color.trim())) {
      errs.accent_color = "Color must be #RRGGBB (e.g. #00D4FF).";
    }
    if (Number(form.sort_order) < 1) {
      errs.sort_order = "Order must be 1 or greater.";
    }
    setChallengeErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!validateChallenge()) return;
    const payload = {
      category_id: form.category_id || null,
      slug: form.slug,
      code: form.code,
      sector: form.sector,
      title: form.title,
      short_summary: form.short_summary,
      problem_statement: form.problem_statement,
      expected_social_impact: form.expected_social_impact,
      important_notes: form.important_notes.trim(),
      accent_color: form.accent_color,
      sort_order: Number(form.sort_order),
      is_active: form.is_active,
    };

    try {
      if (creating) {
        const res = await apiFetch<{ challenge: Challenge }>("/admin/challenges", {
          method: "POST",
          isAdmin: true,
          body: JSON.stringify(payload),
        });
        setCreating(false);
        setEditingSlug(res.challenge.slug);
        setMsg("Core challenge created. You can now add points, rubric criteria, samples, and checklists below.");
        onRefresh();
        void triggerPublicRevalidation(res.challenge.slug);
        return;
      } else if (editingSlug) {
        await apiFetch(`/admin/challenges/${editingSlug}`, {
          method: "PUT",
          isAdmin: true,
          body: JSON.stringify(payload),
        });
        setMsg("Core challenge info saved.");
        onRefresh();
        void triggerPublicRevalidation(editingSlug);
      }
    } catch (err) {
      setMsg((err as Error).message || "Failed to save challenge.");
    }
  };

  const handleDelete = async (slug: string) => {
    try {
      const res = await apiFetch<{ deleted: boolean; deactivated: boolean }>(`/admin/challenges/${slug}`, {
        method: "DELETE",
        isAdmin: true,
      });
      setMsg(res.deactivated ? "Challenge has existing registrations — marked inactive." : "Challenge deleted.");
      onRefresh();
      void triggerPublicRevalidation(slug);
    } catch (err) {
      setMsg((err as Error).message || "Failed to delete challenge.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Challenge Tracks ({challenges.length})</h2>
          <p className="text-xs text-[#AAB4C8]">Add, edit, reorder, or disable tracks shown to participants.</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" /> Add Challenge
          </button>
        )}
      </div>

      {/* Challenge Categories Manager */}
      <div className="glass-panel rounded-2xl p-5 space-y-4 text-xs">
        <h3 className="text-sm font-bold text-white">Challenge Categories ({categories.length})</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080D1B] px-3 py-1"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.accent_color }} />
              <span className="font-semibold text-white">{cat.name}</span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.slug)}
                  className="text-rose-300 hover:text-rose-200"
                  title="Delete category"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
        {canEdit && (
          <form onSubmit={handleCreateCategory} noValidate className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <input
                required
                minLength={2}
                maxLength={100}
                placeholder="Category Name * (2-100 chars, e.g. Clean Energy)"
                value={catForm.name}
                onChange={(e) => {
                  setCatForm({ ...catForm, name: e.target.value });
                  if (catErrors.name) setCatErrors({ ...catErrors, name: "" });
                }}
                className={`w-full min-w-0 sm:w-auto sm:flex-1 rounded-xl border px-3 py-1.5 text-white ${catErrors.name ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <input
                placeholder="Slug (optional, lowercase a-z0-9-)"
                value={catForm.slug}
                onChange={(e) => {
                  setCatForm({ ...catForm, slug: e.target.value });
                  if (catErrors.slug) setCatErrors({ ...catErrors, slug: "" });
                }}
                className={`w-full min-w-0 sm:w-auto sm:flex-1 rounded-xl border px-3 py-1.5 text-white ${catErrors.slug ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <input
                placeholder="#00D4FF"
                maxLength={7}
                value={catForm.accent_color}
                onChange={(e) => {
                  setCatForm({ ...catForm, accent_color: e.target.value });
                  if (catErrors.accent_color) setCatErrors({ ...catErrors, accent_color: "" });
                }}
                className={`w-full sm:w-24 rounded-xl border px-3 py-1.5 text-white ${catErrors.accent_color ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              <button type="submit" className="w-full sm:w-auto rounded-xl bg-white/10 px-4 py-1.5 font-semibold text-[#00D4FF]">
                + Add Category
              </button>
            </div>
            {(catErrors.name || catErrors.slug || catErrors.accent_color) && (
              <p className="text-[11px] text-rose-400">
                {catErrors.name || catErrors.slug || catErrors.accent_color}
              </p>
            )}
          </form>
        )}
      </div>

      {(creating || editingSlug) && canEdit && (
        <form onSubmit={handleSubmit} noValidate className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white">
            {creating ? "Create New Challenge" : `Edit Challenge: ${editingSlug}`}
          </h3>
          {categories.length > 0 && (
            <div>
              <label className="text-[#AAB4C8]">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => {
                  const cat = categories.find((c) => c.id === e.target.value);
                  setForm({
                    ...form,
                    category_id: e.target.value,
                    sector: cat ? cat.name.toUpperCase() : form.sector,
                  });
                }}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              >
                <option value="">-- Select Category --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="text-[#AAB4C8]">Slug * (lowercase & hyphens)</label>
              <input
                required
                disabled={!creating}
                value={form.slug}
                onChange={(e) => {
                  setForm({ ...form, slug: e.target.value });
                  if (challengeErrors.slug) setChallengeErrors({ ...challengeErrors, slug: "" });
                }}
                placeholder="e.g. clean-energy"
                className={`mt-1 w-full rounded-xl border px-3 py-2 text-white disabled:opacity-60 ${challengeErrors.slug ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {challengeErrors.slug && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.slug}</p>}
            </div>
            <div>
              <label className="text-[#AAB4C8]">Code</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="CHALLENGE 05"
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-[#AAB4C8]">Sector * (2-60 chars)</label>
              <input
                required
                value={form.sector}
                onChange={(e) => {
                  setForm({ ...form, sector: e.target.value });
                  if (challengeErrors.sector) setChallengeErrors({ ...challengeErrors, sector: "" });
                }}
                placeholder="ENERGY"
                className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.sector ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {challengeErrors.sector && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.sector}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#AAB4C8]">Order (&ge; 1)</label>
                <input
                  type="number"
                  min={1}
                  value={form.sort_order}
                  onChange={(e) => {
                    setForm({ ...form, sort_order: Number(e.target.value) });
                    if (challengeErrors.sort_order) setChallengeErrors({ ...challengeErrors, sort_order: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.sort_order ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {challengeErrors.sort_order && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.sort_order}</p>}
              </div>
              <div>
                <label className="text-[#AAB4C8]">Color (#RRGGBB)</label>
                <input
                  type="text"
                  maxLength={7}
                  placeholder="#00D4FF"
                  value={form.accent_color}
                  onChange={(e) => {
                    setForm({ ...form, accent_color: e.target.value });
                    if (challengeErrors.accent_color) setChallengeErrors({ ...challengeErrors, accent_color: "" });
                  }}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.accent_color ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                />
                {challengeErrors.accent_color && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.accent_color}</p>}
              </div>
            </div>
          </div>

          <div>
            <label className="text-[#AAB4C8]">Title * (3-150 chars)</label>
            <input
              required
              minLength={3}
              maxLength={150}
              placeholder="e.g. AI-Assisted Ward Water Tanker Dispatch System"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                if (challengeErrors.title) setChallengeErrors({ ...challengeErrors, title: "" });
              }}
              className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
            />
            {challengeErrors.title && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.title}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[#AAB4C8]">Short Summary * (10-300 chars)</label>
              <textarea
                rows={2}
                maxLength={300}
                placeholder="Concise 1-2 sentence overview shown on challenge cards (10-300 chars)"
                value={form.short_summary}
                onChange={(e) => {
                  setForm({ ...form, short_summary: e.target.value });
                  if (challengeErrors.short_summary) setChallengeErrors({ ...challengeErrors, short_summary: "" });
                }}
                className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.short_summary ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {challengeErrors.short_summary && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.short_summary}</p>}
            </div>
            <div>
              <label className="text-[#AAB4C8]">Expected Social Impact</label>
              <textarea
                rows={2}
                placeholder="Who benefits and what measurable social impact is expected?"
                value={form.expected_social_impact}
                onChange={(e) => setForm({ ...form, expected_social_impact: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[#AAB4C8]">Problem Statement * (min 20 chars)</label>
            <textarea
              rows={3}
              placeholder="Detailed problem background, constraints, and real-world context (min 20 chars)..."
              value={form.problem_statement}
              onChange={(e) => {
                setForm({ ...form, problem_statement: e.target.value });
                if (challengeErrors.problem_statement) setChallengeErrors({ ...challengeErrors, problem_statement: "" });
              }}
              className={`mt-1 w-full rounded-xl border px-3 py-2 text-white ${challengeErrors.problem_statement ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
            />
            {challengeErrors.problem_statement && <p className="mt-1 text-[11px] text-rose-400">{challengeErrors.problem_statement}</p>}
          </div>

          <div>
            <label className="text-[#AAB4C8]">Mandatory Scope Guardrail (optional warning box)</label>
            <input
              type="text"
              placeholder="e.g. Important: Do not claim the system can reverse transactions or guarantee financial recovery."
              value={form.important_notes}
              onChange={(e) => setForm({ ...form, important_notes: e.target.value })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            <span>Active (visible to participants)</span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B]">
              {creating ? "Create Core Challenge" : "Save Core Info"}
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditingSlug(null);
              }}
              className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8] hover:text-white"
            >
              Close Editor
            </button>
          </div>
        </form>
      )}

      {editingSlug && canEdit && (
        <ChallengeCollectionsManager
          slug={editingSlug}
          onMutated={() => {
            onRefresh();
            void triggerPublicRevalidation(editingSlug);
          }}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {challenges.map((ch) => (
          <div key={ch.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ backgroundColor: `${ch.accent_color}22`, color: ch.accent_color }}
                >
                  {ch.code} • {ch.sector}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    ch.is_active !== false ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {ch.is_active !== false ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-white">{ch.title}</h3>
              <p className="mt-1 text-xs text-[#AAB4C8]">{ch.short_summary}</p>
            </div>
            {canEdit && (
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => startEdit(ch)}
                  className="font-semibold text-[#00D4FF] hover:underline"
                >
                  Edit Challenge
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(ch.slug)}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete / Disable
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface InquiriesPanelProps {
  inquiries: ContactInquiry[];
  canEdit: boolean;
  page: number;
  statusFilter: string;
  onPageChange: (page: number) => void;
  onFilterChange: (status: string) => void;
  onRefresh: () => void;
}

export function AdminInquiriesPanel({
  inquiries,
  canEdit,
  page,
  statusFilter,
  onPageChange,
  onFilterChange,
  onRefresh,
}: InquiriesPanelProps) {
  const toast = useToast();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [inqErr, setInqErr] = useState<string | null>(null);

  const visible = inquiries;

  const updateStatus = async (id: string, status: string) => {
    setInqErr(null);
    try {
      await apiFetch(`/admin/inquiries/${id}`, {
        method: "PATCH",
        isAdmin: true,
        body: JSON.stringify({ status, admin_notes: notes[id] || "" }),
      });
      toast.success(`Inquiry marked ${status}.`);
      onRefresh();
    } catch (err) {
      const msg = (err as Error).message || "Failed to update inquiry status.";
      setInqErr(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#00D4FF]" />
          <h2 className="text-lg font-bold text-white">Contact Inquiries ({visible.length})</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => onFilterChange(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#0E162B] px-3 py-1.5 text-xs text-white"
          >
            <option value="">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#AAB4C8] hover:text-white"
          >
            Refresh
          </button>
        </div>
      </div>
      {inqErr && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">{inqErr}</p>}

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 text-center text-xs text-[#AAB4C8]">
            No contact inquiries found.
          </div>
        ) : (
          visible.map((inq) => (
            <div key={inq.id} className="glass-panel rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-white">{inq.subject}</p>
                  <p className="text-[#AAB4C8]">
                    {inq.name} • <span className="text-[#00D4FF]">{inq.email}</span> •{" "}
                    {new Date(inq.created_at).toLocaleString()}
                  </p>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-[#00D4FF]">
                  {inq.status}
                </span>
              </div>
              <p className="rounded-xl bg-[#080D1B] p-3 text-[#DCE3F2] leading-relaxed">{inq.message}</p>
              {canEdit && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Admin notes (optional)"
                    value={notes[inq.id] ?? inq.admin_notes ?? ""}
                    onChange={(e) => setNotes({ ...notes, [inq.id]: e.target.value })}
                    className="w-full min-w-0 sm:flex-1 sm:min-w-[200px] rounded-xl border border-white/15 bg-[#080D1B] px-3 py-1.5 text-white"
                  />
                  {["NEW", "IN_PROGRESS", "RESOLVED"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateStatus(inq.id, st)}
                      className={`rounded-lg px-3 py-1.5 font-semibold ${
                        inq.status === st
                          ? "bg-[#00D4FF] text-[#080D1B]"
                          : "border border-white/15 text-[#AAB4C8] hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        >
          Previous
        </button>
        <span>Page {page}</span>
        <button
          type="button"
          disabled={inquiries.length < 20}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

interface OperationsPanelProps {
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  canSend: boolean;
  notifPage: number;
  notifStatusFilter: string;
  notifSearch: string;
  notifCounts: { sent: number; queued: number; failed: number; logged_dev: number };
  auditPage: number;
  onNotifPageChange: (page: number) => void;
  onNotifFilterChange: (status: string) => void;
  onNotifSearchChange: (search: string) => void;
  onAuditPageChange: (page: number) => void;
  onRefresh: () => void;
}

export function AdminOperationsPanel({
  notifications,
  auditLogs,
  canSend,
  notifPage,
  notifStatusFilter,
  notifSearch,
  notifCounts,
  auditPage,
  onNotifPageChange,
  onNotifFilterChange,
  onNotifSearchChange,
  onAuditPageChange,
  onRefresh,
}: OperationsPanelProps) {
  const toast = useToast();
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);
  const [form, setForm] = useState({
    recipient_email: "",
    recipient_name: "",
    template_key: "event_announcement",
    title: "",
    message: "",
  });
  const setMsg = (m: string | null) => {
    if (!m) return;
    if (/fail|error|invalid/i.test(m)) toast.error(m);
    else toast.success(m);
  };
  const [notifErrors, setNotifErrors] = useState<Record<string, string>>({});

  const validateSend = () => {
    const errs: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recipient_email.trim())) {
      errs.recipient_email = "Enter a valid recipient email address.";
    }
    if (form.title.trim().length > 150) {
      errs.title = "Title cannot exceed 150 characters.";
    }
    if (form.message.trim().length < 5 || form.message.trim().length > 2000) {
      errs.message = "Message body must be 5–2000 characters.";
    }
    setNotifErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!validateSend()) return;
    try {
      await apiFetch("/admin/notifications/send", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify(form),
      });
      setMsg("Notification queued for delivery.");
      setForm({ ...form, recipient_email: "", recipient_name: "", title: "", message: "" });
      setNotifErrors({});
      onRefresh();
    } catch (err) {
      setMsg((err as Error).message || "Failed to send notification.");
    }
  };

  const handleRetryOne = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await apiFetch<{ message?: string }>(`/admin/notifications/${id}/retry`, {
        method: "POST",
        isAdmin: true,
      });
      toast.success(res.message || "Email queued for resend.");
      onRefresh();
    } catch (err) {
      toast.error((err as Error).message || "Failed to resend email.");
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    setRetryingAll(true);
    try {
      const res = await apiFetch<{ retried: number; message?: string }>("/admin/notifications/retry-failed", {
        method: "POST",
        isAdmin: true,
      });
      toast.success(res.message || `${res.retried} failed email(s) queued for resend.`);
      onRefresh();
    } catch (err) {
      toast.error((err as Error).message || "Failed to resend failed emails.");
    } finally {
      setRetryingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {canSend && (
        <form onSubmit={handleSend} noValidate className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#00D4FF]" />
            <h2 className="text-base font-bold text-white">Send Notification Email</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <input
                required
                type="email"
                placeholder="Recipient email *"
                value={form.recipient_email}
                onChange={(e) => {
                  setForm({ ...form, recipient_email: e.target.value });
                  if (notifErrors.recipient_email) setNotifErrors({ ...notifErrors, recipient_email: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${notifErrors.recipient_email ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {notifErrors.recipient_email && <p className="mt-1 text-[11px] text-rose-400">{notifErrors.recipient_email}</p>}
            </div>
            <input
              type="text"
              maxLength={150}
              placeholder="Recipient name (optional)"
              value={form.recipient_name}
              onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
              className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            />
            <select
              value={form.template_key}
              onChange={(e) => setForm({ ...form, template_key: e.target.value })}
              className="rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
            >
              <option value="event_announcement">Event Announcement</option>
              <option value="registration_reminder">Registration Reminder</option>
              <option value="round1_reminder">Round 1 Reminder</option>
              <option value="shortlisting_announcement">Shortlisting Announcement</option>
              <option value="finale_invitation">Finale Invitation</option>
            </select>
          </div>
          <div>
            <input
              type="text"
              maxLength={150}
              placeholder="Announcement / Email Title (optional, max 150 chars)"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                if (notifErrors.title) setNotifErrors({ ...notifErrors, title: "" });
              }}
              className={`w-full rounded-xl border px-3 py-2 text-white ${notifErrors.title ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
            />
            {notifErrors.title && <p className="mt-1 text-[11px] text-rose-400">{notifErrors.title}</p>}
          </div>
          <div>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={2000}
              placeholder="Message body * (5-2000 chars)"
              value={form.message}
              onChange={(e) => {
                setForm({ ...form, message: e.target.value });
                if (notifErrors.message) setNotifErrors({ ...notifErrors, message: "" });
              }}
              className={`w-full rounded-xl border px-3 py-2 text-white ${notifErrors.message ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
            />
            <div className="mt-1 flex justify-between text-[11px]">
              <span className="text-rose-400">{notifErrors.message || ""}</span>
              <span className="text-[#7D8AA4]">{form.message.length}/2000 chars</span>
            </div>
          </div>
          <button type="submit" className="rounded-xl bg-[#00D4FF] px-5 py-2 font-bold text-[#080D1B]">
            Send Email
          </button>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Email Delivery Logs</h3>
            {canSend && notifCounts.failed > 0 && (
              <button
                type="button"
                disabled={retryingAll}
                onClick={handleRetryAllFailed}
                className="rounded-lg bg-rose-500/20 border border-rose-400/40 px-3 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
              >
                {retryingAll ? "Resending..." : `Resend All Failed (${notifCounts.failed})`}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              { key: "", label: `All (${notifCounts.sent + notifCounts.queued + notifCounts.failed + notifCounts.logged_dev})` },
              { key: "SENT", label: `Sent (${notifCounts.sent})` },
              { key: "QUEUED", label: `Queued (${notifCounts.queued})` },
              { key: "FAILED", label: `Failed (${notifCounts.failed})` },
            ].map((pill) => (
              <button
                key={pill.key || "all"}
                type="button"
                onClick={() => onNotifFilterChange(pill.key)}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  notifStatusFilter === pill.key
                    ? "border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]"
                    : "border-white/10 bg-[#080D1B]/70 text-[#AAB4C8] hover:text-white"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Filter by recipient email, subject, or error..."
            value={notifSearch}
            onChange={(e) => onNotifSearchChange(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-1.5 text-xs text-white placeholder-[#6B7691]"
          />

          <div className="max-h-96 overflow-y-auto space-y-2 text-xs">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-[#AAB4C8]">No email logs matching this filter.</p>
            ) : (
              notifications.map((n) => {
                const statusBadge =
                  n.delivery_status === "SENT"
                    ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                    : n.delivery_status === "FAILED"
                      ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                      : n.delivery_status === "QUEUED"
                        ? "border-amber-400/35 bg-amber-500/15 text-amber-200"
                        : "border-white/15 bg-white/5 text-[#AAB4C8]";
                return (
                  <div key={n.id} className="rounded-xl border border-white/10 bg-[#080D1B]/80 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">{n.recipient_email}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${statusBadge}`}>
                          {n.delivery_status}
                          {n.delivery_status === "QUEUED" && (n.max_attempts ?? 0) > 0
                            ? ` (${n.attempts ?? 0}/${n.max_attempts})`
                            : ""}
                        </span>
                        {canSend && n.delivery_status !== "QUEUED" && (
                          <button
                            type="button"
                            disabled={retryingId === n.id}
                            onClick={() => handleRetryOne(n.id)}
                            className="rounded-md border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF] hover:bg-[#00D4FF]/20 disabled:opacity-50"
                          >
                            {retryingId === n.id ? "Sending..." : "Resend"}
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[#DCE3F2] truncate">{n.subject}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#7D8AA4]">
                      <span>
                        {n.template_key} • {n.provider}
                      </span>
                      <span>
                        {n.sent_at
                          ? `Sent: ${new Date(n.sent_at).toLocaleString("en-IN")}`
                          : `Queued: ${new Date(n.created_at).toLocaleString("en-IN")}`}
                      </span>
                    </div>
                    {n.error_message && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 font-mono text-[11px] text-rose-200 break-words">
                        Reason: {n.error_message}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between text-xs text-[#AAB4C8] pt-1">
            <button
              type="button"
              disabled={notifPage <= 1}
              onClick={() => onNotifPageChange(notifPage - 1)}
              className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <span>Page {notifPage}</span>
            <button
              type="button"
              disabled={notifications.length < 25}
              onClick={() => onNotifPageChange(notifPage + 1)}
              className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#00D4FF]" />
            <h3 className="text-sm font-bold text-white">Recent Audit Logs ({auditLogs.length})</h3>
          </div>
          <div className="max-h-80 overflow-y-auto space-y-2 text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="rounded-xl border border-white/10 bg-[#080D1B]/80 p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-white">{a.action}</span>
                  <span className="text-[#AAB4C8]">{a.resource_type}</span>
                </div>
                <p className="text-[#AAB4C8] truncate">
                  {a.actor_email || a.actor_type} • {a.ip_address}
                </p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-[#AAB4C8] pt-1">
            <button
              type="button"
              disabled={auditPage <= 1}
              onClick={() => onAuditPageChange(auditPage - 1)}
              className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <span>Page {auditPage}</span>
            <button
              type="button"
              disabled={auditLogs.length < 25}
              onClick={() => onAuditPageChange(auditPage + 1)}
              className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SubmissionsPanelProps {
  submissions: Submission[];
  canReview: boolean;
  page: number;
  roundFilter: string;
  onPageChange: (page: number) => void;
  onFilterChange: (round: string) => void;
  onRefresh: () => void;
}

export function AdminSubmissionsPanel({
  submissions,
  canReview,
  page,
  roundFilter,
  onPageChange,
  onFilterChange,
  onRefresh,
}: SubmissionsPanelProps) {
  const toast = useToast();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reviewErrs, setReviewErrs] = useState<Record<string, string>>({});

  const visible = submissions;

  const review = async (id: string, status: string) => {
    const rawScore = scores[id];
    if (rawScore !== undefined && rawScore.trim() !== "") {
      const n = Number(rawScore);
      if (!Number.isInteger(n) || n < 0 || n > 100) {
        const msg = "Score must be a whole number between 0 and 100.";
        setReviewErrs({ ...reviewErrs, [id]: msg });
        toast.error(msg);
        return;
      }
    }
    setReviewErrs({ ...reviewErrs, [id]: "" });
    const score = rawScore !== undefined && rawScore !== "" ? Number(rawScore) : null;
    try {
      await apiFetch(`/admin/submissions/${id}/review`, {
        method: "PATCH",
        isAdmin: true,
        body: JSON.stringify({
          review_status: status,
          score,
          reviewer_notes: notes[id] || "",
        }),
      });
      toast.success(`Submission marked ${status}. Squad notification email queued.`);
      onRefresh();
    } catch (err) {
      const msg = (err as Error).message || "Failed to submit review.";
      setReviewErrs({ ...reviewErrs, [id]: msg });
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[#00D4FF]" />
          <h2 className="text-lg font-bold text-white">Submissions & Shortlisting ({visible.length})</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={roundFilter}
            onChange={(e) => onFilterChange(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#0E162B] px-3 py-1.5 text-xs text-white"
          >
            <option value="">All Rounds</option>
            <option value="1">Round 1 (Pitch)</option>
            <option value="2">Round 2 (Prototype)</option>
          </select>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#AAB4C8] hover:text-white"
          >
            Refresh
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-center text-xs text-[#AAB4C8]">
          No submissions yet.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((sub) => {
            const isExpanded = expandedId === sub.id;
            return (
              <div key={sub.id} className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/admin/registrations/${sub.registration_id}`}
                    className="group min-w-0 flex-1 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#00D4FF]">
                        ROUND {sub.round_number} • {sub.challenge_sector}
                      </span>
                      <span className="font-mono text-[11px] text-[#8B97B2]">{sub.registration_code}</span>
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-[#DCE3F2]">
                        {sub.team_name ? `Team: ${sub.team_name}` : "Individual"}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-[#00D4FF] transition-colors">
                      {sub.team_name || sub.team_leader_email} — <span className="font-semibold text-[#DCE3F2]">{sub.title}</span>
                    </h3>
                    <p className="text-[#AAB4C8]">
                      Leader: {sub.team_leader_email}
                      {sub.submitted_at ? ` • Submitted ${new Date(sub.submitted_at).toLocaleString("en-IN")}` : ""}
                    </p>
                  </Link>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="rounded-full bg-white/10 px-3 py-1 font-semibold text-[#00D4FF]">
                      {sub.review_status}{sub.score != null ? ` • ${sub.score}/100` : ""}
                    </span>
                    <Link
                      href={`/admin/registrations/${sub.registration_id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20"
                    >
                      Full Details <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-[#AAB4C8] hover:text-white"
                    >
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      {isExpanded ? "Hide" : "Quick Review"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div className="rounded-xl bg-[#080D1B] p-3 space-y-2 text-[#DCE3F2]">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#AAB4C8]">Solution Summary</p>
                      <p className="whitespace-pre-line leading-relaxed">{sub.summary}</p>
                    </div>

                    {(sub.setup_notes || sub.test_results) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {sub.setup_notes && (
                          <div className="rounded-xl border border-white/10 bg-[#080D1B] p-3 space-y-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00D4FF]">Setup &amp; Run Notes</p>
                            <p className="whitespace-pre-line text-[#DCE3F2] leading-relaxed">{sub.setup_notes}</p>
                          </div>
                        )}
                        {sub.test_results && (
                          <div className="rounded-xl border border-white/10 bg-[#080D1B] p-3 space-y-1">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Test Results &amp; Evidence</p>
                            <p className="whitespace-pre-line text-[#DCE3F2] leading-relaxed">{sub.test_results}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      {sub.pitch_url && (
                        <a href={sub.pitch_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] underline">
                          Pitch Document
                        </a>
                      )}
                      {sub.repo_url && (
                        <a href={sub.repo_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] underline">
                          GitHub Repo
                        </a>
                      )}
                      {sub.demo_video_url && (
                        <a href={sub.demo_video_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] underline">
                          Demo Video
                        </a>
                      )}
                      {sub.live_url && (
                        <a href={sub.live_url} target="_blank" rel="noopener noreferrer" className="text-[#00D4FF] underline">
                          Live URL
                        </a>
                      )}
                    </div>

                    {canReview && (
                      <div className="space-y-2 border-t border-white/10 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            placeholder="Score (0-100)"
                            value={scores[sub.id] ?? (sub.score ?? "")}
                            onChange={(e) => {
                              setScores({ ...scores, [sub.id]: e.target.value });
                              if (reviewErrs[sub.id]) setReviewErrs({ ...reviewErrs, [sub.id]: "" });
                            }}
                            className={`w-28 rounded-lg border px-2.5 py-1.5 text-white ${reviewErrs[sub.id] ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
                          />
                          <input
                            type="text"
                            maxLength={2000}
                            placeholder="Reviewer feedback notes (optional, max 2000 chars)"
                            value={notes[sub.id] ?? sub.reviewer_notes ?? ""}
                            onChange={(e) => setNotes({ ...notes, [sub.id]: e.target.value })}
                            className="w-full min-w-0 sm:flex-1 sm:min-w-[180px] rounded-lg border border-white/15 bg-[#080D1B] px-2.5 py-1.5 text-white"
                          />
                          {["UNDER_REVIEW", "SHORTLISTED", "WAITLISTED", "NOT_SELECTED", "FINALIST", "WINNER"].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => review(sub.id, st)}
                              className={`rounded-lg px-2.5 py-1.5 font-semibold ${
                                sub.review_status === st
                                  ? "bg-[#00D4FF] text-[#080D1B]"
                                  : "border border-white/15 text-[#AAB4C8] hover:text-white"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                        {reviewErrs[sub.id] && <p className="text-[11px] text-rose-400">{reviewErrs[sub.id]}</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-[#AAB4C8]">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        >
          Previous
        </button>
        <span>Page {page}</span>
        <button
          type="button"
          disabled={submissions.length < 20}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
