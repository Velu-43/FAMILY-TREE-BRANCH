"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Plus, Trees, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ApiError, apiFetch } from "@/lib/api";

interface Family {
  id: string;
  name: string;
  origin_region: string;
  visibility: string;
  member_count: number;
  my_role: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);
  const [familyName, setFamilyName] = useState("");
  const [originRegion, setOriginRegion] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const me = await apiFetch<{ full_name: string }>("/me");
      setUserName(me.full_name);
      const list = await apiFetch<{ results?: Family[] } | Family[]>("/families");
      setFamilies(Array.isArray(list) ? list : list.results || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setError("Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateFamily = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await apiFetch("/families", {
        method: "POST",
        body: JSON.stringify({ name: familyName, origin_region: originRegion }),
      });
      setFamilyName("");
      setOriginRegion("");
      setMessage("Family workspace created successfully!");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create family.");
    }
  };

  const handleAcceptInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await apiFetch<{ family_name: string }>("/invitations/accept", {
        method: "POST",
        body: JSON.stringify({ token: inviteToken.trim() }),
      });
      setInviteToken("");
      setMessage(`Joined ${res.family_name}!`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid or expired invitation token.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Welcome{userName ? `, ${userName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage your family workspaces, accept invitations, and open interactive trees.
          </p>
        </div>

        {message && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Families list */}
          <div className="space-y-4 lg:col-span-2">
            <h2 className="text-lg font-bold text-stone-900">Your Families</h2>
            {loading ? (
              <div className="card p-8 text-sm text-stone-500">Loading families...</div>
            ) : families.length === 0 ? (
              <div className="card p-10 text-center">
                <Trees className="mx-auto h-10 w-10 text-brand-600" />
                <p className="mt-3 font-semibold text-stone-900">No families yet</p>
                <p className="mt-1 text-sm text-stone-500">
                  Create your first family workspace on the right or paste an invitation token.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {families.map((fam) => (
                  <div key={fam.id} className="card flex flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-stone-900">{fam.name}</h3>
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                          {fam.my_role || "MEMBER"}
                        </span>
                      </div>
                      {fam.origin_region && (
                        <p className="mt-1 text-xs text-stone-500">Origin: {fam.origin_region}</p>
                      )}
                      <div className="mt-4 flex items-center gap-2 text-xs text-stone-600">
                        <Users className="h-4 w-4" />
                        <span>{fam.member_count} member profile(s)</span>
                      </div>
                    </div>
                    <div className="mt-6 flex gap-2">
                      <Link href={`/families/${fam.id}/tree`} className="btn-primary flex-1 text-xs">
                        <Trees className="h-4 w-4" />
                        Open Tree
                      </Link>
                      <Link href={`/families/${fam.id}`} className="btn-secondary flex-1 text-xs">
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-6">
            <form onSubmit={handleCreateFamily} className="card space-y-4 p-6">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-brand-700" />
                <h2 className="font-bold text-stone-900">Create Family Workspace</h2>
              </div>
              <input
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="e.g., Ramanathan Ancestral Family"
                className="input-field"
              />
              <input
                value={originRegion}
                onChange={(e) => setOriginRegion(e.target.value)}
                placeholder="Ancestral town / district (optional)"
                className="input-field"
              />
              <button type="submit" className="btn-primary w-full">
                Create Family
              </button>
            </form>

            <form onSubmit={handleAcceptInvite} className="card space-y-4 p-6">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-heritage-600" />
                <h2 className="font-bold text-stone-900">Accept Invitation</h2>
              </div>
              <input
                required
                value={inviteToken}
                onChange={(e) => setInviteToken(e.target.value)}
                placeholder="Paste invitation token"
                className="input-field"
              />
              <button type="submit" className="btn-secondary w-full">
                Join Family
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
