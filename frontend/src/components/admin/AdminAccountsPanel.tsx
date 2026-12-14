"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { AlertTriangle, Eye, Plus, Search, Shield, Trash2, Users, X } from "lucide-react";

interface UserAccountSummary {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  email_verified: boolean;
  created_at: string;
  registrations_count: number;
  paid_registrations_count: number;
  total_paid_inr: number;
  submissions_count: number;
  latest_registration_code?: string;
  latest_registration_status?: string;
  latest_payment_status?: string;
}

interface UserRegistrationPreview {
  id: string;
  registration_code: string;
  challenge_slug: string;
  registration_type: string;
  team_name: string;
  registration_status: string;
  payment_status: string;
  total_amount: number;
  submissions_count: number;
}

interface UserDeletePreview {
  user: UserAccountSummary;
  registrations: UserRegistrationPreview[];
  member_of_count: number;
  active_sessions_count: number;
  warnings: string[];
}

interface AdminAccountSummary {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  mfa_enabled: boolean;
  last_login_at?: string | null;
  created_at: string;
  audit_logs_count: number;
  reviewed_submissions_count: number;
  unlocked_payments_count: number;
  active_sessions_count: number;
  is_current_admin: boolean;
}

interface AdminDeletePreview {
  admin: AdminAccountSummary;
  can_delete: boolean;
  block_reason?: string;
  warnings: string[];
}

type DeleteModalState =
  | { kind: "user"; loading: true; targetName: string; targetEmail: string }
  | { kind: "user"; loading: false; preview: UserDeletePreview }
  | { kind: "admin"; loading: true; targetName: string; targetEmail: string }
  | { kind: "admin"; loading: false; preview: AdminDeletePreview }
  | null;

interface Props {
  onMutated?: () => void;
}

export function AdminAccountsPanel({ onMutated }: Props) {
  const [users, setUsers] = useState<UserAccountSummary[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [admins, setAdmins] = useState<AdminAccountSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  const toast = useToast();
  const [modal, setModal] = useState<DeleteModalState>(null);
  const [deleting, setDeleting] = useState(false);
  const setStatusMsg = (next: { type: "ok" | "err"; text: string } | null) => {
    if (!next) return;
    if (next.type === "ok") toast.success(next.text);
    else toast.error(next.text);
  };
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ email: "", full_name: "", password: "", role: "event_manager" });
  const [createErrs, setCreateErrs] = useState<Record<string, string>>({});
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [updatingAdminId, setUpdatingAdminId] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (page = userPage, q = userSearch) => {
      setLoadingUsers(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "25" });
        if (q.trim()) params.set("q", q.trim());
        const res = await apiFetch<{ users: UserAccountSummary[]; meta?: { total?: number } }>(
          `/admin/users?${params.toString()}`,
          { isAdmin: true }
        );
        setUsers(res.users || []);
        setUsersTotal(res.meta?.total ?? (res.users || []).length);
        setUserPage(page);
      } catch (err) {
        setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to load users." });
      } finally {
        setLoadingUsers(false);
      }
    },
    [userPage, userSearch]
  );

  const loadAdmins = useCallback(async () => {
    setLoadingAdmins(true);
    try {
      const res = await apiFetch<{ admins: AdminAccountSummary[] }>("/admin/admins", { isAdmin: true });
      setAdmins(res.admins || []);
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to load admins." });
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(1, "");
    loadAdmins();
  }, [loadUsers, loadAdmins]);

  const openUserDeletePopup = async (u: UserAccountSummary) => {
    setStatusMsg(null);
    setModal({
      kind: "user",
      loading: true,
      targetName: u.full_name || "Participant",
      targetEmail: u.email,
    });
    try {
      const res = await apiFetch<{ preview: UserDeletePreview }>(`/admin/users/${u.id}/delete-preview`, {
        isAdmin: true,
      });
      setModal({ kind: "user", loading: false, preview: res.preview });
    } catch (err) {
      setModal(null);
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to load user details." });
    }
  };

  const openAdminDeletePopup = async (a: AdminAccountSummary) => {
    setStatusMsg(null);
    setModal({
      kind: "admin",
      loading: true,
      targetName: a.full_name,
      targetEmail: a.email,
    });
    try {
      const res = await apiFetch<{ preview: AdminDeletePreview }>(`/admin/admins/${a.id}/delete-preview`, {
        isAdmin: true,
      });
      setModal({ kind: "admin", loading: false, preview: res.preview });
    } catch (err) {
      setModal(null);
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to load admin details." });
    }
  };

  const confirmDelete = async () => {
    if (!modal || modal.loading) return;
    setDeleting(true);
    setStatusMsg(null);
    try {
      if (modal.kind === "user") {
        const email = modal.preview.user.email;
        await apiFetch(`/admin/users/${modal.preview.user.id}`, {
          method: "DELETE",
          isAdmin: true,
        });
        setStatusMsg({ type: "ok", text: `User ${email} and all associated records were permanently deleted.` });
        setModal(null);
        await loadUsers(userPage, userSearch);
      } else {
        const email = modal.preview.admin.email;
        await apiFetch(`/admin/admins/${modal.preview.admin.id}`, {
          method: "DELETE",
          isAdmin: true,
        });
        setStatusMsg({ type: "ok", text: `Admin account ${email} was permanently deleted.` });
        setModal(null);
        await loadAdmins();
      }
      onMutated?.();
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Delete failed." });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      errs.email = "Enter a valid admin email address.";
    }
    if (createForm.full_name.trim().length < 2 || createForm.full_name.trim().length > 150) {
      errs.full_name = "Full name must be 2–150 characters.";
    }
    if (createForm.password.length < 8) {
      errs.password = "Password must be at least 8 characters.";
    }
    setCreateErrs(errs);
    if (Object.keys(errs).length > 0) return;

    setCreatingAdmin(true);
    setStatusMsg(null);
    try {
      await apiFetch("/admin/admins", {
        method: "POST",
        isAdmin: true,
        body: JSON.stringify(createForm),
      });
      setStatusMsg({ type: "ok", text: `Admin account ${createForm.email.trim()} created.` });
      setCreateForm({ email: "", full_name: "", password: "", role: "event_manager" });
      setCreateErrs({});
      setCreateOpen(false);
      await loadAdmins();
      onMutated?.();
    } catch (err) {
      setCreateErrs({ api: err instanceof Error ? err.message : "Failed to create admin." });
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleUpdateAdmin = async (adminId: string, patch: { role?: string; is_active?: boolean }) => {
    setUpdatingAdminId(adminId);
    setStatusMsg(null);
    try {
      await apiFetch(`/admin/admins/${adminId}`, {
        method: "PATCH",
        isAdmin: true,
        body: JSON.stringify(patch),
      });
      setStatusMsg({ type: "ok", text: "Admin permissions updated." });
      await loadAdmins();
      onMutated?.();
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to update admin." });
    } finally {
      setUpdatingAdminId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* ADMIN USERS SECTION */}
      <section className="rounded-2xl border border-white/10 bg-[#0D152B] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#00D4FF]" />
            <div>
              <h2 className="text-sm font-bold text-white">Admin Accounts ({admins.length})</h2>
              <p className="text-xs text-[#AAB4C8]">
                Manage platform administrators. Super Admin can delete any other admin after confirmation.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreateErrs({});
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create Admin
            </button>
            <button
              onClick={() => loadAdmins()}
              disabled={loadingAdmins}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#AAB4C8] hover:text-white disabled:opacity-50"
            >
              {loadingAdmins ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#8B97B2]">
              <tr>
                <th className="py-2.5 pr-4">Admin</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Activity</th>
                <th className="py-2.5 pr-4">Last Login</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {admins.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white">
                      {a.full_name}{" "}
                      {a.is_current_admin && (
                        <span className="ml-1.5 rounded bg-[#00D4FF]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#00D4FF]">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-[#AAB4C8]">{a.email}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={a.is_current_admin || updatingAdminId === a.id}
                      value={a.role}
                      onChange={(e) => handleUpdateAdmin(a.id, { role: e.target.value })}
                      className="rounded-lg border border-white/15 bg-[#080D1B] px-2 py-1 text-[11px] font-semibold text-[#8EA7FF] disabled:opacity-60"
                    >
                      <option value="super_admin">super_admin</option>
                      <option value="event_manager">event_manager</option>
                      <option value="finance_manager">finance_manager</option>
                      <option value="read_only_analyst">read_only_analyst</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      disabled={a.is_current_admin || updatingAdminId === a.id}
                      onClick={() => handleUpdateAdmin(a.id, { is_active: !a.is_active })}
                      title={a.is_current_admin ? "Cannot deactivate yourself" : "Click to toggle active status"}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition disabled:opacity-60 ${
                        a.is_active ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25" : "bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                      }`}
                    >
                      {a.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="py-3 pr-4 text-[#AAB4C8]">
                    {a.audit_logs_count} logs • {a.reviewed_submissions_count} reviews • {a.unlocked_payments_count} unlocks
                  </td>
                  <td className="py-3 pr-4 text-[#AAB4C8]">
                    {a.last_login_at ? new Date(a.last_login_at).toLocaleString() : "Never"}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => openAdminDeletePopup(a)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {admins.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#8B97B2]">
                    No admin accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PARTICIPANT USERS SECTION */}
      <section className="rounded-2xl border border-white/10 bg-[#0D152B] p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Users className="h-5 w-5 shrink-0 text-[#00D4FF]" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Participant Users ({usersTotal})</h2>
              <p className="text-xs text-[#AAB4C8]">
                Open full participant account details on a dedicated page, or delete an account after reviewing impact.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadUsers(1, userSearch);
            }}
            className="flex w-full flex-wrap items-center gap-2 lg:w-auto"
          >
            <div className="relative min-w-0 flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8B97B2]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search email, name, phone..."
                className="w-full sm:w-56 rounded-lg border border-white/15 bg-[#080D1B] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-[#6B7694]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingUsers}
              className="rounded-lg bg-[#4263FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3451DC] disabled:opacity-50"
            >
              Search
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#8B97B2]">
              <tr>
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Phone</th>
                <th className="py-2.5 pr-4">Email Verified</th>
                <th className="py-2.5 pr-4">Registrations & Payments</th>
                <th className="py-2.5 pr-4">Joined</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white">{u.full_name || "Unnamed User"}</div>
                    <div className="text-[#AAB4C8]">{u.email}</div>
                  </td>
                  <td className="py-3 pr-4 text-[#AAB4C8]">{u.phone || "—"}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.email_verified ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {u.email_verified ? "Verified" : "Unverified"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[#AAB4C8]">
                    {u.registrations_count > 0 ? (
                      <div>
                        <span className="text-white font-medium">{u.registrations_count} reg</span>
                        {u.latest_registration_code ? ` (${u.latest_registration_code})` : ""} •{" "}
                        {u.paid_registrations_count > 0 ? (
                          <span className="text-emerald-300 font-semibold">₹{u.total_paid_inr} paid</span>
                        ) : (
                          <span>Unpaid</span>
                        )}
                        {u.submissions_count > 0 ? ` • ${u.submissions_count} sub` : ""}
                      </div>
                    ) : (
                      <span>No registration</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-[#AAB4C8]">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-2.5 py-1.5 text-xs font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/20"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Page
                      </Link>
                      <button
                        type="button"
                        onClick={() => openUserDeletePopup(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#8B97B2]">
                    {loadingUsers ? "Loading users..." : "No participant users found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {usersTotal > 25 && (
          <div className="mt-4 flex items-center justify-between text-xs text-[#AAB4C8]">
            <span>
              Page {userPage} • Total {usersTotal} users
            </span>
            <div className="flex gap-2">
              <button
                disabled={userPage <= 1 || loadingUsers}
                onClick={() => loadUsers(userPage - 1, userSearch)}
                className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={userPage * 25 >= usersTotal || loadingUsers}
                onClick={() => loadUsers(userPage + 1, userSearch)}
                className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PRE-DELETE WARNING & CONFIRMATION POPUP */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-[#0D152B] p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-rose-500/15 p-2 text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {modal.kind === "user" ? "Confirm User Deletion" : "Confirm Admin Deletion"}
                  </h3>
                  <p className="text-xs text-[#AAB4C8]">
                    Review account details and impact before confirming permanent deletion.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setModal(null)}
                className="text-[#AAB4C8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modal.loading ? (
              <div className="py-6 text-center text-xs text-[#AAB4C8]">
                Loading details for <strong className="text-white">{modal.targetName}</strong> ({modal.targetEmail})...
              </div>
            ) : modal.kind === "user" ? (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-3.5 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Name:</span>
                    <span className="font-semibold text-white">{modal.preview.user.full_name || "Unnamed User"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Email:</span>
                    <span className="text-white">{modal.preview.user.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Phone:</span>
                    <span className="text-white">{modal.preview.user.phone || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Status:</span>
                    <span className="text-white">
                      {modal.preview.user.email_verified ? "Verified" : "Unverified"} •{" "}
                      {modal.preview.user.registrations_count} Registration(s) • ₹{modal.preview.user.total_paid_inr} Paid
                    </span>
                  </div>
                </div>

                {modal.preview.registrations.length > 0 && (
                  <div className="rounded-xl border border-white/10 bg-[#080D1B] p-3.5">
                    <div className="mb-2 font-semibold text-white">Registrations Led by This User:</div>
                    <div className="max-h-32 space-y-1.5 overflow-y-auto">
                      {modal.preview.registrations.map((r) => (
                        <div key={r.id} className="flex items-center justify-between text-[11px] text-[#D8E2F8]">
                          <span>
                            <strong>{r.registration_code}</strong> • {r.team_name || r.registration_type} ({r.challenge_slug})
                          </span>
                          <span>
                            {r.registration_status} / {r.payment_status} (₹{r.total_amount})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {modal.preview.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-200">
                    <div className="mb-1.5 font-semibold text-amber-300">What will happen if you confirm:</div>
                    <ul className="list-disc space-y-1 pl-4">
                      {modal.preview.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="font-medium text-rose-300">
                  This action is permanent and cannot be undone. Do you still want to delete this user?
                </p>

                <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8] hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={confirmDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleting ? "Deleting..." : "Yes, Delete User"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#080D1B] p-3.5 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Admin Name:</span>
                    <span className="font-semibold text-white">{modal.preview.admin.full_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Email:</span>
                    <span className="text-white">{modal.preview.admin.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Role:</span>
                    <span className="font-semibold text-[#8EA7FF]">{modal.preview.admin.role}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8B97B2]">Status:</span>
                    <span className="text-white">{modal.preview.admin.is_active ? "Active" : "Inactive"}</span>
                  </div>
                </div>

                {modal.preview.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-200">
                    <div className="mb-1.5 font-semibold text-amber-300">Admin Details & Impact:</div>
                    <ul className="list-disc space-y-1 pl-4">
                      {modal.preview.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!modal.preview.can_delete ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-300">
                    <strong>Blocked:</strong> {modal.preview.block_reason}
                  </div>
                ) : (
                  <p className="font-medium text-rose-300">
                    This action is permanent and cannot be undone. Do you still want to delete this admin account?
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8] hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting || !modal.preview.can_delete}
                    onClick={confirmDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-500 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleting ? "Deleting..." : "Yes, Delete Admin"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE ADMIN MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleCreateAdmin} noValidate className="w-full max-w-md rounded-2xl border border-[#00D4FF]/30 bg-[#0D152B] p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white">Create Administrator Account</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[#AAB4C8] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-[#AAB4C8]">Full Name * (2-150 chars)</label>
              <input
                required
                minLength={2}
                maxLength={150}
                placeholder="e.g. Priya Sharma"
                value={createForm.full_name}
                onChange={(e) => {
                  setCreateForm({ ...createForm, full_name: e.target.value });
                  if (createErrs.full_name) setCreateErrs({ ...createErrs, full_name: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${createErrs.full_name ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {createErrs.full_name && <p className="mt-1 text-[11px] text-rose-400">{createErrs.full_name}</p>}
            </div>
            <div>
              <label className="mb-1 block text-[#AAB4C8]">Admin Email *</label>
              <input
                type="email"
                required
                placeholder="name@pmrgsolution.com"
                value={createForm.email}
                onChange={(e) => {
                  setCreateForm({ ...createForm, email: e.target.value });
                  if (createErrs.email) setCreateErrs({ ...createErrs, email: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${createErrs.email ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {createErrs.email && <p className="mt-1 text-[11px] text-rose-400">{createErrs.email}</p>}
            </div>
            <div>
              <label className="mb-1 block text-[#AAB4C8]">Role *</label>
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-white"
              >
                <option value="event_manager">Event Manager (challenges, submissions, reviews)</option>
                <option value="finance_manager">Finance Manager (payments, pricing, reconciliation)</option>
                <option value="read_only_analyst">Read-Only Analyst (overview & reports only)</option>
                <option value="super_admin">Super Admin (full access + user/admin deletion)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[#AAB4C8]">Temporary Password * (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Minimum 8 characters"
                value={createForm.password}
                onChange={(e) => {
                  setCreateForm({ ...createForm, password: e.target.value });
                  if (createErrs.password) setCreateErrs({ ...createErrs, password: "" });
                }}
                className={`w-full rounded-xl border px-3 py-2 text-white ${createErrs.password ? "border-rose-500/80 bg-rose-500/5" : "border-white/15 bg-[#080D1B]"}`}
              />
              {createErrs.password && <p className="mt-1 text-[11px] text-rose-400">{createErrs.password}</p>}
            </div>
            {createErrs.api && <p className="text-[11px] text-rose-400">{createErrs.api}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-3">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-white/15 px-4 py-2 text-[#AAB4C8]">
                Cancel
              </button>
              <button type="submit" disabled={creatingAdmin} className="rounded-xl bg-gradient-to-r from-[#4263FF] to-[#00D4FF] px-5 py-2 font-bold text-white disabled:opacity-50">
                {creatingAdmin ? "Creating..." : "Create Admin"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
