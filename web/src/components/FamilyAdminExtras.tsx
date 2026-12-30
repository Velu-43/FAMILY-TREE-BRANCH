"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { GitBranch, ShieldCheck, UserCog } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";

interface Branch {
  id: string;
  name: string;
  color_token: string;
}

interface MembershipRow {
  id: string;
  user_email: string | null;
  user_name: string | null;
  member_name: string | null;
  role_code: string | null;
  status: string;
}

interface AuditRow {
  id: string;
  actor_email: string | null;
  action: string;
  target_type: string;
  ip_address: string | null;
  created_at: string;
}

interface VerificationRow {
  id: string;
  request_type: string;
  reason: string;
  status: string;
  relationship: string | null;
  created_at: string;
}

interface DeletedMemberRow {
  id: string;
  display_name: string;
  deleted_at: string | null;
}

export function FamilyAdminExtras({ familyId }: { familyId: string }) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [trash, setTrash] = useState<DeletedMemberRow[]>([]);
  const [branchName, setBranchName] = useState("");
  const [branchColor, setBranchColor] = useState("emerald");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [br, ms, vr] = await Promise.all([
        apiFetch<Branch[] | { results?: Branch[] }>(`/families/${familyId}/branches`),
        apiFetch<MembershipRow[] | { results?: MembershipRow[] }>(`/families/${familyId}/memberships`),
        apiFetch<VerificationRow[] | { results?: VerificationRow[] }>(`/families/${familyId}/verification-requests`),
      ]);
      setBranches(Array.isArray(br) ? br : br.results || []);
      setMemberships(Array.isArray(ms) ? ms : ms.results || []);
      setVerifications(Array.isArray(vr) ? vr : vr.results || []);
    } catch {
      // Non-admin fallback handled gracefully
    }
    try {
      const al = await apiFetch<AuditRow[] | { results?: AuditRow[] }>(`/families/${familyId}/audit-logs`);
      setAudits(Array.isArray(al) ? al : al.results || []);
    } catch {
      // Only owners/admins/branch-admins can view audit logs
    }
    try {
      const tr = await apiFetch<{ results?: DeletedMemberRow[] }>(`/families/${familyId}/members/trash`);
      setTrash(tr.results || []);
    } catch {
      // Only admins can view deleted members
    }
  }, [familyId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddBranch = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/branches`, {
        method: "POST",
        body: JSON.stringify({ name: branchName.trim(), color_token: branchColor }),
      });
      setBranchName("");
      setNotice("Branch created.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create branch.");
    }
  };

  const handleRoleChange = async (membershipId: string, roleInput: string) => {
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/memberships/${membershipId}`, {
        method: "PATCH",
        body: JSON.stringify({ role_input: roleInput }),
      });
      setNotice(`Role updated to ${roleInput}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update role.");
    }
  };

  const accountMembers = memberships.filter((m) => m.user_email);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      {/* Branches */}
      <section className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold text-stone-900">
          <GitBranch className="h-4 w-4 text-brand-700" /> Family Branches
        </h2>
        <div className="flex flex-wrap gap-2">
          {branches.map((b) => (
            <span
              key={b.id}
              className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-800"
            >
              {b.name}
            </span>
          ))}
        </div>
        <form onSubmit={handleAddBranch} className="flex flex-wrap gap-2">
          <input
            required
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder="New branch name (e.g., Maternal Branch)"
            className="input-field flex-1 py-2 text-xs"
          />
          <select
            value={branchColor}
            onChange={(e) => setBranchColor(e.target.value)}
            className="input-field w-28 py-2 text-xs"
          >
            <option value="emerald">Emerald</option>
            <option value="amber">Amber</option>
            <option value="indigo">Indigo</option>
            <option value="rose">Rose</option>
          </select>
          <button type="submit" className="btn-primary py-2 text-xs">
            Add Branch
          </button>
        </form>
        {notice && <p className="text-xs text-emerald-700">{notice}</p>}
        {error && <p className="text-xs text-rose-600">{error}</p>}
      </section>

      {/* Role Management */}
      <section className="card space-y-3 p-6">
        <h2 className="flex items-center gap-2 font-bold text-stone-900">
          <UserCog className="h-4 w-4 text-heritage-600" /> Member Roles (RBAC)
        </h2>
        <div className="divide-y divide-stone-100">
          {accountMembers.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <div className="min-w-0">
                <p className="truncate font-semibold text-stone-900">{m.user_name || m.member_name}</p>
                <p className="truncate text-stone-500">{m.user_email}</p>
              </div>
              {m.role_code === "FAMILY_OWNER" ? (
                <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-800">
                  FAMILY_OWNER
                </span>
              ) : (
                <select
                  value={m.role_code || "VIEWER"}
                  onChange={(e) => handleRoleChange(m.id, e.target.value)}
                  className="input-field w-40 py-1.5 text-xs"
                >
                  <option value="VIEWER">VIEWER</option>
                  <option value="CONTRIBUTOR">CONTRIBUTOR</option>
                  <option value="EDITOR">EDITOR</option>
                  <option value="BRANCH_ADMIN">BRANCH_ADMIN</option>
                  <option value="FAMILY_ADMIN">FAMILY_ADMIN</option>
                </select>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Verification Queue */}
      <section className="card space-y-3 p-6 lg:col-span-2">
        <h2 className="flex items-center gap-2 font-bold text-stone-900">
          <ShieldCheck className="h-4 w-4 text-heritage-600" /> Verification & Dispute Review Queue
        </h2>
        {verifications.length === 0 ? (
          <p className="text-xs text-stone-400">No pending verification requests.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {verifications.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-stone-900">{v.request_type}</p>
                  <p className="text-stone-500">{v.reason || "No reason note provided."}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold">{v.status}</span>
                  {v.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/families/${familyId}/verification-requests/${v.id}/review`, {
                            method: "POST",
                            body: JSON.stringify({ decision: "APPROVED" }),
                          });
                          load();
                        }}
                        className="btn-primary px-2.5 py-1 text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/families/${familyId}/verification-requests/${v.id}/review`, {
                            method: "POST",
                            body: JSON.stringify({ decision: "REJECTED" }),
                          });
                          load();
                        }}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recoverable 30-Day Trash */}
      <section className="card space-y-3 p-6 lg:col-span-2">
        <h2 className="font-bold text-stone-900">Deleted Members Trash (Recoverable)</h2>
        {trash.length === 0 ? (
          <p className="text-xs text-stone-400">Trash is empty.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {trash.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-stone-900">{m.display_name}</p>
                  <p className="text-stone-500">
                    Deleted {m.deleted_at ? new Date(m.deleted_at).toLocaleString() : "recently"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await apiFetch(`/families/${familyId}/members/${m.id}/restore`, { method: "POST" });
                      setNotice(`Restored ${m.display_name}.`);
                      load();
                    } catch (err) {
                      setError(err instanceof ApiError ? err.message : "Could not restore member.");
                    }
                  }}
                  className="btn-secondary px-3 py-1 text-xs"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Audit Logs */}
      <section className="card space-y-3 p-6 lg:col-span-2">
        <h2 className="flex items-center gap-2 font-bold text-stone-900">
          <ShieldCheck className="h-4 w-4 text-brand-700" /> Family Audit Logs (Append-Only)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 text-stone-500">
              <tr>
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Target</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {audits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-stone-400">
                    No audit records visible for your role.
                  </td>
                </tr>
              ) : (
                audits.slice(0, 20).map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-4 whitespace-nowrap text-stone-500">
                      {new Date(a.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 pr-4 font-mono font-semibold text-stone-800">{a.action}</td>
                    <td className="py-2 pr-4 text-stone-600">{a.target_type}</td>
                    <td className="py-2 pr-4 text-stone-600">{a.actor_email || "System"}</td>
                    <td className="py-2 font-mono text-stone-400">{a.ip_address || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
