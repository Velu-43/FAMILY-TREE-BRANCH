"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Globe2, Save, Shield, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ApiError, apiFetch } from "@/lib/api";

interface MemberName {
  id: string;
  lang_code: string;
  script_code: string;
  name_type: string;
  full_name: string;
}

interface MemberDetail {
  id: string;
  display_name: string;
  given_name: string;
  family_name: string;
  initials: string;
  gender: string;
  is_living: boolean;
  is_minor: boolean;
  default_visibility: string;
  birth_year: number | null;
  birth_date_precision: string;
  death_year: number | null;
  calendar_note: string;
  occupation: string;
  biography: string;
  names: MemberName[];
  is_redacted?: boolean;
}

export default function MemberDetailPage() {
  const { familyId, memberId } = useParams<{ familyId: string; memberId: string }>();
  const router = useRouter();
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [altName, setAltName] = useState("");
  const [altLang, setAltLang] = useState("ta");
  const [altType, setAltType] = useState("NATIVE_SCRIPT");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<MemberDetail>(`/families/${familyId}/members/${memberId}`);
      setMember(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Could not load member profile.");
    }
  }, [familyId, memberId, router]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setError("");
    setNotice("");
    try {
      const updated = await apiFetch<MemberDetail>(`/families/${familyId}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({
          display_name: member.display_name,
          given_name: member.given_name,
          family_name: member.family_name,
          initials: member.initials,
          gender: member.gender,
          is_living: member.is_living,
          is_minor: member.is_minor,
          default_visibility: member.default_visibility,
          birth_year: member.birth_year || null,
          birth_date_precision: member.birth_date_precision,
          death_year: member.is_living ? null : member.death_year || null,
          calendar_note: member.calendar_note,
          occupation: member.occupation,
          biography: member.biography,
        }),
      });
      setMember(updated);
      setNotice("Profile saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save profile.");
    }
  };

  const handleAddAltName = async (e: FormEvent) => {
    e.preventDefault();
    if (!altName.trim()) return;
    try {
      await apiFetch(`/families/${familyId}/members/${memberId}/names`, {
        method: "POST",
        body: JSON.stringify({
          full_name: altName.trim(),
          lang_code: altLang,
          script_code: altLang === "ta" ? "Taml" : altLang === "hi" ? "Deva" : "Latn",
          name_type: altType,
        }),
      });
      setAltName("");
      setNotice("Alternate / native script name added.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add alternate name.");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Move this member profile to the 30-day recoverable trash?")) return;
    try {
      await apiFetch(`/families/${familyId}/members/${memberId}`, { method: "DELETE" });
      router.push(`/families/${familyId}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete member.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <Link href={`/families/${familyId}`} className="btn-secondary px-3 py-2 text-xs">
            <ArrowLeft className="h-4 w-4" /> Back to Family
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Soft Delete
          </button>
        </div>

        {notice && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        {!member ? (
          <div className="card p-8 text-sm text-stone-500">Loading member profile...</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleSave} className="card space-y-4 p-6 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-stone-900">{member.display_name}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                  <Shield className="h-3.5 w-3.5" /> {member.default_visibility}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Display Name</label>
                  <input
                    required
                    value={member.display_name}
                    onChange={(e) => setMember({ ...member, display_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Initials (optional)</label>
                  <input
                    value={member.initials}
                    onChange={(e) => setMember({ ...member, initials: e.target.value })}
                    placeholder="e.g., S."
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Given Name</label>
                  <input
                    value={member.given_name}
                    onChange={(e) => setMember({ ...member, given_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Family Name (optional)</label>
                  <input
                    value={member.family_name}
                    onChange={(e) => setMember({ ...member, family_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Gender</label>
                  <select
                    value={member.gender}
                    onChange={(e) => setMember({ ...member, gender: e.target.value })}
                    className="input-field"
                  >
                    <option value="UNKNOWN">Prefer not to say / Unknown</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Privacy Visibility</label>
                  <select
                    value={member.default_visibility}
                    onChange={(e) => setMember({ ...member, default_visibility: e.target.value })}
                    className="input-field"
                  >
                    <option value="FAMILY_ONLY">Family Only</option>
                    <option value="BRANCH_ONLY">Branch Only</option>
                    <option value="CONNECTED_FAMILIES">Connected Families</option>
                    <option value="PRIVATE">Private (Admins/Self)</option>
                    {!member.is_living && !member.is_minor && (
                      <option value="PUBLIC">Public (Deceased Ancestor)</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Birth Year</label>
                  <input
                    type="number"
                    value={member.birth_year ?? ""}
                    onChange={(e) =>
                      setMember({ ...member, birth_year: e.target.value ? Number(e.target.value) : null })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Date Precision</label>
                  <select
                    value={member.birth_date_precision}
                    onChange={(e) => setMember({ ...member, birth_date_precision: e.target.value })}
                    className="input-field"
                  >
                    <option value="UNKNOWN">Unknown</option>
                    <option value="EXACT">Exact</option>
                    <option value="YEAR">Year Only</option>
                    <option value="CIRCA">Approximate (Circa)</option>
                    <option value="BEFORE">Before Year</option>
                    <option value="AFTER">After Year</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-sm text-stone-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={member.is_living}
                    onChange={(e) => setMember({ ...member, is_living: e.target.checked })}
                  />
                  Living (blocks PUBLIC visibility)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={member.is_minor}
                    onChange={(e) => setMember({ ...member, is_minor: e.target.checked })}
                  />
                  Minor (&lt;18, guardian protected)
                </label>
              </div>

              {!member.is_living && (
                <div className="max-w-xs">
                  <label className="mb-1 block text-xs font-medium text-stone-600">Death Year</label>
                  <input
                    type="number"
                    value={member.death_year ?? ""}
                    onChange={(e) =>
                      setMember({ ...member, death_year: e.target.value ? Number(e.target.value) : null })
                    }
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Calendar Note (e.g., Nakshatra / Thithi / Memorial)
                </label>
                <input
                  value={member.calendar_note}
                  onChange={(e) => setMember({ ...member, calendar_note: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">Occupation</label>
                <input
                  value={member.occupation}
                  onChange={(e) => setMember({ ...member, occupation: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">Biography / Notes</label>
                <textarea
                  rows={4}
                  value={member.biography}
                  onChange={(e) => setMember({ ...member, biography: e.target.value })}
                  className="input-field"
                />
              </div>

              <button type="submit" className="btn-primary">
                <Save className="h-4 w-4" /> Save Changes
              </button>
            </form>

            {/* Multi-script names */}
            <aside className="card h-fit space-y-4 p-5">
              <div className="flex items-center gap-2 font-bold text-stone-900">
                <Globe2 className="h-4 w-4 text-brand-700" /> Alternate & Native Script Names
              </div>
              <p className="text-xs text-stone-500">
                Add Tamil, Hindi, Telugu, maiden names, or nicknames so relatives can find this person in any script.
              </p>
              <div className="space-y-2">
                {(member.names || []).length === 0 ? (
                  <p className="text-xs text-stone-400">No alternate names yet.</p>
                ) : (
                  member.names.map((n) => (
                    <div key={n.id} className="rounded-lg border border-stone-200 p-2.5 text-xs">
                      <p className="font-semibold text-stone-900">{n.full_name}</p>
                      <p className="text-stone-500">{n.lang_code.toUpperCase()} · {n.name_type}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleAddAltName} className="space-y-2.5 border-t border-stone-100 pt-3">
                <input
                  required
                  value={altName}
                  onChange={(e) => setAltName(e.target.value)}
                  placeholder="e.g., சுப்ரமணியன்"
                  className="input-field py-2 text-xs"
                />
                <select value={altLang} onChange={(e) => setAltLang(e.target.value)} className="input-field py-2 text-xs">
                  <option value="ta">Tamil (ta)</option>
                  <option value="hi">Hindi (hi)</option>
                  <option value="en">English (en)</option>
                </select>
                <select value={altType} onChange={(e) => setAltType(e.target.value)} className="input-field py-2 text-xs">
                  <option value="NATIVE_SCRIPT">Native Script</option>
                  <option value="TRANSLITERATION">Transliteration</option>
                  <option value="MAIDEN">Maiden Name</option>
                  <option value="ALIAS">Nickname / Alias</option>
                </select>
                <button type="submit" className="btn-secondary w-full py-2 text-xs">
                  Add Name
                </button>
              </form>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
