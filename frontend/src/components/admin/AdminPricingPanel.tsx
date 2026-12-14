"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import type { EventConfig, EventPrizeItem, EventTierItem } from "@/types";
import { Plus, Save, Trash2 } from "lucide-react";

interface Props {
  eventCfg: EventConfig;
  onEventUpdated: (updated: EventConfig) => void;
}

const calcGSTPreview = (base: number, rate: number) => {
  const b = Math.max(0, Math.round(Number(base) || 0));
  const r = Math.max(0, Math.min(28, Number(rate) || 0));
  const gst = Math.round((b * r) / 100);
  return { base: b, gst, total: b + gst };
};

const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN");

export function AdminPricingPanel({ eventCfg, onEventUpdated }: Props) {
  const toast = useToast();

  // Normalized Tiers State
  const [tiers, setTiers] = useState<EventTierItem[]>([]);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [gstRate, setGstRate] = useState<number>(eventCfg.gst_rate_percent ?? 18);
  const [tierBusyId, setTierBusyId] = useState<string | null>(null);
  const [newTier, setNewTier] = useState({
    code: "",
    label: "",
    team_size: 2,
    initial_base_fee_inr: 0,
    selection_base_fee_inr: 1500,
    description: "",
    is_active: true,
    sort_order: 0,
  });

  // Normalized Prizes State
  const [prizes, setPrizes] = useState<EventPrizeItem[]>([]);
  const [prizesLoading, setPrizesLoading] = useState(true);
  const [prizePoolTotal, setPrizePoolTotal] = useState<number>(eventCfg.prize_pool_total_inr || 0);
  const [prizePoolConfirmed, setPrizePoolConfirmed] = useState<boolean>(Boolean(eventCfg.prize_pool_confirmed));
  const [prizeBusyId, setPrizeBusyId] = useState<string | null>(null);
  const [newPrize, setNewPrize] = useState({
    rank: 1,
    title: "",
    amount_inr: 10000,
    status: "proposed",
    sort_order: 0,
  });

  useEffect(() => {
    setGstRate(eventCfg.gst_rate_percent ?? 18);
    setPrizePoolTotal(eventCfg.prize_pool_total_inr || 0);
    setPrizePoolConfirmed(Boolean(eventCfg.prize_pool_confirmed));
  }, [eventCfg]);

  const loadNormalized = useCallback(async () => {
    setTiersLoading(true);
    setPrizesLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([
        apiFetch<{ tiers: EventTierItem[] }>("/admin/event-tiers", { isAdmin: true }),
        apiFetch<{ prizes: EventPrizeItem[] }>("/admin/event-prizes", { isAdmin: true }),
      ]);
      setTiers(tRes.tiers || []);
      setPrizes(pRes.prizes || []);
    } catch (err) {
      toast.error((err as Error).message || "Failed to load normalized pricing tiers & prizes.");
    } finally {
      setTiersLoading(false);
      setPrizesLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadNormalized();
  }, [loadNormalized]);

  // Save GST rate via bulk tiers endpoint (recomputes GST across all tiers)
  const handleSaveGSTRate = async () => {
    setTierBusyId("gst");
    try {
      const payloadTiers = tiers.map((t) => ({
        code: t.code,
        label: t.label,
        team_size: Number(t.team_size),
        initial_base_fee_inr: Number(t.initial_base_fee_inr),
        selection_base_fee_inr: Number(t.selection_base_fee_inr),
        description: t.description,
        is_active: t.is_active,
        sort_order: Number(t.sort_order),
      }));
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-tiers", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          gst_rate_percent: Number(gstRate),
          registration_tiers: payloadTiers,
        }),
      });
      onEventUpdated(res.event);
      await loadNormalized();
      toast.success(`GST rate updated to ${gstRate}% and tiers recalculated.`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update GST rate.");
    } finally {
      setTierBusyId(null);
    }
  };

  const handleAddTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTier.code.trim() || !newTier.label.trim()) {
      toast.error("Tier code and label are required.");
      return;
    }
    setTierBusyId("new");
    try {
      const res = await apiFetch<{ tier: EventTierItem; event: EventConfig }>("/admin/event-tiers", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({
          code: newTier.code.trim().toLowerCase(),
          label: newTier.label.trim(),
          team_size: Number(newTier.team_size),
          initial_base_fee_inr: Number(newTier.initial_base_fee_inr) || 0,
          selection_base_fee_inr: Number(newTier.selection_base_fee_inr) || 0,
          description: newTier.description.trim(),
          is_active: newTier.is_active,
          sort_order: Number(newTier.sort_order) || 0,
        }),
      });
      setTiers((prev) => [...prev, res.tier].sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      setNewTier({
        code: "",
        label: "",
        team_size: 2,
        initial_base_fee_inr: 0,
        selection_base_fee_inr: 1500,
        description: "",
        is_active: true,
        sort_order: 0,
      });
      toast.success(`Pricing tier "${res.tier.label}" created.`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to create pricing tier.");
    } finally {
      setTierBusyId(null);
    }
  };

  const handleUpdateTier = async (t: EventTierItem) => {
    if (!t.code.trim() || !t.label.trim()) {
      toast.error("Tier code and label are required.");
      return;
    }
    setTierBusyId(t.id);
    try {
      const res = await apiFetch<{ tier: EventTierItem; event: EventConfig }>(`/admin/event-tiers/${t.id}`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          code: t.code.trim().toLowerCase(),
          label: t.label.trim(),
          team_size: Number(t.team_size),
          initial_base_fee_inr: Number(t.initial_base_fee_inr) || 0,
          selection_base_fee_inr: Number(t.selection_base_fee_inr) || 0,
          description: t.description.trim(),
          is_active: t.is_active,
          sort_order: Number(t.sort_order) || 0,
        }),
      });
      setTiers((prev) => prev.map((x) => (x.id === t.id ? res.tier : x)).sort((a, b) => a.sort_order - b.sort_order));
      onEventUpdated(res.event);
      toast.success(`Saved tier "${res.tier.label}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to save pricing tier.");
    } finally {
      setTierBusyId(null);
    }
  };

  const handleDeleteTier = async (t: EventTierItem) => {
    setTierBusyId(t.id);
    try {
      const res = await apiFetch<{ event: EventConfig }>(`/admin/event-tiers/${t.id}`, {
        method: "DELETE",
        isAdmin: true,
      });
      setTiers((prev) => prev.filter((x) => x.id !== t.id));
      onEventUpdated(res.event);
      toast.success(`Deleted tier "${t.label}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete pricing tier.");
    } finally {
      setTierBusyId(null);
    }
  };

  // --- Prizes CRUD ---
  const handleSavePrizePoolMeta = async () => {
    setPrizeBusyId("meta");
    try {
      const payloadPrizes = prizes.map((p) => ({
        rank: Number(p.rank),
        title: p.title,
        amount_inr: Number(p.amount_inr),
        status: p.status || "proposed",
      }));
      const res = await apiFetch<{ event: EventConfig }>("/admin/event-prizes", {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          prizes: payloadPrizes,
          prize_pool_total_inr: Number(prizePoolTotal),
          prize_pool_confirmed: prizePoolConfirmed,
        }),
      });
      onEventUpdated(res.event);
      await loadNormalized();
      toast.success("Prize pool summary saved.");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update prize pool summary.");
    } finally {
      setPrizeBusyId(null);
    }
  };

  const handleAddPrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrize.title.trim()) {
      toast.error("Prize title is required.");
      return;
    }
    setPrizeBusyId("new");
    try {
      const res = await apiFetch<{ prize: EventPrizeItem; event: EventConfig }>("/admin/event-prizes", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify({
          rank: Number(newPrize.rank) || 1,
          title: newPrize.title.trim(),
          amount_inr: Number(newPrize.amount_inr) || 0,
          status: newPrize.status || "proposed",
          sort_order: Number(newPrize.sort_order) || 0,
        }),
      });
      setPrizes((prev) => [...prev, res.prize].sort((a, b) => a.sort_order - b.sort_order || a.rank - b.rank));
      onEventUpdated(res.event);
      setNewPrize({
        rank: (prizes.length || 0) + 2,
        title: "",
        amount_inr: 5000,
        status: "proposed",
        sort_order: prizes.length + 1,
      });
      toast.success(`Prize "${res.prize.title}" created.`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to create prize.");
    } finally {
      setPrizeBusyId(null);
    }
  };

  const handleUpdatePrize = async (p: EventPrizeItem) => {
    if (!p.title.trim()) {
      toast.error("Prize title is required.");
      return;
    }
    setPrizeBusyId(p.id);
    try {
      const res = await apiFetch<{ prize: EventPrizeItem; event: EventConfig }>(`/admin/event-prizes/${p.id}`, {
        method: "PUT",
        isAdmin: true,
        body: JSON.stringify({
          rank: Number(p.rank) || 1,
          title: p.title.trim(),
          amount_inr: Number(p.amount_inr) || 0,
          status: p.status || "proposed",
          sort_order: Number(p.sort_order) || 0,
        }),
      });
      setPrizes((prev) => prev.map((x) => (x.id === p.id ? res.prize : x)).sort((a, b) => a.sort_order - b.sort_order || a.rank - b.rank));
      onEventUpdated(res.event);
      toast.success(`Saved prize "${res.prize.title}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update prize.");
    } finally {
      setPrizeBusyId(null);
    }
  };

  const handleDeletePrize = async (p: EventPrizeItem) => {
    setPrizeBusyId(p.id);
    try {
      const res = await apiFetch<{ event: EventConfig }>(`/admin/event-prizes/${p.id}`, {
        method: "DELETE",
        isAdmin: true,
      });
      setPrizes((prev) => prev.filter((x) => x.id !== p.id));
      onEventUpdated(res.event);
      toast.success(`Deleted prize "${p.title}".`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete prize.");
    } finally {
      setPrizeBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pricing Tiers Card */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">Registration Tiers, Split Pricing & Automatic GST</h2>
            <p className="text-xs text-[#AAB4C8]">
              Normalized table (<code className="text-[#00D4FF]">event_registration_tiers</code>): Add (<code className="text-[#00D4FF]">POST</code>), Save (<code className="text-[#00D4FF]">PUT</code>), or Delete (<code className="text-[#00D4FF]">DELETE</code>) each tier individually.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5 text-xs">
              <span className="text-[#AAB4C8]">GST Rate:</span>
              <input
                type="number"
                min={0}
                max={28}
                value={gstRate}
                onChange={(e) => setGstRate(Math.max(0, Math.min(28, Number(e.target.value) || 0)))}
                className="w-12 bg-transparent font-bold text-[#00D4FF] focus:outline-none"
              />
              <span className="text-[#AAB4C8]">%</span>
            </div>
            <button
              type="button"
              disabled={tierBusyId === "gst"}
              onClick={() => void handleSaveGSTRate()}
              className="rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {tierBusyId === "gst" ? "Applying..." : "Apply GST Rate"}
            </button>
          </div>
        </div>

        {/* Add Tier Form (POST) */}
        <form onSubmit={handleAddTier} className="rounded-xl border border-[#00D4FF]/30 bg-[#080D1B]/80 p-4 space-y-3 text-xs">
          <p className="font-semibold text-[#00D4FF]">Add New Registration Tier</p>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className="mb-1 block text-[10px] uppercase text-[#AAB4C8]">Code *</label>
              <input
                placeholder="team_3"
                value={newTier.code}
                onChange={(e) => setNewTier({ ...newTier, code: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase text-[#AAB4C8]">Label *</label>
              <input
                placeholder="3-Member Team"
                value={newTier.label}
                onChange={(e) => setNewTier({ ...newTier, label: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase text-[#AAB4C8]">Team Size</label>
              <input
                type="number"
                min={1}
                max={20}
                value={newTier.team_size}
                onChange={(e) => setNewTier({ ...newTier, team_size: Number(e.target.value) })}
                className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase text-[#00D4FF]">Initial Base (₹)</label>
              <input
                type="number"
                min={0}
                value={newTier.initial_base_fee_inr}
                onChange={(e) => setNewTier({ ...newTier, initial_base_fee_inr: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase text-[#00D4FF]">Selection Base (₹)</label>
              <input
                type="number"
                min={0}
                value={newTier.selection_base_fee_inr}
                onChange={(e) => setNewTier({ ...newTier, selection_base_fee_inr: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={tierBusyId === "new"}
                className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-3 py-1.5 font-bold text-[#00D4FF] hover:bg-[#00D4FF]/30 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> {tierBusyId === "new" ? "Adding..." : "Add Tier"}
              </button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <input
              placeholder="Tier description (e.g. Upto 3 participants)"
              value={newTier.description}
              onChange={(e) => setNewTier({ ...newTier, description: e.target.value })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2 lg:col-span-4"
            />
            <input
              type="number"
              placeholder="Order"
              value={newTier.sort_order}
              onChange={(e) => setNewTier({ ...newTier, sort_order: Number(e.target.value) })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
            />
            <label className="flex items-center gap-2 text-white">
              <input
                type="checkbox"
                checked={newTier.is_active}
                onChange={(e) => setNewTier({ ...newTier, is_active: e.target.checked })}
              />
              <span>Active</span>
            </label>
          </div>
        </form>

        {/* Existing Tiers */}
        {tiersLoading ? (
          <p className="text-xs text-[#AAB4C8]">Loading pricing tiers...</p>
        ) : (
          <div className="space-y-3 text-xs">
            {tiers.map((tier, idx) => {
              const initCalc = calcGSTPreview(tier.initial_base_fee_inr, gstRate);
              const selCalc = calcGSTPreview(tier.selection_base_fee_inr, gstRate);
              return (
                <div key={tier.id} className="rounded-xl border border-white/10 bg-[#080D1B]/70 p-3.5 space-y-2.5">
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Code</label>
                      <input
                        value={tier.code}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, code: e.target.value };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Label</label>
                      <input
                        value={tier.label}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, label: e.target.value };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Team Size</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={tier.team_size}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, team_size: Number(e.target.value) };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Initial Base (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={tier.initial_base_fee_inr}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, initial_base_fee_inr: Math.max(0, Number(e.target.value) || 0) };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                      <p className="mt-1 text-[10px] text-[#00D4FF]">
                        +{gstRate}% GST ₹{fmt(initCalc.gst)} = <strong>₹{fmt(initCalc.total)}</strong>
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#00D4FF]">Selection Base (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={tier.selection_base_fee_inr}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, selection_base_fee_inr: Math.max(0, Number(e.target.value) || 0) };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-[#00D4FF]/40 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                      <p className="mt-1 text-[10px] text-[#AAB4C8]">
                        +{gstRate}% GST ₹{fmt(selCalc.gst)} = <strong>₹{fmt(selCalc.total)}</strong>
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-[#AAB4C8]">Order</label>
                      <input
                        type="number"
                        value={tier.sort_order}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, sort_order: Number(e.target.value) };
                          setTiers(next);
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                      />
                      <p className="mt-1 text-[10px] text-emerald-300 font-semibold">
                        Total: ₹{fmt(initCalc.total + selCalc.total)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      value={tier.description}
                      onChange={(e) => {
                        const next = [...tiers];
                        next[idx] = { ...tier, description: e.target.value };
                        setTiers(next);
                      }}
                      placeholder="Description"
                      className="w-full min-w-0 sm:flex-1 sm:min-w-[200px] rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                    />
                    <label className="flex items-center gap-1.5 text-white">
                      <input
                        type="checkbox"
                        checked={tier.is_active}
                        onChange={(e) => {
                          const next = [...tiers];
                          next[idx] = { ...tier, is_active: e.target.checked };
                          setTiers(next);
                        }}
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      disabled={tierBusyId === tier.id}
                      onClick={() => void handleUpdateTier(tier)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF] px-3 py-1.5 font-semibold text-white hover:bg-[#3451d9] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      disabled={tierBusyId === tier.id}
                      onClick={() => void handleDeleteTier(tier)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Winner Prize Pool Card */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">Winner Prize Pool & Awards</h2>
            <p className="text-xs text-[#AAB4C8]">
              Normalized table (<code className="text-[#00D4FF]">event_prizes</code>): Add (<code className="text-[#00D4FF]">POST</code>), Save (<code className="text-[#00D4FF]">PUT</code>), or Delete (<code className="text-[#00D4FF]">DELETE</code>) each award independently.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#080D1B] px-3 py-1.5">
              <span className="text-[#AAB4C8]">Pool Total (₹):</span>
              <input
                type="number"
                min={0}
                value={prizePoolTotal}
                onChange={(e) => setPrizePoolTotal(Number(e.target.value))}
                className="w-24 bg-transparent font-bold text-white focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-1.5 text-white">
              <input
                type="checkbox"
                checked={prizePoolConfirmed}
                onChange={(e) => setPrizePoolConfirmed(e.target.checked)}
              />
              <span>Confirmed</span>
            </label>
            <button
              type="button"
              disabled={prizeBusyId === "meta"}
              onClick={() => void handleSavePrizePoolMeta()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF] px-3.5 py-2 font-bold text-white hover:bg-[#3451d9] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {prizeBusyId === "meta" ? "Saving..." : "Save Pool Summary"}
            </button>
          </div>
        </div>

        {/* Add Prize Form (POST) */}
        <form onSubmit={handleAddPrize} className="rounded-xl border border-amber-400/30 bg-[#080D1B]/80 p-4 space-y-2 text-xs">
          <p className="font-semibold text-amber-300">Add New Award / Prize Tier</p>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            <input
              type="number"
              min={1}
              placeholder="Rank"
              value={newPrize.rank}
              onChange={(e) => setNewPrize({ ...newPrize, rank: Number(e.target.value) })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
            />
            <input
              placeholder="Prize Title *"
              value={newPrize.title}
              onChange={(e) => setNewPrize({ ...newPrize, title: e.target.value })}
              className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2 lg:col-span-2"
            />
            <input
              type="number"
              min={0}
              placeholder="Amount (INR)"
              value={newPrize.amount_inr}
              onChange={(e) => setNewPrize({ ...newPrize, amount_inr: Number(e.target.value) })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
            />
            <select
              value={newPrize.status}
              onChange={(e) => setNewPrize({ ...newPrize, status: e.target.value })}
              className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
            >
              <option value="proposed">proposed</option>
              <option value="confirmed">confirmed</option>
            </select>
            <button
              type="submit"
              disabled={prizeBusyId === "new"}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 font-bold text-amber-300 hover:bg-amber-500/30 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> {prizeBusyId === "new" ? "Adding..." : "Add Prize"}
            </button>
          </div>
        </form>

        {/* Existing Prizes */}
        {prizesLoading ? (
          <p className="text-xs text-[#AAB4C8]">Loading prizes...</p>
        ) : (
          <div className="space-y-2 text-xs">
            {prizes.map((pr, idx) => (
              <div key={pr.id} className="grid gap-2 rounded-xl border border-white/10 bg-[#080D1B]/70 p-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 items-center">
                <input
                  type="number"
                  min={1}
                  value={pr.rank}
                  onChange={(e) => {
                    const next = [...prizes];
                    next[idx] = { ...pr, rank: Number(e.target.value) };
                    setPrizes(next);
                  }}
                  placeholder="Rank"
                  className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
                <input
                  value={pr.title}
                  onChange={(e) => {
                    const next = [...prizes];
                    next[idx] = { ...pr, title: e.target.value };
                    setPrizes(next);
                  }}
                  placeholder="Title"
                  className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white sm:col-span-2 lg:col-span-2"
                />
                <input
                  type="number"
                  min={0}
                  value={pr.amount_inr}
                  onChange={(e) => {
                    const next = [...prizes];
                    next[idx] = { ...pr, amount_inr: Number(e.target.value) };
                    setPrizes(next);
                  }}
                  placeholder="Amount (INR)"
                  className="rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-white"
                />
                <select
                  value={pr.status}
                  onChange={(e) => {
                    const next = [...prizes];
                    next[idx] = { ...pr, status: e.target.value };
                    setPrizes(next);
                  }}
                  className="rounded-lg border border-white/15 bg-[#0E162B] px-2 py-1.5 text-white"
                >
                  <option value="proposed">proposed</option>
                  <option value="confirmed">confirmed</option>
                </select>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={prizeBusyId === pr.id}
                    onClick={() => void handleUpdatePrize(pr)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#4263FF] px-3 py-1.5 font-semibold text-white hover:bg-[#3451d9] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    type="button"
                    disabled={prizeBusyId === pr.id}
                    onClick={() => void handleDeletePrize(pr)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {prizes.length === 0 && (
              <p className="text-xs text-[#AAB4C8]">No prizes configured yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
