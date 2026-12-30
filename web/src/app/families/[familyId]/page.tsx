"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Download, Sparkles, Trees } from "lucide-react";
import { FamilyAdminExtras } from "@/components/FamilyAdminExtras";
import { Navbar } from "@/components/Navbar";
import { API_BASE, ApiError, apiFetch } from "@/lib/api";

type Tab = "overview" | "members" | "stories" | "events" | "admin";

interface Stats {
  total_members: number;
  living_members: number;
  deceased_members: number;
  branches: number;
  relationships: number;
  stories: number;
  upcoming_events: number;
  pending_ai_suggestions: number;
}

interface Member {
  id: string;
  display_name: string;
  is_living: boolean;
  is_minor: boolean;
  birth_year: number | null;
  death_year: number | null;
  default_visibility: string;
}

interface Story {
  id: string;
  title: string;
  body_markdown: string;
  author_name: string;
  era_year: number | null;
}

interface FamilyEvent {
  id: string;
  title: string;
  event_type: string;
  starts_at: string;
  venue: string;
  going_count: number;
}

interface AISuggestion {
  id: string;
  source_name: string;
  candidate_name: string;
  confidence_score: string;
  explanation: { reasons?: string[] };
  status: string;
}

export default function FamilyDashboardPage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [familyName, setFamilyName] = useState("Family Workspace");
  const [stats, setStats] = useState<Stats | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [inviteToken, setInviteToken] = useState("");
  const [storyTitle, setStoryTitle] = useState("");
  const [storyBody, setStoryBody] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventVenue, setEventVenue] = useState("");
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [editStoryTitle, setEditStoryTitle] = useState("");
  const [editStoryBody, setEditStoryBody] = useState("");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editEventTitle, setEditEventTitle] = useState("");
  const [editEventVenue, setEditEventVenue] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [filterLiving, setFilterLiving] = useState("");
  const [filterDecade, setFilterDecade] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [gedcomText, setGedcomText] = useState("");
  const [gedcomPreview, setGedcomPreview] = useState<{
    individuals_count: number;
    relationships_count: number;
    duplicate_warnings: number;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const memberParams = new URLSearchParams();
      if (searchQ) memberParams.set("q", searchQ);
      if (filterLiving) memberParams.set("is_living", filterLiving);
      if (filterDecade) memberParams.set("birth_decade", filterDecade);
      if (filterBranch) memberParams.set("branch_id", filterBranch);
      const [fam, st, mem, br] = await Promise.all([
        apiFetch<{ name: string }>(`/families/${familyId}`),
        apiFetch<Stats>(`/families/${familyId}/dashboard-stats`),
        apiFetch<{ results: Member[] }>(`/families/${familyId}/members?${memberParams.toString()}`),
        apiFetch<{ id: string; name: string }[] | { results?: { id: string; name: string }[] }>(
          `/families/${familyId}/branches`
        ),
      ]);
      setFamilyName(fam.name);
      setStats(st);
      setMembers(mem.results || []);
      setBranches(Array.isArray(br) ? br : br.results || []);

      const [stList, evList] = await Promise.all([
        apiFetch<{ results?: Story[] } | Story[]>(`/families/${familyId}/stories`),
        apiFetch<{ results?: FamilyEvent[] } | FamilyEvent[]>(`/families/${familyId}/events`),
      ]);
      setStories(Array.isArray(stList) ? stList : stList.results || []);
      setEvents(Array.isArray(evList) ? evList : evList.results || []);

      try {
        const ai = await apiFetch<AISuggestion[]>(`/families/${familyId}/ai-suggestions`);
        setSuggestions(ai);
      } catch {
        // Non-admins cannot view AI review queue
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Failed to load family.");
    }
  }, [familyId, router, searchQ, filterLiving, filterDecade, filterBranch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateStory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/families/${familyId}/stories`, {
        method: "POST",
        body: JSON.stringify({ title: storyTitle, body_markdown: storyBody }),
      });
      setStoryTitle("");
      setStoryBody("");
      setNotice("Story saved to family archive.");
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save story.");
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/families/${familyId}/events`, {
        method: "POST",
        body: JSON.stringify({ title: eventTitle, starts_at: new Date(eventDate).toISOString(), venue: eventVenue }),
      });
      setEventTitle("");
      setEventDate("");
      setEventVenue("");
      setNotice("Event created.");
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create event.");
    }
  };

  const handleGenerateInvite = async () => {
    try {
      const res = await apiFetch<{ invite_token: string }>(`/families/${familyId}/invitations`, {
        method: "POST",
        body: JSON.stringify({ role_input: "VIEWER" }),
      });
      setInviteToken(res.invite_token);
      setNotice("One-time invite token generated (shown once only).");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Only admins can create invites.");
    }
  };

  const handleAIScan = async () => {
    try {
      const res = await apiFetch<{ created_count: number }>(`/families/${familyId}/ai-suggestions`, { method: "POST" });
      setNotice(`Scan finished: ${res.created_count} new suggestion(s) queued for human review.`);
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Only admins can run AI scans.");
    }
  };

  const handleAIDecision = async (id: string, decision: "approve" | "dismiss") => {
    try {
      await apiFetch(`/families/${familyId}/ai-suggestions/${id}/${decision}`, { method: "POST" });
      setNotice(`Suggestion ${decision}d.`);
      loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update suggestion.");
    }
  };

  const handleExport = async (format: "JSON" | "GEDCOM" | "CSV") => {
    try {
      const token = typeof window !== "undefined" ? sessionStorage.getItem("ftb_access") : null;
      const resp = await fetch(`${API_BASE}/families/${familyId}/exports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ format }),
        credentials: "include",
      });
      if (!resp.ok) throw new Error("Export failed");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const ext = format === "GEDCOM" ? "ged" : format === "CSV" ? "csv" : "json";
      a.download = `family-tree-export.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Export failed. Only admins or owners can export family data.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-stone-900">{familyName}</h1>
            <p className="text-sm text-stone-500">Family workspace, archive, and privacy controls</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/families/${familyId}/search`} className="btn-secondary">
              Search
            </Link>
            <Link href={`/families/${familyId}/relationships`} className="btn-secondary">
              Evidence &amp; History
            </Link>
            <Link href={`/families/${familyId}/archive`} className="btn-secondary">
              Media Archive
            </Link>
            <Link href={`/families/${familyId}/network`} className="btn-secondary">
              Connected Networks
            </Link>
            <Link href={`/families/${familyId}/tree`} className="btn-primary">
              <Trees className="h-4 w-4" /> Open Interactive Tree
            </Link>
          </div>
        </div>

        {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="mb-6 flex flex-wrap gap-2 border-b border-stone-200 pb-3">
          {(["overview", "members", "stories", "events", "admin"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
                tab === t ? "bg-brand-700 text-white" : "text-stone-600 hover:bg-stone-200/70"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "overview" && stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Total Members", stats.total_members],
              ["Living (Private)", stats.living_members],
              ["Deceased Ancestors", stats.deceased_members],
              ["Relationships", stats.relationships],
              ["Branches", stats.branches],
              ["Stories", stats.stories],
              ["Events", stats.upcoming_events],
              ["AI Pending Review", stats.pending_ai_suggestions],
            ].map(([label, val]) => (
              <div key={String(label)} className="card p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
                <p className="mt-2 text-3xl font-bold text-stone-900">{val}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "members" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search members (Tamil / Hindi / English names)..."
                className="input-field max-w-sm flex-1"
              />
              <select
                value={filterLiving}
                onChange={(e) => setFilterLiving(e.target.value)}
                className="input-field w-40 text-sm"
              >
                <option value="">All Status</option>
                <option value="true">Living</option>
                <option value="false">Deceased</option>
              </select>
              <select
                value={filterDecade}
                onChange={(e) => setFilterDecade(e.target.value)}
                className="input-field w-40 text-sm"
              >
                <option value="">Any Decade</option>
                {[1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((d) => (
                  <option key={d} value={String(d)}>{d}s</option>
                ))}
              </select>
              <select
                value={filterBranch}
                onChange={(e) => setFilterBranch(e.target.value)}
                className="input-field w-44 text-sm"
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="card divide-y divide-stone-100">
              {members.map((m) => (
                <Link
                  key={m.id}
                  href={`/families/${familyId}/members/${m.id}`}
                  className="flex items-center justify-between p-4 transition hover:bg-stone-50"
                >
                  <div>
                    <p className="font-semibold text-stone-900">{m.display_name}</p>
                    <p className="text-xs text-stone-500">
                      {m.birth_year ?? "?"}{!m.is_living ? ` – ${m.death_year ?? "?"}` : ""} ·{" "}
                      {m.is_minor ? "Minor" : m.is_living ? "Living" : "Deceased"}
                    </p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                    {m.default_visibility}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {tab === "stories" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {stories.map((s) => (
                <article key={s.id} className="card p-6">
                  {editingStoryId === s.id ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await apiFetch(`/families/${familyId}/stories/${s.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ title: editStoryTitle, body_markdown: editStoryBody }),
                          });
                          setEditingStoryId(null);
                          setNotice("Story updated.");
                          loadAll();
                        } catch (err) {
                          setError(err instanceof ApiError ? err.message : "Could not update story.");
                        }
                      }}
                      className="space-y-3"
                    >
                      <input
                        required
                        value={editStoryTitle}
                        onChange={(e) => setEditStoryTitle(e.target.value)}
                        className="input-field"
                      />
                      <textarea
                        required
                        rows={4}
                        value={editStoryBody}
                        onChange={(e) => setEditStoryBody(e.target.value)}
                        className="input-field"
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="btn-primary py-1.5 text-xs">Save</button>
                        <button type="button" onClick={() => setEditingStoryId(null)} className="btn-secondary py-1.5 text-xs">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-stone-900">{s.title}</h3>
                          <p className="text-xs text-stone-500">By {s.author_name}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStoryId(s.id);
                              setEditStoryTitle(s.title);
                              setEditStoryBody(s.body_markdown);
                            }}
                            className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm("Remove this story from the archive?")) return;
                              try {
                                await apiFetch(`/families/${familyId}/stories/${s.id}`, { method: "DELETE" });
                                setNotice("Story removed.");
                                loadAll();
                              } catch (err) {
                                setError(err instanceof ApiError ? err.message : "Could not delete story.");
                              }
                            }}
                            className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{s.body_markdown}</p>
                    </>
                  )}
                </article>
              ))}
            </div>
            <form onSubmit={handleCreateStory} className="card h-fit space-y-3 p-5">
              <h3 className="font-bold text-stone-900">Share a Family Story</h3>
              <input required value={storyTitle} onChange={(e) => setStoryTitle(e.target.value)} placeholder="Story title" className="input-field" />
              <textarea required rows={5} value={storyBody} onChange={(e) => setStoryBody(e.target.value)} placeholder="Write the memory or history..." className="input-field" />
              <button type="submit" className="btn-primary w-full">Publish Story</button>
            </form>
          </div>
        )}

        {tab === "events" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {events.map((ev) => (
                <div key={ev.id} className="card p-5">
                  {editingEventId === ev.id ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await apiFetch(`/families/${familyId}/events/${ev.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ title: editEventTitle, venue: editEventVenue }),
                          });
                          setEditingEventId(null);
                          setNotice("Event updated.");
                          loadAll();
                        } catch (err) {
                          setError(err instanceof ApiError ? err.message : "Could not update event.");
                        }
                      }}
                      className="space-y-2.5"
                    >
                      <input
                        required
                        value={editEventTitle}
                        onChange={(e) => setEditEventTitle(e.target.value)}
                        className="input-field py-2 text-sm"
                      />
                      <input
                        value={editEventVenue}
                        onChange={(e) => setEditEventVenue(e.target.value)}
                        placeholder="Venue / City"
                        className="input-field py-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="btn-primary py-1.5 text-xs">Save</button>
                        <button type="button" onClick={() => setEditingEventId(null)} className="btn-secondary py-1.5 text-xs">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-stone-900">{ev.title}</h3>
                        <p className="text-xs text-stone-500">{new Date(ev.starts_at).toLocaleString()} · {ev.venue || "TBD"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/families/${familyId}/events/${ev.id}/rsvp`, {
                              method: "POST",
                              body: JSON.stringify({ response: "GOING" }),
                            });
                            loadAll();
                          }}
                          className="btn-secondary text-xs"
                        >
                          RSVP Going ({ev.going_count})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(ev.id);
                            setEditEventTitle(ev.title);
                            setEditEventVenue(ev.venue);
                          }}
                          className="rounded-lg border border-stone-200 px-2.5 py-2 text-xs text-stone-700 hover:bg-stone-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm("Delete this event?")) return;
                            try {
                              await apiFetch(`/families/${familyId}/events/${ev.id}`, { method: "DELETE" });
                              setNotice("Event removed.");
                              loadAll();
                            } catch (err) {
                              setError(err instanceof ApiError ? err.message : "Could not delete event.");
                            }
                          }}
                          className="rounded-lg border border-stone-200 px-2.5 py-2 text-xs text-rose-700 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={handleCreateEvent} className="card h-fit space-y-3 p-5">
              <h3 className="font-bold text-stone-900">Plan Reunion / Event</h3>
              <input required value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Event title" className="input-field" />
              <input required type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="input-field" />
              <input value={eventVenue} onChange={(e) => setEventVenue(e.target.value)} placeholder="Venue / City" className="input-field" />
              <button type="submit" className="btn-primary w-full">Create Event</button>
            </form>
          </div>
        )}

        {tab === "admin" && (
          <>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card space-y-4 p-6">
              <h2 className="font-bold text-stone-900">Invitations & Data Exports</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleGenerateInvite} className="btn-primary text-xs">
                  Generate Invite Token
                </button>
                <button type="button" onClick={() => handleExport("GEDCOM")} className="btn-secondary text-xs">
                  <Download className="h-4 w-4" /> Export GEDCOM
                </button>
                <button type="button" onClick={() => handleExport("JSON")} className="btn-secondary text-xs">
                  <Download className="h-4 w-4" /> Export JSON
                </button>
                <button type="button" onClick={() => handleExport("CSV")} className="btn-secondary text-xs">
                  <Download className="h-4 w-4" /> Export CSV
                </button>
              </div>
              {inviteToken && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">Copy now — shown once only:</p>
                  <code className="mt-1 block break-all font-mono">{inviteToken}</code>
                </div>
              )}

              <div className="space-y-2 border-t border-stone-100 pt-4">
                <h3 className="text-sm font-bold text-stone-900">Import GEDCOM (Dry-Run Preview First)</h3>
                <textarea
                  rows={4}
                  value={gedcomText}
                  onChange={(e) => {
                    setGedcomText(e.target.value);
                    setGedcomPreview(null);
                  }}
                  placeholder="Paste GEDCOM 5.5.1 content here (0 HEAD ... 0 TRLR)"
                  className="input-field font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setError("");
                      try {
                        const prev = await apiFetch<{
                          individuals_count: number;
                          relationships_count: number;
                          duplicate_warnings: number;
                        }>(`/families/${familyId}/imports/preview`, {
                          method: "POST",
                          body: JSON.stringify({ gedcom_text: gedcomText }),
                        });
                        setGedcomPreview(prev);
                      } catch (err) {
                        setError(err instanceof ApiError ? err.message : "Preview failed.");
                      }
                    }}
                    className="btn-secondary text-xs"
                  >
                    Preview Import
                  </button>
                  {gedcomPreview && (
                    <button
                      type="button"
                      onClick={async () => {
                        setError("");
                        try {
                          const res = await apiFetch<{
                            imported_members: number;
                            imported_relationships: number;
                          }>(`/families/${familyId}/imports/commit`, {
                            method: "POST",
                            body: JSON.stringify({ gedcom_text: gedcomText }),
                          });
                          setNotice(
                            `Imported ${res.imported_members} member(s) and ${res.imported_relationships} relationship(s) as FAMILY_ONLY.`
                          );
                          setGedcomText("");
                          setGedcomPreview(null);
                          loadAll();
                        } catch (err) {
                          setError(err instanceof ApiError ? err.message : "Import commit failed.");
                        }
                      }}
                      className="btn-primary text-xs"
                    >
                      Commit Import
                    </button>
                  )}
                </div>
                {gedcomPreview && (
                  <p className="rounded-lg bg-brand-50 p-2.5 text-xs text-brand-900">
                    Found <strong>{gedcomPreview.individuals_count}</strong> individual(s),{" "}
                    <strong>{gedcomPreview.relationships_count}</strong> relationship(s), and{" "}
                    <strong>{gedcomPreview.duplicate_warnings}</strong> possible duplicate warning(s).
                  </p>
                )}
              </div>
            </div>

            <div className="card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold text-stone-900">
                  <Sparkles className="h-4 w-4 text-heritage-600" /> AI Duplicate Suggestions
                </h2>
                <button type="button" onClick={handleAIScan} className="btn-secondary text-xs">
                  Run Scan
                </button>
              </div>
              <p className="text-xs text-stone-500">
                AI never merges profiles automatically. A family admin must approve or dismiss every suggestion.
              </p>
              <div className="space-y-3">
                {suggestions.length === 0 ? (
                  <p className="text-xs text-stone-500">No duplicate suggestions queued.</p>
                ) : (
                  suggestions.map((s) => (
                    <div key={s.id} className="rounded-xl border border-stone-200 p-3 text-xs">
                      <p className="font-semibold text-stone-900">
                        {s.source_name} ↔ {s.candidate_name} ({Math.round(Number(s.confidence_score) * 100)}%)
                      </p>
                      <p className="mt-1 text-stone-500">{s.explanation?.reasons?.join(" · ")}</p>
                      {s.status === "PENDING" ? (
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => handleAIDecision(s.id, "approve")} className="btn-primary px-3 py-1 text-xs">
                            Approve Merge
                          </button>
                          <button type="button" onClick={() => handleAIDecision(s.id, "dismiss")} className="btn-secondary px-3 py-1 text-xs">
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <span className="mt-2 inline-block rounded bg-stone-100 px-2 py-0.5 font-medium">{s.status}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          <FamilyAdminExtras familyId={familyId} />
          </>
        )}
      </main>
    </div>
  );
}
