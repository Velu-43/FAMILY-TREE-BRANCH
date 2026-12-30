"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, History, Link2, ShieldCheck } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch } from "@/lib/api";

interface RelRow {
  id: string;
  from_member: string;
  from_member_name: string;
  to_member: string;
  to_member_name: string;
  relation_type: string;
  parent_kind: string;
  status: string;
  verification_status: string;
  start_year: number | null;
  end_year: number | null;
}

interface EvidenceRow {
  id: string;
  source_type: string;
  citation_text: string;
  created_at: string;
}

interface HistoryRow {
  id: string;
  action: string;
  changed_by_email: string | null;
  created_at: string;
}

export default function RelationshipsEvidencePage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [rels, setRels] = useState<RelRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<EvidenceRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [sourceType, setSourceType] = useState("ORAL_HISTORY");
  const [citation, setCitation] = useState("");
  const [verifyReason, setVerifyReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadRels = useCallback(async () => {
    try {
      const data = await apiFetch<RelRow[]>(`/families/${familyId}/relationships`);
      setRels(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Could not load relationships.");
    }
  }, [familyId, router]);

  const loadDetails = useCallback(
    async (relId: string) => {
      setSelectedId(relId);
      setError("");
      try {
        const [ev, hi] = await Promise.all([
          apiFetch<{ results?: EvidenceRow[] } | EvidenceRow[]>(
            `/families/${familyId}/relationships/${relId}/evidence`
          ),
          apiFetch<{ results?: HistoryRow[] } | HistoryRow[]>(
            `/families/${familyId}/relationships/${relId}/history`
          ),
        ]);
        setEvidence(Array.isArray(ev) ? ev : ev.results || []);
        setHistory(Array.isArray(hi) ? hi : hi.results || []);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load evidence/history.");
      }
    },
    [familyId]
  );

  useEffect(() => {
    loadRels();
  }, [loadRels]);

  const handleAddEvidence = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/relationships/${selectedId}/evidence`, {
        method: "POST",
        body: JSON.stringify({ source_type: sourceType, citation_text: citation }),
      });
      setCitation("");
      setNotice("Evidence citation saved.");
      loadDetails(selectedId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add evidence.");
    }
  };

  const handleRequestVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/verification-requests`, {
        method: "POST",
        body: JSON.stringify({
          relationship: selectedId,
          request_type: "RELATIONSHIP_VERIFY",
          reason: verifyReason || "Requesting admin verification based on attached evidence.",
        }),
      });
      setVerifyReason("");
      setNotice("Verification request sent to family admin review queue.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit verification request.");
    }
  };

  return (
    <RootsShell activeFamilyId={familyId} maxWidth="max-w-6xl">
        <Link href={`/families/${familyId}`} className="btn-secondary mb-6 px-3 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Family
        </Link>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
            <Link2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
              Provenance &amp; Audit Trail
            </p>
            <h1 className="font-serif text-2xl font-semibold">
              Relationship Evidence &amp; History
            </h1>
            <p className="text-sm opacity-70">
              Document sources, inspect edit trails, and request admin verification.
            </p>
          </div>
        </div>

        {notice && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Relationship list */}
          <div className="card divide-y divide-[#EAE3D3] lg:col-span-2">
            {rels.length === 0 ? (
              <p className="p-6 text-sm opacity-70">No relationships recorded yet.</p>
            ) : (
              rels.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => loadDetails(r.id)}
                  className={`flex w-full items-center justify-between gap-2 p-4 text-left transition hover:bg-[#EAE3D3]/45 ${
                    selectedId === r.id ? "bg-[#C9A45C]/15" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-serif text-sm font-semibold">
                      {r.from_member_name} → {r.to_member_name}
                    </p>
                    <p className="text-xs opacity-65">
                      {r.relation_type === "PARENT_OF" ? `Parent (${r.parent_kind})` : "Spouse / Partner"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      r.verification_status === "VERIFIED"
                        ? "bg-emerald-100 text-emerald-800"
                        : r.verification_status === "DISPUTED"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {r.verification_status}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Evidence & History panel */}
          <div className="space-y-5 lg:col-span-3">
            {!selectedId ? (
              <div className="card p-10 text-center text-sm opacity-70">
                Select any relationship on the left to view evidence citations and edit history.
              </div>
            ) : (
              <>
                <section className="card space-y-4 p-6">
                  <h2 className="flex items-center gap-2 font-serif font-semibold">
                    <FileText className="h-4 w-4 text-[#C9A45C]" /> Evidence Citations
                  </h2>
                  {evidence.length === 0 ? (
                    <p className="text-xs opacity-60">No evidence citations attached yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {evidence.map((ev) => (
                        <div key={ev.id} className="rounded-xl border p-3 text-xs rr-subtle-rule">
                          <span className="font-semibold text-[#C9A45C]">{ev.source_type}</span>
                          <p className="mt-1 opacity-85">{ev.citation_text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <form onSubmit={handleAddEvidence} className="space-y-2.5 border-t pt-3 rr-subtle-rule">
                    <select
                      value={sourceType}
                      onChange={(e) => setSourceType(e.target.value)}
                      className="input-field py-2 text-xs"
                    >
                      <option value="ORAL_HISTORY">Oral History / Elder Confirmation</option>
                      <option value="FAMILY_RECORD">Family Notebook / Horoscope / Record</option>
                      <option value="PHOTO">Photograph</option>
                      <option value="CERTIFICATE">Birth / Marriage Certificate (non-ID)</option>
                      <option value="PUBLIC_ARCHIVE">Public Archive</option>
                    </select>
                    <textarea
                      required
                      rows={2}
                      value={citation}
                      onChange={(e) => setCitation(e.target.value)}
                      placeholder="Citation note (never paste Aadhaar/PAN/ID numbers)"
                      className="input-field text-xs"
                    />
                    <button type="submit" className="btn-primary py-2 text-xs">
                      Attach Evidence
                    </button>
                  </form>
                </section>

                <section className="card space-y-3 p-6">
                  <h2 className="flex items-center gap-2 font-serif font-semibold">
                    <ShieldCheck className="h-4 w-4 text-[#C9A45C]" /> Request Admin Verification
                  </h2>
                  <form onSubmit={handleRequestVerify} className="flex flex-wrap gap-2">
                    <input
                      value={verifyReason}
                      onChange={(e) => setVerifyReason(e.target.value)}
                      placeholder="Why should this relationship be marked verified?"
                      className="input-field flex-1 py-2 text-xs"
                    />
                    <button type="submit" className="btn-secondary py-2 text-xs">
                      Submit Request
                    </button>
                  </form>
                </section>

                <section className="card space-y-3 p-6">
                  <h2 className="flex items-center gap-2 font-serif font-semibold">
                    <History className="h-4 w-4 text-[#C9A45C]" /> Immutable Change History
                  </h2>
                  {history.length === 0 ? (
                    <p className="text-xs opacity-60">No history entries yet.</p>
                  ) : (
                    <div className="divide-y divide-[#EAE3D3] text-xs">
                      {history.map((h) => (
                        <div key={h.id} className="flex items-center justify-between py-2">
                          <span>
                            <strong className="font-mono">{h.action}</strong> · {h.changed_by_email || "System"}
                          </span>
                          <span className="opacity-60">{new Date(h.created_at).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
    </RootsShell>
  );
}
