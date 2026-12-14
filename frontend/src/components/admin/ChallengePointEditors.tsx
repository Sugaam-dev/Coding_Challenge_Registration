"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";

export interface ChallengePointItem {
  id: string;
  challenge_id: string;
  content: string;
  sort_order: number;
}

export interface ChallengeRubricItem {
  id: string;
  challenge_id: string;
  criterion: string;
  weight_percent: number;
  description: string;
  sort_order: number;
}

export interface ChallengeSampleInputItem {
  id: string;
  challenge_id: string;
  label: string;
  example: string;
  sort_order: number;
}

export interface ChallengeChecklistItem {
  id: string;
  challenge_id: string;
  round_number: number;
  content: string;
  sort_order: number;
}

interface CollectionsBundle {
  challenge_id: string;
  slug: string;
  demo_scenario_title: string;
  tech_rules: string;
  build_items: ChallengePointItem[];
  features: ChallengePointItem[];
  deliverables: ChallengePointItem[];
  demo_steps: ChallengePointItem[];
  rubric: ChallengeRubricItem[];
  sample_inputs: ChallengeSampleInputItem[];
  checklists: ChallengeChecklistItem[];
}

function moveItem<T>(list: T[], idx: number, dir: -1 | 1): T[] {
  const target = idx + dir;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[idx], next[target]] = [next[target], next[idx]];
  return next;
}

function RowPositionActions({
  idx,
  total,
  onMove,
  onDelete,
}: {
  idx: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        disabled={idx === 0}
        onClick={() => onMove(-1)}
        title="Move Up"
        aria-label={`Move row ${idx + 1} up`}
        className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#AAB4C8] hover:text-white disabled:opacity-30"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        disabled={idx === total - 1}
        onClick={() => onMove(1)}
        title="Move Down"
        aria-label={`Move row ${idx + 1} down`}
        className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#AAB4C8] hover:text-white disabled:opacity-30"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title="Remove Row"
        aria-label={`Remove row ${idx + 1}`}
        className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function PointRowsEditor({
  items,
  placeholder,
  onChange,
}: {
  items: { key: string; content: string }[];
  placeholder: string;
  onChange: (next: { key: string; content: string }[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addDraft = () => {
    const clean = draft.trim();
    if (!clean) return;
    onChange([...items, { key: `tmp_${Date.now()}_${Math.random()}`, content: clean }]);
    setDraft("");
  };

  return (
    <div className="space-y-2">
      {items.map((row, idx) => (
        <div key={row.key} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080D1B]/60 p-2">
          <span className="w-6 shrink-0 text-center font-mono text-[11px] text-[#00D4FF]">#{idx + 1}</span>
          <input
            type="text"
            value={row.content}
            onChange={(e) => {
              const next = [...items];
              next[idx] = { ...row, content: e.target.value };
              onChange(next);
            }}
            className="w-full min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
          />
          <RowPositionActions
            idx={idx}
            total={items.length}
            onMove={(dir) => onChange(moveItem(items, idx, dir))}
            onDelete={() => onChange(items.filter((_, i) => i !== idx))}
          />
        </div>
      ))}
      {items.length === 0 && <p className="text-[#8B97B2]">No points added yet.</p>}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
          placeholder={placeholder}
          className="w-full min-w-0 sm:flex-1 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-3 py-1.5 text-white placeholder:text-[#6B7694]"
        />
        <button
          type="button"
          disabled={!draft.trim()}
          onClick={addDraft}
          className="inline-flex items-center gap-1 rounded-lg border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-3 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Add Point
        </button>
      </div>
    </div>
  );
}

export function ChallengeCollectionsManager({
  slug,
  onMutated,
}: {
  slug: string;
  onMutated: () => void;
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [busySection, setBusySection] = useState<string | null>(null);

  const [buildItems, setBuildItems] = useState<{ key: string; content: string }[]>([]);
  const [features, setFeatures] = useState<{ key: string; content: string }[]>([]);
  const [deliverables, setDeliverables] = useState<{ key: string; content: string }[]>([]);
  const [demoTitle, setDemoTitle] = useState("");
  const [demoSteps, setDemoSteps] = useState<{ key: string; content: string }[]>([]);
  const [rubric, setRubric] = useState<{ key: string; criterion: string; weight_percent: number; description: string }[]>([]);
  const [samples, setSamples] = useState<{ key: string; label: string; example: string }[]>([]);
  const [techRules, setTechRules] = useState("");
  const [r1Items, setR1Items] = useState<{ key: string; content: string }[]>([]);
  const [r2Items, setR2Items] = useState<{ key: string; content: string }[]>([]);

  const [newRubric, setNewRubric] = useState({ criterion: "", weight_percent: 25, description: "" });
  const [newSample, setNewSample] = useState({ label: "", example: "" });

  const loadBundle = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await apiFetch<CollectionsBundle>(`/admin/challenges/${slug}/items`, { isAdmin: true });
      setBuildItems(data.build_items.map((x) => ({ key: x.id, content: x.content })));
      setFeatures(data.features.map((x) => ({ key: x.id, content: x.content })));
      setDeliverables(data.deliverables.map((x) => ({ key: x.id, content: x.content })));
      setDemoTitle(data.demo_scenario_title || "");
      setDemoSteps(data.demo_steps.map((x) => ({ key: x.id, content: x.content })));
      setRubric(
        data.rubric.map((r) => ({
          key: r.id,
          criterion: r.criterion,
          weight_percent: r.weight_percent,
          description: r.description,
        }))
      );
      setSamples(data.sample_inputs.map((s) => ({ key: s.id, label: s.label, example: s.example })));
      setTechRules(data.tech_rules || "");
      setR1Items(data.checklists.filter((c) => c.round_number === 1).map((x) => ({ key: x.id, content: x.content })));
      setR2Items(data.checklists.filter((c) => c.round_number === 2).map((x) => ({ key: x.id, content: x.content })));
    } catch (err) {
      toast.error((err as Error).message || "Failed to load challenge sections.");
    } finally {
      setLoading(false);
    }
  }, [slug, toast]);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle]);

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-xs text-[#AAB4C8]">
        Loading normalized challenge sections (build items, features, deliverables, demo, rubric, samples, guide)...
      </div>
    );
  }

  const savePointSection = async (
    kind: "build-items" | "features" | "deliverables",
    label: string,
    list: { key: string; content: string }[],
    setter: (next: { key: string; content: string }[]) => void
  ) => {
    setBusySection(kind);
    try {
      const res = await apiFetch<{ items: ChallengePointItem[] }>(`/admin/challenges/${slug}/${kind}`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({ items: list.map((x) => x.content) }),
      });
      setter((res.items || []).map((x) => ({ key: x.id, content: x.content })));
      toast.success(`${label} saved.`);
      onMutated();
    } catch (err) {
      toast.error((err as Error).message || `Failed to save ${label}.`);
    } finally {
      setBusySection(null);
    }
  };

  const saveDemoScenario = async () => {
    setBusySection("demo-scenario");
    try {
      const res = await apiFetch<{ demo_scenario_title: string; demo_steps: ChallengePointItem[] }>(
        `/admin/challenges/${slug}/demo-scenario`,
        {
          method: "PUT",
          isAdmin: true,
          body: JSON.stringify({
            demo_scenario_title: demoTitle,
            steps: demoSteps.map((x) => x.content),
          }),
        }
      );
      setDemoTitle(res.demo_scenario_title || "");
      setDemoSteps((res.demo_steps || []).map((x) => ({ key: x.id, content: x.content })));
      toast.success("Judging Demo Scenario saved.");
      onMutated();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save Demo Scenario.");
    } finally {
      setBusySection(null);
    }
  };

  const saveRubric = async () => {
    setBusySection("rubric");
    try {
      const res = await apiFetch<{ items: ChallengeRubricItem[] }>(`/admin/challenges/${slug}/rubric`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          items: rubric.map((r, idx) => ({
            criterion: r.criterion,
            weight_percent: Number(r.weight_percent) || 0,
            description: r.description,
            sort_order: idx,
          })),
        }),
      });
      setRubric(
        (res.items || []).map((r) => ({
          key: r.id,
          criterion: r.criterion,
          weight_percent: r.weight_percent,
          description: r.description,
        }))
      );
      toast.success("Judging Scoring Rubric saved.");
      onMutated();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save Judging Rubric.");
    } finally {
      setBusySection(null);
    }
  };

  const saveSamples = async () => {
    setBusySection("sample-inputs");
    try {
      const res = await apiFetch<{ items: ChallengeSampleInputItem[] }>(`/admin/challenges/${slug}/sample-inputs`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          items: samples.map((s, idx) => ({
            label: s.label,
            example: s.example,
            sort_order: idx,
          })),
        }),
      });
      setSamples((res.items || []).map((s) => ({ key: s.id, label: s.label, example: s.example })));
      toast.success("Sample Test Inputs saved.");
      onMutated();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save Sample Inputs.");
    } finally {
      setBusySection(null);
    }
  };

  const saveSubmissionGuide = async () => {
    setBusySection("submission-guide");
    try {
      const res = await apiFetch<{ tech_rules: string; checklists: ChallengeChecklistItem[] }>(
        `/admin/challenges/${slug}/submission-guide`,
        {
          method: "PUT",
          isAdmin: true,
          body: JSON.stringify({
            tech_rules: techRules,
            round1_checklist: r1Items.map((x) => x.content),
            round2_checklist: r2Items.map((x) => x.content),
          }),
        }
      );
      setTechRules(res.tech_rules || "");
      setR1Items((res.checklists || []).filter((c) => c.round_number === 1).map((x) => ({ key: x.id, content: x.content })));
      setR2Items((res.checklists || []).filter((c) => c.round_number === 2).map((x) => ({ key: x.id, content: x.content })));
      toast.success("Developer & Submission Guide saved.");
      onMutated();
    } catch (err) {
      toast.error((err as Error).message || "Failed to save Submission Guide.");
    } finally {
      setBusySection(null);
    }
  };

  const addRubricDraft = () => {
    if (!newRubric.criterion.trim()) return;
    setRubric([
      ...rubric,
      {
        key: `tmp_r_${Date.now()}_${Math.random()}`,
        criterion: newRubric.criterion.trim(),
        weight_percent: Math.max(0, Math.min(100, Number(newRubric.weight_percent) || 0)),
        description: newRubric.description.trim(),
      },
    ]);
    setNewRubric({ criterion: "", weight_percent: 20, description: "" });
  };

  const addSampleDraft = () => {
    if (!newSample.label.trim() || !newSample.example.trim()) return;
    setSamples([
      ...samples,
      {
        key: `tmp_s_${Date.now()}_${Math.random()}`,
        label: newSample.label.trim(),
        example: newSample.example.trim(),
      },
    ]);
    setNewSample({ label: "", example: "" });
  };

  const totalWeight = rubric.reduce((acc, r) => acc + (Number(r.weight_percent) || 0), 0);

  return (
    <div className="space-y-5 text-xs">
      {/* SECTION 2: What to Build */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">2. What to Build ({buildItems.length})</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_build_items</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /build-items</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "build-items"}
            onClick={() => void savePointSection("build-items", "What to Build", buildItems, setBuildItems)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "build-items" ? "Saving..." : "Save What to Build"}
          </button>
        </div>
        <PointRowsEditor
          items={buildItems}
          placeholder="Add requirement bullet (e.g. Connect two dispensaries...)"
          onChange={setBuildItems}
        />
      </div>

      {/* SECTION 3: Expected Features */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">3. Expected Features ({features.length})</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_features</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /features</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "features"}
            onClick={() => void savePointSection("features", "Expected Features", features, setFeatures)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "features" ? "Saving..." : "Save Expected Features"}
          </button>
        </div>
        <PointRowsEditor
          items={features}
          placeholder="Add expected technical feature..."
          onChange={setFeatures}
        />
      </div>

      {/* SECTION 4: Expected Deliverables */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">4. Expected Deliverables ({deliverables.length})</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_deliverables</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /deliverables</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "deliverables"}
            onClick={() => void savePointSection("deliverables", "Expected Deliverables", deliverables, setDeliverables)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "deliverables" ? "Saving..." : "Save Deliverables"}
          </button>
        </div>
        <PointRowsEditor
          items={deliverables}
          placeholder="Add deliverable item (e.g. One-page Round 1 proposal)"
          onChange={setDeliverables}
        />
      </div>

      {/* SECTION 5: Judging Demo Scenario */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">5. Judging Demo Scenario ({demoSteps.length} steps)</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_demo_steps</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /demo-scenario</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "demo-scenario"}
            onClick={() => void saveDemoScenario()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "demo-scenario" ? "Saving..." : "Save Demo Scenario"}
          </button>
        </div>
        <div>
          <label className="mb-1 block text-[#AAB4C8]">Scenario Title (optional)</label>
          <input
            type="text"
            placeholder="e.g. Concurrent Reservation & Recovery Demo"
            value={demoTitle}
            onChange={(e) => setDemoTitle(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5 text-white"
          />
        </div>
        <PointRowsEditor
          items={demoSteps}
          placeholder="Add demo verification step..."
          onChange={setDemoSteps}
        />
      </div>

      {/* SECTION 6: Judging Scoring Rubric */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">6. Judging Scoring Rubric ({rubric.length})</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_rubric_criteria</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /rubric</code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 font-mono font-bold ${
                totalWeight === 100 ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
              }`}
            >
              Total Weight: {totalWeight}%
            </span>
            <button
              type="button"
              disabled={busySection === "rubric"}
              onClick={() => void saveRubric()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {busySection === "rubric" ? "Saving..." : "Save Rubric"}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {rubric.map((row, idx) => (
            <div
              key={row.key}
              className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#080D1B]/60 p-2.5 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span className="w-6 shrink-0 text-center font-mono text-[11px] text-[#00D4FF]">#{idx + 1}</span>
                <input
                  type="text"
                  placeholder="Criterion"
                  value={row.criterion}
                  onChange={(e) => {
                    const next = [...rubric];
                    next[idx] = { ...row, criterion: e.target.value };
                    setRubric(next);
                  }}
                  className="w-full min-w-0 sm:w-48 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="%"
                  value={row.weight_percent}
                  onChange={(e) => {
                    const next = [...rubric];
                    next[idx] = { ...row, weight_percent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) };
                    setRubric(next);
                  }}
                  className="w-20 shrink-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
                <input
                  type="text"
                  placeholder="Evaluation description..."
                  value={row.description}
                  onChange={(e) => {
                    const next = [...rubric];
                    next[idx] = { ...row, description: e.target.value };
                    setRubric(next);
                  }}
                  className="w-full min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
              </div>
              <RowPositionActions
                idx={idx}
                total={rubric.length}
                onMove={(dir) => setRubric(moveItem(rubric, idx, dir))}
                onDelete={() => setRubric(rubric.filter((_, i) => i !== idx))}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-12 items-center">
          <input
            type="text"
            placeholder="New criterion *"
            value={newRubric.criterion}
            onChange={(e) => setNewRubric({ ...newRubric, criterion: e.target.value })}
            className="w-full min-w-0 lg:col-span-4 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-2.5 py-1.5 text-white"
          />
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Weight %"
            value={newRubric.weight_percent}
            onChange={(e) => setNewRubric({ ...newRubric, weight_percent: Number(e.target.value) || 0 })}
            className="w-full min-w-0 lg:col-span-2 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-2.5 py-1.5 text-white"
          />
          <input
            type="text"
            placeholder="Description..."
            value={newRubric.description}
            onChange={(e) => setNewRubric({ ...newRubric, description: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addRubricDraft();
              }
            }}
            className="w-full min-w-0 lg:col-span-4 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-2.5 py-1.5 text-white"
          />
          <button
            type="button"
            disabled={!newRubric.criterion.trim()}
            onClick={addRubricDraft}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-3 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25 disabled:opacity-40 lg:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add Criterion
          </button>
        </div>
      </div>

      {/* SECTION 7: Sample Test Inputs */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">7. Sample Test Inputs ({samples.length})</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_sample_inputs</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /sample-inputs</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "sample-inputs"}
            onClick={() => void saveSamples()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "sample-inputs" ? "Saving..." : "Save Sample Inputs"}
          </button>
        </div>

        <div className="space-y-2">
          {samples.map((row, idx) => (
            <div
              key={row.key}
              className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#080D1B]/60 p-2.5 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span className="w-6 shrink-0 text-center font-mono text-[11px] text-[#00D4FF]">#{idx + 1}</span>
                <input
                  type="text"
                  placeholder="Label"
                  value={row.label}
                  onChange={(e) => {
                    const next = [...samples];
                    next[idx] = { ...row, label: e.target.value };
                    setSamples(next);
                  }}
                  className="w-full min-w-0 sm:w-52 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
                <input
                  type="text"
                  placeholder="Sample payload or command"
                  value={row.example}
                  onChange={(e) => {
                    const next = [...samples];
                    next[idx] = { ...row, example: e.target.value };
                    setSamples(next);
                  }}
                  className="w-full min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 font-mono text-[11px] text-[#DCE3F2]"
                />
              </div>
              <RowPositionActions
                idx={idx}
                total={samples.length}
                onMove={(dir) => setSamples(moveItem(samples, idx, dir))}
                onDelete={() => setSamples(samples.filter((_, i) => i !== idx))}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-12 items-center">
          <input
            type="text"
            placeholder="Sample label *"
            value={newSample.label}
            onChange={(e) => setNewSample({ ...newSample, label: e.target.value })}
            className="w-full min-w-0 lg:col-span-4 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-2.5 py-1.5 text-white"
          />
          <input
            type="text"
            placeholder="Sample JSON / verification command *"
            value={newSample.example}
            onChange={(e) => setNewSample({ ...newSample, example: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSampleDraft();
              }
            }}
            className="w-full min-w-0 lg:col-span-6 rounded-lg border border-dashed border-white/20 bg-[#080D1B] px-2.5 py-1.5 font-mono text-[11px] text-white"
          />
          <button
            type="button"
            disabled={!newSample.label.trim() || !newSample.example.trim()}
            onClick={addSampleDraft}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#00D4FF]/40 bg-[#00D4FF]/15 px-3 py-1.5 font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25 disabled:opacity-40 lg:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add Sample
          </button>
        </div>
      </div>

      {/* SECTION 8: Developer & Submission Guide */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h4 className="text-sm font-bold text-white">8. Developer &amp; Submission Guide</h4>
            <p className="text-[11px] text-[#AAB4C8]">
              Table: <code className="text-[#00D4FF]">challenge_checklist_items</code> +{" "}
              <code className="text-[#00D4FF]">tech_rules</code> • Separate API:{" "}
              <code className="text-[#00D4FF]">PUT /submission-guide</code>
            </p>
          </div>
          <button
            type="button"
            disabled={busySection === "submission-guide"}
            onClick={() => void saveSubmissionGuide()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4263FF] px-4 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {busySection === "submission-guide" ? "Saving..." : "Save Submission Guide"}
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[#AAB4C8]">Tech &amp; Reproducibility Rules</label>
          <input
            type="text"
            placeholder="e.g. AI is optional — any stack allowed. Must run locally in under 5 mins with seeded mock data."
            value={techRules}
            onChange={(e) => setTechRules(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5 text-white"
          />
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[#00D4FF]">Round 1 One-Page Pitch Checklist ({r1Items.length})</p>
          <PointRowsEditor
            items={r1Items}
            placeholder="Add Round 1 pitch expectation..."
            onChange={setR1Items}
          />
        </div>

        <div className="space-y-2 pt-1">
          <p className="font-semibold text-emerald-300">Round 2 Prototype &amp; Test Evidence Checklist ({r2Items.length})</p>
          <PointRowsEditor
            items={r2Items}
            placeholder="Add Round 2 prototype/test expectation..."
            onChange={setR2Items}
          />
        </div>
      </div>
    </div>
  );
}
