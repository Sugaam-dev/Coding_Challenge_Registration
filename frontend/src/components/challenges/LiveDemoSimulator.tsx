"use client";

import React, { useState } from "react";
import { Play, RotateCcw, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

/**
 * Interactive reference walkthrough for each challenge's Live Demo Scenario
 * so participants can inspect the expected state transitions before building.
 */
export function LiveDemoSimulator({ slug }: { slug: string }) {
  if (slug === "medicine") return <MedicineSimulator />;
  if (slug === "water") return <WaterSimulator />;
  if (slug === "reading") return <ReadingSimulator />;
  if (slug === "fraud") return <FraudSimulator />;
  return null;
}

function MedicineSimulator() {
  const [stock, setStock] = useState(1);
  const [pickupCode, setPickupCode] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>(["Dispensary B has 1 last pack of Prescribed Med-X."]);

  const sendTwoRequests = () => {
    if (stock <= 0) {
      setLogs((prev) => [...prev, "Both requests blocked: 0 packs remaining."]);
      return;
    }
    setStock(0);
    const code = "PKP-4821";
    setPickupCode(code);
    setLogs((prev) => [
      ...prev,
      `Request #1 ACCEPTED -> Reserved last pack. Pickup Code: ${code}`,
      "Request #2 REJECTED -> Atomic lock prevented double reservation.",
    ]);
  };

  const cancelFirst = () => {
    if (!pickupCode) return;
    setPickupCode(null);
    setStock(1);
    setLogs((prev) => [...prev, "Reservation #1 CANCELLED -> 1 pack released back to inventory."]);
  };

  const collectNext = () => {
    if (stock <= 0 && !pickupCode) {
      setLogs((prev) => [...prev, "No stock available to reserve or collect."]);
      return;
    }
    setStock(0);
    setPickupCode(null);
    setLogs((prev) => [...prev, "Patient #2 reserved & COLLECTED pack -> Collection recorded."]);
  };

  const reset = () => {
    setStock(1);
    setPickupCode(null);
    setLogs(["Dispensary B has 1 last pack of Prescribed Med-X."]);
  };

  return (
    <div className="rounded-2xl border border-[#00D4FF]/30 bg-[#0B1328] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
          Interactive Demo Flow — Stock Remaining: {stock}
        </span>
        <button onClick={reset} className="inline-flex items-center gap-1 text-xs text-[#AAB4C8] hover:text-white">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={sendTwoRequests} className="rounded-lg bg-[#00D4FF]/20 border border-[#00D4FF]/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00D4FF]/30">
          1. Send 2 Concurrent Requests
        </button>
        <button onClick={cancelFirst} disabled={!pickupCode} className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-200 disabled:opacity-40">
          2. Cancel Reservation
        </button>
        <button onClick={collectNext} className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-200">
          3. Record Collection by Next Patient
        </button>
      </div>
      <ul className="mt-4 space-y-1.5 text-xs text-[#AAB4C8]">
        {logs.map((l, i) => (
          <li key={i} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
            <span>{l}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WaterSimulator() {
  const [tankerOutage, setTankerOutage] = useState(false);

  return (
    <div className="rounded-2xl border border-[#4263FF]/30 bg-[#0B1328] p-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#4263FF]">
          Interactive Dispatch Simulator — Remaining Capacity: {tankerOutage ? "10,000 L (1 Tanker)" : "20,000 L (2 Tankers)"}
        </span>
        <button
          onClick={() => setTankerOutage((v) => !v)}
          className="rounded-lg bg-[#4263FF] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
        >
          {tankerOutage ? "Restore Tanker B" : "Take Tanker B Out of Service"}
        </button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3 text-xs">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
          <p className="font-bold text-emerald-300">Ward 4 (Critical Clinic)</p>
          <p className="mt-1 text-[#AAB4C8]">Status: Assigned to Tanker A</p>
        </div>
        <div className={`rounded-xl border p-3 ${tankerOutage ? "border-cyan-500/30 bg-cyan-500/10" : "border-emerald-500/30 bg-emerald-500/10"}`}>
          <p className="font-bold text-white">Ward 7 (High Priority)</p>
          <p className="mt-1 text-[#AAB4C8]">
            {tankerOutage ? "Reassigned -> Tanker A (2nd Trip)" : "Assigned to Tanker B"}
          </p>
        </div>
        <div className={`rounded-xl border p-3 ${tankerOutage ? "border-amber-500/40 bg-amber-500/10" : "border-emerald-500/30 bg-emerald-500/10"}`}>
          <p className="font-bold text-white">Ward 11 (Standard)</p>
          <p className="mt-1 text-[#AAB4C8]">
            {tankerOutage ? "WAITING (Exceeds remaining capacity)" : "Assigned to Tanker B"}
          </p>
        </div>
      </div>
    </div>
  );
}

function ReadingSimulator() {
  const [accuracy, setAccuracy] = useState(55);
  const nextActivity = accuracy >= 75 ? "Sentence Practice + Fresh Passage Pilot" : "Word Practice & Phonics Support";

  return (
    <div className="rounded-2xl border border-[#8B5CF6]/30 bg-[#0B1328] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
          Adaptive Progression Preview (Offline-First)
        </span>
        <span className="text-xs text-[#AAB4C8]">Learner Score: <strong className="text-white">{accuracy}%</strong></span>
      </div>
      <div className="mt-4">
        <label className="block text-xs text-[#AAB4C8]">Simulate Learner Assessment Accuracy:</label>
        <input
          type="range"
          min={20}
          max={100}
          value={accuracy}
          onChange={(e) => setAccuracy(Number(e.target.value))}
          className="mt-2 w-full accent-[#8B5CF6]"
        />
        <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
          <span className="text-[#AAB4C8]">Recommended Next Activity: </span>
          <strong className="text-[#00D4FF]">{nextActivity}</strong>
        </div>
      </div>
    </div>
  );
}

function FraudSimulator() {
  const [ackId, setAckId] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-[#0B1328] p-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
          Rapid Incident Report Preview
        </span>
        <button
          onClick={() => setAckId("SIM-ACK-2026-9041")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-200"
        >
          <Play className="h-3.5 w-3.5" /> Generate Report & Simulated Ack
        </button>
      </div>
      <div className="mt-3 space-y-2 text-xs text-[#AAB4C8]">
        <p>Sample Debit Alert: UTR 432198765432 • ₹12,500 • Unauthorised UPI Debit</p>
        {ackId ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-200">
            Structured report prepared in 18 seconds. Simulated Acknowledgement: <strong>{ackId}</strong>. User directed to official cybercrime/bank reporting channels.
          </div>
        ) : (
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <span>Note: System prepares evidence & directs to official channels; never promises transaction reversal.</span>
          </div>
        )}
      </div>
    </div>
  );
}
