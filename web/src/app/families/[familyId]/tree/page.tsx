"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Compass, Link2, Printer, UserPlus, X } from "lucide-react";
import {
  FamilyTreeCanvas,
  TreeEdge,
  TreeMemberNode,
} from "@/components/FamilyTreeCanvas";
import { Navbar } from "@/components/Navbar";
import { ApiError, apiFetch } from "@/lib/api";

interface TreePayload {
  family_id: string;
  root_member_id: string | null;
  nodes: TreeMemberNode[];
  edges: TreeEdge[];
  truncated: boolean;
}

export default function FamilyTreePage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [tree, setTree] = useState<TreePayload | null>(null);
  const [rootId, setRootId] = useState<string | null>(null);
  const [selected, setSelected] = useState<TreeMemberNode | null>(null);
  const [allMembers, setAllMembers] = useState<{ id: string; display_name: string }[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Quick add member form
  const [newName, setNewName] = useState("");
  const [newBirthYear, setNewBirthYear] = useState("");
  const [newLiving, setNewLiving] = useState(true);
  const [newMinor, setNewMinor] = useState(false);

  // Quick add relationship form
  const [relFrom, setRelFrom] = useState("");
  const [relTo, setRelTo] = useState("");
  const [relType, setRelType] = useState<"PARENT_OF" | "PARTNER_OF">("PARENT_OF");

  // Path finder
  const [pathFrom, setPathFrom] = useState("");
  const [pathTo, setPathTo] = useState("");
  const [pathResult, setPathResult] = useState<{ label: string; found: boolean; steps: number } | null>(null);

  const loadTree = useCallback(
    async (focus?: string | null) => {
      try {
        const qs = focus ? `?root=${encodeURIComponent(focus)}&up=3&down=3` : "?up=3&down=3";
        const [tData, mData] = await Promise.all([
          apiFetch<TreePayload>(`/families/${familyId}/tree${qs}`),
          apiFetch<{ results: { id: string; display_name: string }[] }>(`/families/${familyId}/members`),
        ]);
        setTree(tData);
        setRootId(tData.root_member_id);
        setAllMembers(mData.results || []);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.push("/login");
          return;
        }
        setError(err instanceof ApiError ? err.message : "Could not load tree.");
      }
    },
    [familyId, router]
  );

  useEffect(() => {
    loadTree(null);
  }, [loadTree]);

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/members`, {
        method: "POST",
        body: JSON.stringify({
          display_name: newName,
          given_name: newName.split(" ")[0],
          birth_year: newBirthYear ? Number(newBirthYear) : null,
          is_living: newLiving,
          is_minor: newMinor,
          default_visibility: "FAMILY_ONLY",
        }),
      });
      setNewName("");
      setNewBirthYear("");
      setNotice("Member added (private to family by default).");
      loadTree(rootId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add member.");
    }
  };

  const handleAddRelationship = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await apiFetch(`/families/${familyId}/relationships`, {
        method: "POST",
        body: JSON.stringify({ from_member: relFrom, to_member: relTo, relation_type: relType }),
      });
      setNotice("Relationship linked cleanly.");
      loadTree(rootId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add relationship.");
    }
  };

  const handleFindPath = async (e: FormEvent) => {
    e.preventDefault();
    if (!pathFrom || !pathTo) return;
    try {
      const res = await apiFetch<{ found: boolean; label: string; steps: number }>(
        `/families/${familyId}/relationship-path?from=${pathFrom}&to=${pathTo}`
      );
      setPathResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Path query failed.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href={`/families/${familyId}`} className="btn-secondary px-3 py-2 text-xs">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <h1 className="text-xl font-bold text-stone-900">Interactive Family Tree</h1>
            {tree?.truncated && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                Bounded viewport (150 max) — click a node to refocus
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print btn-secondary px-3 py-1.5 text-xs"
            >
              <Printer className="h-3.5 w-3.5" /> Print Tree
            </button>
            {notice && <span className="text-xs font-medium text-emerald-700">{notice}</span>}
            {error && <span className="text-xs font-medium text-rose-600">{error}</span>}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-3">
            {tree ? (
              <FamilyTreeCanvas
                members={tree.nodes}
                edges={tree.edges}
                rootId={rootId}
                onSelect={(m) => setSelected(m)}
              />
            ) : (
              <div className="card flex h-[70vh] items-center justify-center text-sm text-stone-500">
                Loading bounded tree viewport...
              </div>
            )}
          </div>

          {/* Right Inspector & Quick Builder */}
          <aside className="space-y-4">
            {selected && (
              <div className="card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-bold text-stone-900">{selected.display_name}</h2>
                    <p className="text-xs text-stone-500">
                      {selected.is_minor ? "Minor (Protected)" : selected.is_living ? "Living" : "Deceased"} ·{" "}
                      {selected.default_visibility}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded p-1 text-stone-400 hover:bg-stone-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => loadTree(selected.id)}
                  className="btn-primary mt-3 w-full text-xs"
                >
                  Center Tree On This Person
                </button>
                <Link
                  href={`/families/${familyId}/members/${selected.id}`}
                  className="btn-secondary mt-2 w-full text-xs"
                >
                  Edit Full Profile & Names
                </Link>
              </div>
            )}

            <form onSubmit={handleAddMember} className="card space-y-2.5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <UserPlus className="h-4 w-4 text-brand-700" /> Add Member
              </div>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name (initials OK, e.g., R. Lakshmi)"
                className="input-field py-2 text-xs"
              />
              <input
                type="number"
                value={newBirthYear}
                onChange={(e) => setNewBirthYear(e.target.value)}
                placeholder="Birth year (optional)"
                className="input-field py-2 text-xs"
              />
              <div className="flex gap-4 text-xs text-stone-700">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newLiving}
                    onChange={(e) => setNewLiving(e.target.checked)}
                  />
                  Living
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newMinor}
                    onChange={(e) => setNewMinor(e.target.checked)}
                  />
                  Minor (&lt;18)
                </label>
              </div>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Save Member
              </button>
            </form>

            <form onSubmit={handleAddRelationship} className="card space-y-2.5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <Link2 className="h-4 w-4 text-heritage-600" /> Link Relationship
              </div>
              <select
                required
                value={relType}
                onChange={(e) => setRelType(e.target.value as "PARENT_OF" | "PARTNER_OF")}
                className="input-field py-2 text-xs"
              >
                <option value="PARENT_OF">Parent → Child</option>
                <option value="PARTNER_OF">Spouse / Partner</option>
              </select>
              <select
                required
                value={relFrom}
                onChange={(e) => setRelFrom(e.target.value)}
                className="input-field py-2 text-xs"
              >
                <option value="">{relType === "PARENT_OF" ? "Select Parent..." : "Person A..."}</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <select
                required
                value={relTo}
                onChange={(e) => setRelTo(e.target.value)}
                className="input-field py-2 text-xs"
              >
                <option value="">{relType === "PARENT_OF" ? "Select Child..." : "Person B..."}</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <button type="submit" className="btn-secondary w-full py-2 text-xs">
                Create Link
              </button>
            </form>

            <form onSubmit={handleFindPath} className="card space-y-2.5 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <Compass className="h-4 w-4 text-brand-700" /> How Are They Related?
              </div>
              <select
                value={pathFrom}
                onChange={(e) => setPathFrom(e.target.value)}
                className="input-field py-2 text-xs"
              >
                <option value="">From member...</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <select
                value={pathTo}
                onChange={(e) => setPathTo(e.target.value)}
                className="input-field py-2 text-xs"
              >
                <option value="">To member...</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <button type="submit" className="btn-secondary w-full py-2 text-xs">
                Find Relationship
              </button>
              {pathResult && (
                <div className="rounded-lg bg-brand-50 p-2.5 text-xs text-brand-900">
                  <strong>{pathResult.label}</strong>
                  {pathResult.found && ` (${pathResult.steps} step${pathResult.steps === 1 ? "" : "s"})`}
                </div>
              )}
            </form>
          </aside>
        </div>
      </main>
    </div>
  );
}
