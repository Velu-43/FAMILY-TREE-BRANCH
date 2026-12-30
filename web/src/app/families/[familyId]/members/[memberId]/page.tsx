"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Globe2, Save, Shield, Trash2 } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch } from "@/lib/api";

interface MemberName {
  id: string;
  lang_code: string;
  script_code: string;
  name_type: string;
  full_name: string;
}

interface GuardianRow {
  id: string;
  guardian_email_display: string | null;
  guardian_name: string | null;
  relation_label: string;
  is_verified: boolean;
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
  const [guardians, setGuardians] = useState<GuardianRow[]>([]);
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianLabel, setGuardianLabel] = useState("Parent / Legal Guardian");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<MemberDetail>(`/families/${familyId}/members/${memberId}`);
      setMember(data);
      if (data.is_minor) {
        const gList = await apiFetch<GuardianRow[]>(
          `/families/${familyId}/members/${memberId}/guardianships`
        ).catch(() => []);
        setGuardians(Array.isArray(gList) ? gList : []);
      } else {
        setGuardians([]);
      }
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
    <RootsShell activeFamilyId={familyId} maxWidth="max-w-4xl">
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
          <div className="card p-8 text-sm opacity-70">Loading member profile...</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleSave} className="card space-y-4 p-6 lg:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
                    Member Profile
                  </p>
                  <h1 className="font-serif text-2xl font-semibold">{member.display_name}</h1>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#183B2D] px-3 py-1 text-xs font-semibold text-[#DFC48A]">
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
              <div className="flex items-center gap-2 font-serif font-semibold">
                <Globe2 className="h-4 w-4 text-[#C9A45C]" /> Alternate &amp; Native Script Names
              </div>
              <p className="text-xs opacity-70">
                Add Tamil, Hindi, Telugu, maiden names, or nicknames so relatives can find this person in any script.
              </p>
              <div className="space-y-2">
                {(member.names || []).length === 0 ? (
                  <p className="text-xs opacity-60">No alternate names yet.</p>
                ) : (
                  member.names.map((n) => (
                    <div key={n.id} className="rounded-lg border p-2.5 text-xs rr-subtle-rule">
                      <p className="font-semibold">{n.full_name}</p>
                      <p className="opacity-65">{n.lang_code.toUpperCase()} · {n.name_type}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleAddAltName} className="space-y-2.5 border-t pt-3 rr-subtle-rule">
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

              {member.is_minor && (
                <div className="space-y-3 border-t pt-4 rr-subtle-rule">
                  <div className="flex items-center gap-2 font-serif font-semibold">
                    <Shield className="h-4 w-4 text-[#C9A45C]" /> Minor Guardians
                  </div>
                  <p className="text-xs opacity-70">
                    Assign verified adult family members who manage privacy &amp; consent for this minor.
                  </p>
                  <div className="space-y-2">
                    {guardians.length === 0 ? (
                      <p className="text-xs text-stone-400">No guardians assigned yet.</p>
                    ) : (
                      guardians.map((g) => (
                        <div key={g.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/50 p-2.5 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-stone-900">{g.guardian_name || g.guardian_email_display}</p>
                            <p className="truncate text-stone-500">{g.relation_label}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/families/${familyId}/members/${memberId}/guardianships/${g.id}`, {
                                method: "DELETE",
                              });
                              setNotice("Guardian removed.");
                              load();
                            }}
                            className="text-rose-700 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setError("");
                      setNotice("");
                      try {
                        await apiFetch(`/families/${familyId}/members/${memberId}/guardianships`, {
                          method: "POST",
                          body: JSON.stringify({
                            guardian_email: guardianEmail.trim(),
                            relation_label: guardianLabel.trim(),
                          }),
                        });
                        setGuardianEmail("");
                        setNotice("Guardian assigned.");
                        load();
                      } catch (err) {
                        setError(err instanceof ApiError ? err.message : "Could not assign guardian.");
                      }
                    }}
                    className="space-y-2"
                  >
                    <input
                      type="email"
                      required
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      placeholder="Guardian's account email"
                      className="input-field py-2 text-xs"
                    />
                    <input
                      value={guardianLabel}
                      onChange={(e) => setGuardianLabel(e.target.value)}
                      placeholder="Relation (e.g., Mother / Father)"
                      className="input-field py-2 text-xs"
                    />
                    <button type="submit" className="btn-primary w-full py-2 text-xs">
                      Assign Guardian
                    </button>
                  </form>
                </div>
              )}
            </aside>
          </div>
        )}
    </RootsShell>
  );
}
