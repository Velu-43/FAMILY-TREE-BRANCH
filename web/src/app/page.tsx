"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Globe,
  Globe2,
  Lock,
  Network,
  Search,
  ShieldCheck,
  Trees,
  Users,
} from "lucide-react";
import {
  BotanicalSprigSvg,
  CornerLeafDecor,
  GoldenHeritageTreeSvg,
  RootsLogoMark,
} from "@/components/roots/HeritageArtwork";
import { apiFetch } from "@/lib/api";
import { useLocale, type Locale } from "@/lib/i18n";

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
    title: "Interactive Heritage Trees",
    desc: "Zoomable, generation-layered family trees with bounded viewport loading designed to stay fast across large extended lineages.",
  },
  {
    icon: Network,
    title: "Connected Family Houses",
    desc: "Link related families across marriages with mutual admin approval — keeping private notes strictly isolated per house.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-First by Default",
    desc: "Living relatives stay private by default, minors are protected with verified guardian controls, and public search shows deceased ancestors only.",
  },
  {
    icon: Globe2,
    title: "India-First Multilingual",
    desc: "Initials and patronymics without forced surnames, ancestral villages, approximate historical dates, and 6-language support.",
  },
  {
    icon: BookOpen,
    title: "Stories, Events & Archive",
    desc: "Preserve oral histories, chronological milestones, family reunions with RSVPs, and private photo/document vaults with EXIF/GPS stripping.",
  },
  {
    icon: Lock,
    title: "Human-Verified Records",
    desc: "Attach oral history, notebooks, or archival citations to any relationship with admin verification queues and immutable audit logs.",
  },
];

export default function RootsLandingPage() {
  const { locale, setLocale, t } = useLocale();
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
    <div className="min-h-screen bg-[#F7F0E3] text-[#292D29]">
      {/* Heritage Header */}
      <header className="sticky top-0 z-40 border-b border-[#D7CCB4] bg-[#F7F0E3]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <RootsLogoMark className="h-9 w-9 shrink-0" />
            <div>
              <p className="font-serif text-sm font-semibold tracking-[0.1em] text-[#183B2D] sm:text-base">
                ROOTS &amp; RELICS
              </p>
              <p className="hidden text-[10px] tracking-[0.08em] text-[#5B6258] sm:block">
                Family Tree Management System
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <label className="inline-flex items-center gap-1 rounded-xl border border-[#D7CCB4] bg-[#FDF9F1] px-2.5 py-1.5 text-xs font-medium text-[#292D29]">
              <Globe className="h-3.5 w-3.5 text-[#C9A45C]" />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                aria-label="Select Language"
                className="bg-transparent focus:outline-none"
              >
                <option value="en">EN</option>
                <option value="ta">தமிழ்</option>
                <option value="hi">हिन्दी</option>
                <option value="te">తెలుగు</option>
                <option value="ml">മലയാളം</option>
                <option value="kn">ಕನ್ನಡ</option>
              </select>
            </label>
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm font-semibold text-[#183B2D] transition hover:bg-[#EAE3D3]"
            >
              {t("ctaLogin")}
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#183B2D] px-4 py-2 text-sm font-semibold text-[#F7F0E3] shadow-sm transition hover:bg-[#263B30]"
            >
              {t("ctaStart")}
            </Link>
          </div>
        </div>
      </header>

      {/* Deep Forest Green Hero */}
      <section className="relative overflow-hidden border-b border-[#C9A45C]/30 bg-[#183B2D] text-[#F7F0E3]">
        <CornerLeafDecor className="pointer-events-none absolute left-0 top-0 h-36 w-36 -rotate-90 opacity-60" />
        <CornerLeafDecor className="pointer-events-none absolute bottom-0 right-0 h-36 w-36 rotate-180 opacity-45" />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/40 bg-[#263B30] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DFC48A]">
              <Lock className="h-3.5 w-3.5 text-[#C9A45C]" />
              Private Digital Heritage Platform
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-[#F7F0E3] sm:text-5xl lg:text-6xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#EAE3D3]/85 sm:text-lg">
              {t("heroSubtitle")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#C9A45C] px-6 py-3 text-sm font-semibold text-[#183B2D] shadow-md transition hover:bg-[#DFC48A]"
              >
                <Trees className="h-4 w-4" />
                {t("ctaStart")}
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-[#C9A45C]/45 bg-[#263B30] px-6 py-3 text-sm font-semibold text-[#F7F0E3] transition hover:border-[#C9A45C]"
              >
                <Users className="h-4 w-4 text-[#C9A45C]" />
                {t("ctaLogin")}
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="w-full max-w-[360px]">
              <GoldenHeritageTreeSvg />
            </div>
          </div>
        </div>
      </section>

      {/* Public Deceased Ancestor Search */}
      <section className="mx-auto -mt-8 max-w-4xl px-4 sm:px-6">
        <div className="relative rounded-3xl border border-[#D7CCB4] bg-[#FDF9F1] p-6 shadow-md sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
            Public Archive
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#183B2D]">
            {t("publicSearchTitle")}
          </h2>
          <p className="mt-1 text-xs text-[#5B6258]">{t("livingPrivateNote")}</p>
          <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5B6258]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("publicSearchPlaceholder")}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] py-2.5 pl-10 pr-4 text-sm text-[#292D29] placeholder:text-[#5B6258]/70 focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#183B2D] px-6 py-2.5 text-sm font-semibold text-[#F7F0E3] transition hover:bg-[#263B30] disabled:opacity-50"
            >
              {loading ? "Searching..." : t("searchBtn")}
            </button>
          </form>

          {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
          {results && (
            <div className="mt-5 divide-y divide-[#EAE3D3] rounded-2xl border border-[#D7CCB4] bg-[#F7F0E3]/60">
              {results.length === 0 ? (
                <p className="p-4 text-sm text-[#5B6258]">
                  No published deceased ancestors matched &ldquo;{query}&rdquo;.
                </p>
              ) : (
                results.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-serif font-semibold text-[#183B2D]">{r.display_name}</p>
                      <p className="text-xs text-[#5B6258]">
                        {r.birth_year ?? "?"} – {r.death_year ?? "?"}
                        {r.native_place_name ? ` · ${r.native_place_name}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#C9A45C]/40 bg-[#EAE3D3] px-2.5 py-1 text-[11px] font-semibold text-[#263B30]">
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
          <div className="mx-auto mb-3 flex justify-center">
            <BotanicalSprigSvg className="h-7 w-32" />
          </div>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#183B2D]">
            Crafted for Multi-Generational Families
          </h2>
          <p className="mt-3 text-sm text-[#5B6258] sm:text-base">
            Every record is verified by your family — no automated guesswork, no ads, and strict privacy for the living.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-[#D7CCB4] bg-[#FDF9F1] p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#C9A45C]"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#183B2D] text-[#C9A45C]">
                <Icon className="h-5 w-5" strokeWidth={1.7} />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#183B2D]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6258]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Heritage Footer */}
      <footer className="border-t border-[#C9A45C]/25 bg-[#183B2D] py-10 text-center text-xs text-[#EAE3D3]/80">
        <div className="mx-auto flex justify-center">
          <RootsLogoMark className="mb-3 h-9 w-9" />
        </div>
        <p className="font-serif text-sm tracking-[0.12em] text-[#F7F0E3]">ROOTS &amp; RELICS</p>
        <p className="mt-1">
          Family Tree Management System · Do not upload government IDs (Aadhaar, PAN, Passport).
        </p>
        <div className="mt-3 flex items-center justify-center gap-4">
          <Link href="/privacy" className="font-medium text-[#DFC48A] hover:underline">
            Privacy Policy &amp; DPDP Notice
          </Link>
          <span>·</span>
          <Link href="/terms" className="font-medium text-[#DFC48A] hover:underline">
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
}
