"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  FileText,
  GitBranch,
  Image as ImageIcon,
  KeyRound,
  Plus,
  Settings,
  Trees,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  FamilyCalendarCard,
  type CalendarEvent,
} from "@/components/roots/FamilyCalendarCard";
import {
  BotanicalSprigSvg,
  CornerLeafDecor,
  GoldenHeritageTreeSvg,
} from "@/components/roots/HeritageArtwork";
import { RootsSidebar } from "@/components/roots/RootsSidebar";
import { RootsTopNav } from "@/components/roots/RootsTopNav";
import {
  TreePreviewCard,
  type PreviewEdge,
  type PreviewNode,
} from "@/components/roots/TreePreviewCard";
import { ApiError, apiFetch } from "@/lib/api";

interface Family {
  id: string;
  name: string;
  origin_region: string;
  member_count: number;
  my_role: string | null;
}

interface DashboardStats {
  total_members: number;
  living_members: number;
  deceased_members: number;
  branches: number;
  relationships: number;
  stories: number;
  upcoming_events: number;
}

interface StoryRow {
  id: string;
  title: string;
  body_markdown: string;
  author_name: string;
  era_year: number | null;
  created_at: string;
}

interface MediaRow {
  id: string;
  media_type: "PHOTO" | "VIDEO" | "DOCUMENT";
}

interface AuditRow {
  id: string;
  action: string;
  actor_email: string | null;
  created_at: string;
}

interface NotificationRow {
  id: string;
  title: string;
  notification_type: string;
  read_at: string | null;
  created_at: string;
}

function formatActionLabel(action: string): string {
  return action
    .replace(/\./g, " · ")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function RootsDashboardPage() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [families, setFamilies] = useState<Family[]>([]);
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [documentCount, setDocumentCount] = useState(0);
  const [treeNodes, setTreeNodes] = useState<PreviewNode[]>([]);
  const [treeEdges, setTreeEdges] = useState<PreviewEdge[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [stories, setStories] = useState<StoryRow[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Preserved Create Family / Accept Invite drawer modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [newOrigin, setNewOrigin] = useState("");
  const [inviteToken, setInviteToken] = useState("");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("rr_theme") : null;
    if (saved === "dark") setDarkMode(true);
  }, []);

  const toggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("rr_theme", next ? "dark" : "light");
      }
      return next;
    });
  };

  const loadFamiliesAndUser = useCallback(async () => {
    try {
      const [me, famList, notifRes] = await Promise.all([
        apiFetch<{ full_name: string; email: string }>("/me"),
        apiFetch<{ results?: Family[] } | Family[]>("/families"),
        apiFetch<{ results?: NotificationRow[] } | NotificationRow[]>("/notifications").catch(
          () => []
        ),
      ]);
      setUserName(me.full_name);
      setUserEmail(me.email);
      const list = Array.isArray(famList) ? famList : famList.results || [];
      setFamilies(list);
      setNotifications(Array.isArray(notifRes) ? notifRes : notifRes.results || []);
      setActiveFamilyId((cur) =>
        cur && list.some((f) => f.id === cur) ? cur : list[0]?.id ?? null
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setError("Could not load your heritage dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadActiveFamilyData = useCallback(async (fid: string) => {
    try {
      const [st, tree, evRes, stRes, mediaRes, auditRes] = await Promise.all([
        apiFetch<DashboardStats>(`/families/${fid}/dashboard-stats`),
        apiFetch<{ nodes: PreviewNode[]; edges: PreviewEdge[] }>(
          `/families/${fid}/tree?up=3&down=3`
        ),
        apiFetch<{ results?: CalendarEvent[] } | CalendarEvent[]>(`/families/${fid}/events`),
        apiFetch<{ results?: StoryRow[] } | StoryRow[]>(`/families/${fid}/stories`),
        apiFetch<{ results?: MediaRow[] } | MediaRow[]>(`/families/${fid}/media`).catch(() => []),
        apiFetch<{ results?: AuditRow[] } | AuditRow[]>(`/families/${fid}/audit-logs`).catch(
          () => []
        ),
      ]);
      setStats(st);
      setTreeNodes(tree.nodes || []);
      setTreeEdges(tree.edges || []);
      setEvents(Array.isArray(evRes) ? evRes : evRes.results || []);
      setStories(Array.isArray(stRes) ? stRes : stRes.results || []);
      const media = Array.isArray(mediaRes) ? mediaRes : mediaRes.results || [];
      setDocumentCount(media.filter((m) => m.media_type === "DOCUMENT").length);
      setAudits(Array.isArray(auditRes) ? auditRes : auditRes.results || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load active family details.");
    }
  }, []);

  useEffect(() => {
    loadFamiliesAndUser();
  }, [loadFamiliesAndUser]);

  useEffect(() => {
    if (activeFamilyId) loadActiveFamilyData(activeFamilyId);
  }, [activeFamilyId, loadActiveFamilyData]);

  const activeFamily = families.find((f) => f.id === activeFamilyId) || null;

  // Build chronological Heritage Timeline from real stories & dated events
  const timelineItems = useMemo(() => {
    const storyItems = stories.map((s) => ({
      id: `story-${s.id}`,
      year: s.era_year ?? new Date(s.created_at).getFullYear(),
      title: s.title,
      subtitle: s.body_markdown.slice(0, 120) + (s.body_markdown.length > 120 ? "…" : ""),
      kind: "Milestone" as const,
    }));
    const eventItems = events.map((ev) => ({
      id: `event-${ev.id}`,
      year: new Date(ev.starts_at).getFullYear(),
      title: ev.title,
      subtitle: ev.venue || "Family Gathering",
      kind: "Event" as const,
    }));
    return [...storyItems, ...eventItems].sort((a, b) => a.year - b.year).slice(0, 8);
  }, [stories, events]);

  const upcomingEvents = useMemo(() => {
    const now = Date.now() - 86400000;
    return events
      .filter((e) => new Date(e.starts_at).getTime() >= now)
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
      .slice(0, 4);
  }, [events]);

  const handleCreateFamily = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const created = await apiFetch<Family>("/families", {
        method: "POST",
        body: JSON.stringify({ name: newFamilyName.trim(), origin_region: newOrigin.trim() }),
      });
      setNewFamilyName("");
      setNewOrigin("");
      setShowCreateModal(false);
      setNotice(`Created heritage house "${created.name}".`);
      await loadFamiliesAndUser();
      setActiveFamilyId(created.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create family.");
    }
  };

  const handleAcceptInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const res = await apiFetch<{ family_id: string; family_name: string }>(
        "/invitations/accept",
        {
          method: "POST",
          body: JSON.stringify({ token: inviteToken.trim() }),
        }
      );
      setInviteToken("");
      setShowInviteModal(false);
      setNotice(`Joined "${res.family_name}".`);
      await loadFamiliesAndUser();
      setActiveFamilyId(res.family_id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid or expired invitation token.");
    }
  };

  const fBase = activeFamilyId ? `/families/${activeFamilyId}` : null;

  return (
    <div
      className={`min-h-screen transition-colors ${darkMode ? "roots-dark" : ""}`}
      style={{ backgroundColor: "var(--rr-bg)", color: "var(--rr-ink)" }}
    >
      <RootsSidebar
        activeFamilyId={activeFamilyId}
        families={families}
        onSelectFamily={(id) => setActiveFamilyId(id)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64">
        <RootsTopNav
          activeFamilyId={activeFamilyId}
          userName={userName}
          userEmail={userEmail}
          darkMode={darkMode}
          onToggleDark={toggleDark}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {notice && (
            <div className="rounded-xl border border-[#183B2D]/20 bg-[#EAE3D3] px-4 py-3 text-sm text-[#183B2D]">
              {notice}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* Hero Section — Deep Forest Green + Golden Heritage Tree */}
          <section className="relative overflow-hidden rounded-3xl border border-[#C9A45C]/30 bg-[#183B2D] px-6 py-8 text-[#F7F0E3] shadow-lg sm:px-10 sm:py-10">
            <CornerLeafDecor className="pointer-events-none absolute left-0 top-0 h-28 w-28 -rotate-90 opacity-60" />
            <CornerLeafDecor className="pointer-events-none absolute bottom-0 left-6 h-24 w-24 opacity-40" />

            <div className="relative z-10 grid items-center gap-8 md:grid-cols-12">
              <div className="space-y-4 md:col-span-7">
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C9A45C]">
                  <span className="h-px w-6 bg-[#C9A45C]" />
                  {activeFamily ? activeFamily.name : "ROOTS & RELICS"}
                </p>
                <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#F7F0E3] sm:text-4xl lg:text-[42px]">
                  Our Family Heritage Lives On
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[#EAE3D3]/85 sm:text-base">
                  A digital home for our family tree, memories and legacy.
                  {activeFamily?.origin_region ? ` Rooted in ${activeFamily.origin_region}.` : ""}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href={fBase ? `${fBase}/tree` : "#create"}
                    onClick={(e) => {
                      if (!fBase) {
                        e.preventDefault();
                        setShowCreateModal(true);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#C9A45C] px-5 py-2.5 text-sm font-semibold text-[#183B2D] shadow-sm transition hover:bg-[#DFC48A]"
                  >
                    <Trees className="h-4 w-4" /> Explore Family Tree
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#C9A45C]/45 bg-[#263B30] px-4 py-2.5 text-sm font-medium text-[#F7F0E3] transition hover:border-[#C9A45C]"
                  >
                    <Plus className="h-4 w-4 text-[#C9A45C]" /> New Family
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#EAE3D3]/25 px-4 py-2.5 text-sm font-medium text-[#EAE3D3] transition hover:border-[#C9A45C]"
                  >
                    <KeyRound className="h-4 w-4 text-[#A4A88B]" /> Join by Invite
                  </button>
                </div>
              </div>

              <div className="flex justify-center md:col-span-5 md:justify-end">
                <div className="w-full max-w-[300px]">
                  <GoldenHeritageTreeSvg />
                </div>
              </div>
            </div>
          </section>

          {/* 4 Real Statistics Cards (Zero AI, Zero Fake Numbers!) */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total Members",
                value: loading ? "—" : stats?.total_members ?? 0,
                sub: stats ? `${stats.living_members} living · ${stats.deceased_members} ancestors` : "No family selected",
                icon: Users,
              },
              {
                label: "Family Branches",
                value: loading ? "—" : stats?.branches ?? 0,
                sub: stats ? `${stats.relationships} recorded links` : "Lineage branches",
                icon: GitBranch,
              },
              {
                label: "Family Events",
                value: loading ? "—" : stats?.upcoming_events ?? 0,
                sub: stats ? `${stats.stories} preserved stories` : "Gatherings & milestones",
                icon: Calendar,
              },
              {
                label: "Documents",
                value: loading ? "—" : documentCount,
                sub: "Archived in private vault",
                icon: FileText,
              },
            ].map(({ label, value, sub, icon: Icon }) => (
              <div
                key={label}
                className="rr-panel group rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-[#C9A45C]"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70">
                    {label}
                  </p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#183B2D] text-[#C9A45C]">
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </div>
                <p className="mt-3 font-serif text-3xl font-semibold tracking-tight">{value}</p>
                <p className="mt-1 text-xs opacity-65">{sub}</p>
              </div>
            ))}
          </section>

          {/* Main Grid + Right Sidebar */}
          {!loading && families.length === 0 ? (
            <section className="rr-panel rounded-3xl p-10 text-center">
              <div className="mx-auto flex justify-center">
                <BotanicalSprigSvg className="h-8 w-32" />
              </div>
              <h2 className="mt-4 font-serif text-2xl font-semibold">
                Begin Your First Heritage House
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm opacity-75">
                Create a private family workspace or join an existing family with an invitation token.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#183B2D] px-5 py-2.5 text-sm font-semibold text-[#F7F0E3]"
                >
                  <Plus className="h-4 w-4 text-[#C9A45C]" /> Create Family Workspace
                </button>
                <button
                  type="button"
                  onClick={() => setShowInviteModal(true)}
                  className="rr-panel-muted rounded-xl px-5 py-2.5 text-sm font-semibold"
                >
                  Accept Invitation
                </button>
              </div>
            </section>
          ) : (
            <div className="grid gap-6 xl:grid-cols-12">
              {/* Main Content Column (8 cols) */}
              <div className="space-y-6 xl:col-span-8">
                {activeFamilyId && (
                  <TreePreviewCard
                    familyId={activeFamilyId}
                    nodes={treeNodes}
                    edges={treeEdges}
                    branchCount={stats?.branches ?? 0}
                  />
                )}

                {/* Heritage Timeline */}
                <section id="timeline" className="rr-panel rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 rr-subtle-rule">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
                        Chronicle
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold">Heritage Timeline</h2>
                    </div>
                    {fBase && (
                      <Link
                        href={fBase}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${
                          darkMode ? "text-[#DFC48A]" : "text-[#183B2D]"
                        }`}
                      >
                        Manage Stories &amp; Events <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>

                  {timelineItems.length === 0 ? (
                    <p className="py-8 text-center text-sm opacity-70">
                      No dated milestones or events yet. Add your first family story to begin the chronicle.
                    </p>
                  ) : (
                    <ol className="relative mt-6 space-y-5 border-l-2 border-[#C9A45C]/45 pl-6">
                      {timelineItems.map((item) => (
                        <li key={item.id} className="relative">
                          <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-[#F7F0E3] bg-[#C9A45C]" />
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#183B2D] px-2 py-0.5 font-serif text-xs font-semibold text-[#DFC48A]">
                              {item.year}
                            </span>
                            <span className="rounded-md bg-[#EAE3D3] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#263B30]">
                              {item.kind}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-serif text-base font-semibold">{item.title}</h3>
                          <p className="mt-0.5 text-xs leading-relaxed opacity-75">{item.subtitle}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>

              {/* Right Sidebar (4 cols) */}
              <div className="space-y-6 xl:col-span-4">
                <FamilyCalendarCard events={events} />

                {/* Upcoming Events */}
                <section id="events" className="rr-panel rounded-2xl p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold">Upcoming Events</h3>
                    {fBase && (
                      <Link href={fBase} className="text-[11px] font-semibold text-[#C9A45C] hover:underline">
                        View all
                      </Link>
                    )}
                  </div>
                  {upcomingEvents.length === 0 ? (
                    <p className="text-xs opacity-65">No upcoming gatherings scheduled.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {upcomingEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-xl border p-3 rr-subtle-rule"
                          style={{ backgroundColor: "var(--rr-bg)" }}
                        >
                          <p className="font-serif text-sm font-semibold">{ev.title}</p>
                          <p className="mt-0.5 text-[11px] opacity-70">
                            {new Date(ev.starts_at).toLocaleDateString()} · {ev.venue || "Venue TBD"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent Activity (Real Audit Logs) */}
                <section className="rr-panel rounded-2xl p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#C9A45C]" />
                    <h3 className="font-serif text-lg font-semibold">Recent Activity</h3>
                  </div>
                  {audits.length === 0 ? (
                    <p className="text-xs opacity-65">No recent activity entries visible for your role.</p>
                  ) : (
                    <ul className="space-y-2.5 text-xs">
                      {audits.slice(0, 5).map((a) => (
                        <li
                          key={a.id}
                          className="flex items-start justify-between gap-2 border-b pb-2 last:border-b-0 last:pb-0 rr-subtle-rule"
                        >
                          <div>
                            <p className="font-semibold">{formatActionLabel(a.action)}</p>
                            <p className="text-[11px] opacity-65">{a.actor_email || "System"}</p>
                          </div>
                          <span className="shrink-0 text-[10px] opacity-55">
                            {new Date(a.created_at).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Family Notifications */}
                <section className="rr-panel rounded-2xl p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#A4A88B]" />
                      <h3 className="font-serif text-lg font-semibold">Notifications</h3>
                    </div>
                    <Link href="/notifications" className="text-[11px] font-semibold text-[#C9A45C] hover:underline">
                      Inbox
                    </Link>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs opacity-65">All caught up.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {notifications.slice(0, 4).map((n) => (
                        <li
                          key={n.id}
                          className={`rounded-xl border p-2.5 rr-subtle-rule ${
                            n.read_at ? "opacity-65" : "border-[#C9A45C]/50"
                          }`}
                          style={{ backgroundColor: "var(--rr-bg)" }}
                        >
                          <p className="font-medium">{n.title}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* Bottom Quick Access Bar */}
          <section className="rr-panel rounded-2xl p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
              Quick Access
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Add Member", href: fBase ? `${fBase}/tree` : "/dashboard", icon: UserPlus },
                { label: "View Tree", href: fBase ? `${fBase}/tree` : "/dashboard", icon: Trees },
                { label: "Upload Document", href: fBase ? `${fBase}/archive` : "/dashboard", icon: Upload },
                { label: "Explore Gallery", href: fBase ? `${fBase}/archive` : "/dashboard", icon: ImageIcon },
                { label: "Manage Events", href: fBase ?? "/dashboard", icon: Calendar },
                { label: "Settings", href: "/settings", icon: Settings },
              ].map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  className="group flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition hover:-translate-y-0.5 hover:border-[#C9A45C]"
                  style={{ backgroundColor: "var(--rr-bg)", borderColor: "var(--rr-border)" }}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183B2D] text-[#C9A45C] transition group-hover:bg-[#263B30]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold">{label}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Heritage Quote Section */}
          <section className="relative overflow-hidden rounded-3xl border border-[#C9A45C]/30 bg-[#183B2D] px-6 py-10 text-center text-[#F7F0E3]">
            <div className="mx-auto flex justify-center">
              <BotanicalSprigSvg className="h-8 w-36" />
            </div>
            <blockquote className="mx-auto mt-4 max-w-2xl font-serif text-xl italic leading-relaxed text-[#F7F0E3] sm:text-2xl">
              &ldquo;A family tree carries the wisdom of its roots, the strength of its trunk,
              and the promise of every new branch.&rdquo;
            </blockquote>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C9A45C]">
              ROOTS &amp; RELICS · Family Tree Management System
            </p>
          </section>
        </main>
      </div>

      {/* Create Family Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#10241B]/60 backdrop-blur-[1px]"
            onClick={() => setShowCreateModal(false)}
            aria-label="Close modal"
          />
          <form
            onSubmit={handleCreateFamily}
            className="rr-panel relative z-10 w-full max-w-md space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Create Family Workspace</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} aria-label="Close">
                <X className="h-5 w-5 opacity-60" />
              </button>
            </div>
            <input
              required
              value={newFamilyName}
              onChange={(e) => setNewFamilyName(e.target.value)}
              placeholder="e.g., Ramanathan Ancestral Family"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none"
              style={{
                backgroundColor: "var(--rr-bg)",
                borderColor: "var(--rr-border)",
                color: "var(--rr-ink)",
              }}
            />
            <input
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value)}
              placeholder="Ancestral village / district (optional)"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none"
              style={{
                backgroundColor: "var(--rr-bg)",
                borderColor: "var(--rr-border)",
                color: "var(--rr-ink)",
              }}
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#183B2D] py-2.5 text-sm font-semibold text-[#F7F0E3] transition hover:bg-[#263B30]"
            >
              Create Heritage House
            </button>
          </form>
        </div>
      )}

      {/* Accept Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#10241B]/60 backdrop-blur-[1px]"
            onClick={() => setShowInviteModal(false)}
            aria-label="Close modal"
          />
          <form
            onSubmit={handleAcceptInvite}
            className="rr-panel relative z-10 w-full max-w-md space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Join Family by Invitation</h2>
              <button type="button" onClick={() => setShowInviteModal(false)} aria-label="Close">
                <X className="h-5 w-5 opacity-60" />
              </button>
            </div>
            <input
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste one-time invitation token"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none"
              style={{
                backgroundColor: "var(--rr-bg)",
                borderColor: "var(--rr-border)",
                color: "var(--rr-ink)",
              }}
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#C9A45C] py-2.5 text-sm font-semibold text-[#183B2D] transition hover:bg-[#DFC48A]"
            >
              Accept Invitation
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
