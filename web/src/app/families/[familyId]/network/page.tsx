"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Link2, Network, X } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch } from "@/lib/api";

interface Connection {
  id: string;
  source_family: string;
  source_family_name: string;
  target_family: string;
  target_family_name: string;
  bridge_member_name: string | null;
  connection_type: string;
  status: string;
  note: string;
}

export default function FamilyNetworkPage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [targetFamilyId, setTargetFamilyId] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<{ results?: Connection[] } | Connection[]>(
        `/families/${familyId}/connections`
      );
      setConnections(Array.isArray(res) ? res : res.results || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Could not load connected networks.");
    }
  }, [familyId, router]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePropose = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/connections`, {
        method: "POST",
        body: JSON.stringify({
          target_family: targetFamilyId.trim(),
          connection_type: "MARRIAGE_BRIDGE",
          note,
        }),
      });
      setTargetFamilyId("");
      setNote("");
      setNotice("Connection request sent. Target family admin must approve it.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send request.");
    }
  };

  const handleDecision = async (id: string, decision: "approve" | "reject") => {
    try {
      await apiFetch(`/families/${familyId}/connections/${id}/${decision}`, { method: "POST" });
      setNotice(`Connection ${decision}d.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update connection.");
    }
  };

  return (
    <RootsShell activeFamilyId={familyId} maxWidth="max-w-5xl">
        <Link href={`/families/${familyId}`} className="btn-secondary mb-6 px-3 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Family
        </Link>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
            <Network className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
              Extended Kinship
            </p>
            <h1 className="font-serif text-2xl font-semibold">Connected Family Networks</h1>
            <p className="text-sm opacity-70">
              Link related families with mutual admin approval — private notes stay strictly isolated.
            </p>
          </div>
        </div>

        {notice && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {connections.length === 0 ? (
              <div className="card p-8 text-center text-sm opacity-70">
                No connected families yet. Propose a marriage or ancestral bridge link on the right.
              </div>
            ) : (
              connections.map((c) => (
                <div key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p className="font-serif font-semibold">
                      {c.source_family_name} ↔ {c.target_family_name}
                    </p>
                    <p className="text-xs opacity-70">
                      {c.connection_type}
                      {c.bridge_member_name ? ` · Bridge: ${c.bridge_member_name}` : ""}
                      {c.note ? ` · ${c.note}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#C9A45C]/15 px-2.5 py-1 text-xs font-semibold">
                      {c.status}
                    </span>
                    {c.status === "PENDING" && c.target_family === familyId && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDecision(c.id, "approve")}
                          className="btn-primary px-2.5 py-1 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(c.id, "reject")}
                          className="btn-secondary px-2.5 py-1 text-xs"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handlePropose} className="card h-fit space-y-3 p-5">
            <div className="flex items-center gap-2 font-serif font-semibold">
              <Link2 className="h-4 w-4 text-[#C9A45C]" /> Propose Connection
            </div>
            <input
              required
              value={targetFamilyId}
              onChange={(e) => setTargetFamilyId(e.target.value)}
              placeholder="Target Family UUID"
              className="input-field text-xs"
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Connected via marriage in 1998"
              className="input-field text-xs"
            />
            <button type="submit" className="btn-primary w-full text-xs">
              Send Connection Request
            </button>
          </form>
        </div>
    </RootsShell>
  );
}
