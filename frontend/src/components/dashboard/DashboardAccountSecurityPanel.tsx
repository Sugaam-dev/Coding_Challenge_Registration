"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { User } from "@/types";
import { CheckCircle2, Laptop, Loader2, LogOut, ShieldCheck, Trash2, UserCog } from "lucide-react";

interface SessionItem {
  id: string;
  user_agent: string;
  ip_address: string;
  created_at: string;
  last_activity: string;
  expires_at: string;
  is_current?: boolean;
}

interface Props {
  user: User;
  onProfileUpdated: () => Promise<void> | void;
  onLoggedOutAll: () => void;
}

export function DashboardAccountSecurityPanel({ user, onProfileUpdated, onLoggedOutAll }: Props) {
  const [fullName, setFullName] = useState(user.full_name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [profileErrs, setProfileErrs] = useState<{ full_name?: string; phone?: string }>({});
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  useEffect(() => {
    setFullName(user.full_name || "");
    setPhone(user.phone || "");
  }, [user.full_name, user.phone]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await apiFetch<{ sessions: SessionItem[] }>("/auth/sessions");
      setSessions(res.sessions || []);
    } catch {
      // ignore transient
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { full_name?: string; phone?: string } = {};
    if (fullName.trim().length < 2 || fullName.trim().length > 150) {
      errs.full_name = "Full name must be 2–150 characters.";
    }
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, "");
    if (!cleanPhone) {
      errs.phone = "Mobile number is required.";
    } else if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      errs.phone = "Enter a valid mobile number (8–15 digits with country code).";
    }
    setProfileErrs(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await apiFetch("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName.trim(), phone: cleanPhone }),
      });
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
      await onProfileUpdated();
    } catch (err) {
      setProfileMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to update profile." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    setSessionMsg(null);
    try {
      await apiFetch(`/auth/sessions/${sessionId}`, { method: "DELETE" });
      setSessionMsg("Device session revoked.");
      await loadSessions();
    } catch (err) {
      setSessionMsg(err instanceof Error ? err.message : "Failed to revoke session.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    setSessionMsg(null);
    try {
      await apiFetch("/auth/logout-all", { method: "POST" });
      onLoggedOutAll();
    } catch (err) {
      setSessionMsg(err instanceof Error ? err.message : "Failed to log out all sessions.");
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Profile Update */}
      <form onSubmit={handleSaveProfile} noValidate className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <UserCog className="h-4 w-4 text-[#00D4FF]" />
          <h2 className="text-base font-bold text-white">Participant Profile</h2>
        </div>

        <div>
          <label className="mb-1 block text-[#AAB4C8]">Email Address (Verified)</label>
          <input
            disabled
            value={user.email}
            className="w-full rounded-xl border border-white/10 bg-[#080D1B]/60 px-3 py-2 text-[#AAB4C8] opacity-80"
          />
        </div>

        <div>
          <label className="mb-1 block text-[#AAB4C8]">Full Name * (2–150 chars)</label>
          <input
            required
            minLength={2}
            maxLength={150}
            placeholder="e.g. Aarav Sharma"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (profileErrs.full_name) setProfileErrs({ ...profileErrs, full_name: undefined });
            }}
            className={`w-full rounded-xl border px-3 py-2 text-white ${profileErrs.full_name ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
          />
          {profileErrs.full_name && <p className="mt-1 text-[11px] text-rose-400">{profileErrs.full_name}</p>}
        </div>

        <div>
          <label className="mb-1 block text-[#AAB4C8]">Mobile Number * (include country code)</label>
          <input
            type="tel"
            required
            maxLength={20}
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (profileErrs.phone) setProfileErrs({ ...profileErrs, phone: undefined });
            }}
            className={`w-full rounded-xl border px-3 py-2 text-white ${profileErrs.phone ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
          />
          {profileErrs.phone && <p className="mt-1 text-[11px] text-rose-400">{profileErrs.phone}</p>}
        </div>

        {profileMsg && (
          <p className={profileMsg.type === "ok" ? "text-emerald-300 inline-flex items-center gap-1.5" : "text-rose-300"}>
            {profileMsg.type === "ok" && <CheckCircle2 className="h-3.5 w-3.5" />}
            {profileMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2 font-bold text-white disabled:opacity-50"
        >
          {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Active Sessions & Device Security */}
      <div className="glass-panel rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00D4FF]" />
            <h2 className="text-base font-bold text-white">Active Device Sessions ({sessions.length})</h2>
          </div>
          <button
            type="button"
            disabled={loggingOutAll}
            onClick={handleLogoutAll}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOutAll ? "Signing out..." : "Sign Out All Devices"}
          </button>
        </div>

        {sessionMsg && <p className="text-[#00D4FF]">{sessionMsg}</p>}

        {loadingSessions ? (
          <p className="text-[#AAB4C8]">Loading active sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="text-[#AAB4C8]">No active device sessions found.</p>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080D1B]/80 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Laptop className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                    <span className="truncate">{s.user_agent || "Browser Session"}</span>
                    {s.is_current && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#8B97B2]">
                    IP: {s.ip_address || "unknown"} • Active: {new Date(s.last_activity).toLocaleString()}
                  </p>
                </div>
                {!s.is_current && (
                  <button
                    type="button"
                    disabled={revokingId === s.id}
                    onClick={() => handleRevokeSession(s.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-[#AAB4C8] hover:text-rose-300 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
