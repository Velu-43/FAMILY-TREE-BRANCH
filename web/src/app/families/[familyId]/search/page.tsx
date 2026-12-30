"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Compass, Search, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ApiError, apiFetch } from "@/lib/api";

interface MemberHit {
  id: string;
  display_name: string;
  is_living: boolean;
  is_minor: boolean;
  birth_year: number | null;
  death_year: number | null;
  native_place_name?: string | null;
  default_visibility: string;
}

interface Branch {
  id: string;
  name: string;
}

interface PathResult {
  found: boolean;
  steps: number;
  label: string;
  path: { member_id: string; display_name: string; step: string }[];
}

export default function FamilySearchPage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isLiving, setIsLiving] = useState("");
  const [decade, setDecade] = useState("");
  const [branchId, setBranchId] = useState("");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [allMembers, setAllMembers] = useState<MemberHit[]>([]);
  const [results, setResults] = useState<MemberHit[]>([]);
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [pathRes, setPathRes] = useState<PathResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadBase = useCallback(async () => {
    try {
      const [br, mem] = await Promise.all([
        apiFetch<Branch[] | { results?: Branch[] }>(`/families/${familyId}/branches`),
        apiFetch<{ results: MemberHit[] }>(`/families/${familyId}/members`),
      ]);
      setBranches(Array.isArray(br) ? br : br.results || []);
      const list = mem.results || [];
      setAllMembers(list);
      setResults(list);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Could not load search.");
    } finally {
      setLoading(false);
    }
  }, [familyId, router]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (isLiving) params.set("is_living", isLiving);
    if (decade) params.set("birth_decade", decade);
    if (branchId) params.set("branch_id", branchId);
    try {
      const data = await apiFetch<{ results: MemberHit[] }>(
        `/families/${familyId}/members?${params.toString()}`
      );
      setResults(data.results || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Search failed.");
    }
  };

  const handleFindPath = async (e: FormEvent) => {
    e.preventDefault();
    if (!fromId || !toId) return;
    setError("");
    try {
      const data = await apiFetch<PathResult>(
        `/families/${familyId}/relationship-path?from=${fromId}&to=${toId}`
      );
      setPathRes(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not calculate relationship path.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link href={`/families/${familyId}`} className="btn-secondary mb-6 px-3 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Family
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Search className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900">Advanced Search &amp; Path Finder</h1>
            <p className="text-sm text-stone-500">
              Search across English, Tamil, Hindi, Telugu, Malayalam, and Kannada names.
            </p>
          </div>
        </div>

        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <form onSubmit={handleSearch} className="card space-y-3 p-5">
              <div className="flex flex-wrap gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name (e.g., Subramanian, சுப்ரமணியன், Lakshmi)..."
                  className="input-field min-w-[200px] flex-1"
                />
                <button type="submit" className="btn-primary px-5">
                  Search
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <select value={isLiving} onChange={(e) => setIsLiving(e.target.value)} className="input-field w-36 py-2 text-xs">
                  <option value="">All Status</option>
                  <option value="true">Living</option>
                  <option value="false">Deceased</option>
                </select>
                <select value={decade} onChange={(e) => setDecade(e.target.value)} className="input-field w-36 py-2 text-xs">
                  <option value="">Any Decade</option>
                  {[1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((d) => (
                    <option key={d} value={String(d)}>{d}s</option>
                  ))}
                </select>
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field w-44 py-2 text-xs">
                  <option value="">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </form>

            <div className="card divide-y divide-stone-100">
              <div className="flex items-center justify-between px-4 py-3 text-xs font-semibold text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> {results.length} matching member(s)
                </span>
              </div>
              {loading ? (
                <p className="p-6 text-sm text-stone-500">Loading...</p>
              ) : results.length === 0 ? (
                <p className="p-6 text-sm text-stone-500">No members match your filters.</p>
              ) : (
                results.map((m) => (
                  <Link
                    key={m.id}
                    href={`/families/${familyId}/members/${m.id}`}
                    className="flex items-center justify-between p-4 transition hover:bg-stone-50"
                  >
                    <div>
                      <p className="font-semibold text-stone-900">{m.display_name}</p>
                      <p className="text-xs text-stone-500">
                        {m.birth_year ?? "?"}
                        {!m.is_living ? ` – ${m.death_year ?? "?"}` : " · Living"}
                        {m.native_place_name ? ` · ${m.native_place_name}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                      {m.is_minor ? "Minor (Protected)" : m.default_visibility}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* How Am I Related? */}
          <aside className="card h-fit space-y-3 p-5">
            <div className="flex items-center gap-2 font-bold text-stone-900">
              <Compass className="h-4 w-4 text-brand-700" /> How Are They Related?
            </div>
            <p className="text-xs text-stone-500">
              Finds the shortest privacy-safe relationship path between two relatives.
            </p>
            <form onSubmit={handleFindPath} className="space-y-2.5">
              <select required value={fromId} onChange={(e) => setFromId(e.target.value)} className="input-field py-2 text-xs">
                <option value="">First member...</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <select required value={toId} onChange={(e) => setToId(e.target.value)} className="input-field py-2 text-xs">
                <option value="">Second member...</option>
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.display_name}</option>
                ))}
              </select>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Find Path
              </button>
            </form>

            {pathRes && (
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-xs text-brand-950">
                <p className="font-bold">{pathRes.label}</p>
                {pathRes.found && pathRes.steps > 0 && (
                  <ol className="mt-2 space-y-1 text-[11px] text-brand-900">
                    {pathRes.path.map((p, idx) => (
                      <li key={p.member_id}>
                        {idx + 1}. <strong>{p.step}</strong> → {p.display_name}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
