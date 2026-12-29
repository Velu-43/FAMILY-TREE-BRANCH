"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Globe2,
  Lock,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
  Trees,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { useLocale } from "@/lib/i18n";

interface PublicAncestor {
  id: string;
  display_name: string;
  gender: string;
  birth_year: number | null;
  death_year: number | null;
  native_place_name: string | null;
}

const FEATURES = [
  {
    icon: Trees,
    title: "Interactive Family Trees",
    desc: "Zoomable, generation-layered graphs with bounded viewport loading designed to stay fast even in 50,000+ member networks.",
  },
  {
    icon: Network,
    title: "Connected Family Networks",
    desc: "One person can participate in multiple families across marriages without creating cluttered duplicate profiles.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-First by Default",
    desc: "Living relatives are private by default, minors require guardian controls, and private notes stay isolated per family.",
  },
  {
    icon: Globe2,
    title: "India-First Multilingual",
    desc: "Initials and patronymics without forced surnames, ancestral villages, approximate historical dates, and native script search.",
  },
  {
    icon: BookOpen,
    title: "Stories, Events & Archive",
    desc: "Preserve oral histories, family reunions with RSVPs, and encrypted S3-backed photo archives with automatic GPS EXIF stripping.",
  },
  {
    icon: Sparkles,
    title: "Human-Approved AI Suggestions",
    desc: "Smart duplicate detection flags likely matches with confidence reasons — never auto-approving or silently merging.",
  },
];

export default function LandingPage() {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicAncestor[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{ count: number; results: PublicAncestor[] }>(
        `/public/search?q=${encodeURIComponent(query.trim())}`,
        {},
        false
      );
      setResults(data.results);
    } catch {
      setError("Could not reach the search API. Make sure the backend server is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-stone-200 bg-gradient-to-br from-brand-950 via-brand-900 to-stone-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-200">
              <Lock className="h-3.5 w-3.5" />
              {t("tagline")}
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-emerald-50/85">
              {t("heroSubtitle")}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg transition hover:bg-amber-300"
              >
                <Trees className="h-4 w-4" />
                {t("ctaStart")}
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Users className="h-4 w-4" />
                {t("ctaLogin")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Public Deceased Ancestor Search */}
      <section className="mx-auto -mt-8 max-w-4xl px-4 sm:px-6">
        <div className="card p-6 shadow-md sm:p-8">
          <h2 className="text-lg font-bold text-stone-900">{t("publicSearchTitle")}</h2>
          <p className="mt-1 text-xs text-stone-500">{t("livingPrivateNote")}</p>
          <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("publicSearchPlaceholder")}
                className="input-field pl-10"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary px-6">
              {loading ? "Searching..." : t("searchBtn")}
            </button>
          </form>

          {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
          {results && (
            <div className="mt-5 divide-y divide-stone-100 rounded-xl border border-stone-200">
              {results.length === 0 ? (
                <p className="p-4 text-sm text-stone-500">
                  No published deceased ancestors matched &ldquo;{query}&rdquo;.
                </p>
              ) : (
                results.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-semibold text-stone-900">{r.display_name}</p>
                      <p className="text-xs text-stone-500">
                        {r.birth_year ?? "?"} – {r.death_year ?? "?"}
                        {r.native_place_name ? ` · ${r.native_place_name}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                      Public Ancestor
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-stone-900">
            Designed for Real Multi-Generational Families
          </h2>
          <p className="mt-3 text-stone-600">
            Built with a modular Django + PostgreSQL core, Next.js web app, and strict privacy guardrails.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6 transition hover:border-brand-300 hover:shadow-md">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-stone-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-white py-8 text-center text-xs text-stone-500">
        <p>FAMILY TREE BRANCH · Privacy-first genealogy platform · Do not upload government IDs (Aadhaar, PAN, Passport).</p>
        <div className="mt-2 flex items-center justify-center gap-4">
          <Link href="/privacy" className="font-medium text-stone-600 hover:text-brand-700 hover:underline">
            Privacy Policy &amp; DPDP Notice
          </Link>
          <span>·</span>
          <Link href="/terms" className="font-medium text-stone-600 hover:text-brand-700 hover:underline">
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
}
