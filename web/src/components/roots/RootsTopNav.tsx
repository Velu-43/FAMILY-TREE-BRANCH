"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
} from "lucide-react";
import { apiFetch, clearSessionTokens } from "@/lib/api";
import { useLocale, type Locale } from "@/lib/i18n";

export function RootsTopNav({
  activeFamilyId,
  userName,
  userEmail,
  darkMode,
  onToggleDark,
  onOpenMobileMenu,
}: {
  activeFamilyId: string | null;
  userName: string;
  userEmail: string;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenMobileMenu: () => void;
}) {
  const { locale, setLocale } = useLocale();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!activeFamilyId) return;
    router.push(
      q ? `/families/${activeFamilyId}/search?q=${encodeURIComponent(q)}` : `/families/${activeFamilyId}/search`
    );
  };

  const handleLogout = async () => {
    try {
      const refresh =
        typeof window !== "undefined" ? sessionStorage.getItem("ftb_refresh") : null;
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh }),
      });
    } catch {
      // Clear local tokens regardless
    }
    clearSessionTokens();
    router.push("/login");
  };

  const initials = (userName || userEmail || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <header
      className="sticky top-0 z-20 border-b backdrop-blur-sm"
      style={{
        backgroundColor: "color-mix(in srgb, var(--rr-surface) 92%, transparent)",
        borderColor: "var(--rr-border)",
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-xl border p-2 transition hover:opacity-80 lg:hidden"
            style={{ borderColor: "var(--rr-border)", color: "var(--rr-ink)" }}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <form onSubmit={handleSearch} className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--rr-ink-muted)" }}
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search family members by name or script..."
              className="w-full rounded-xl border py-2 pl-10 pr-4 text-sm transition focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
              style={{
                backgroundColor: "var(--rr-bg)",
                borderColor: "var(--rr-border)",
                color: "var(--rr-ink)",
              }}
            />
          </form>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* 6-Language Selector */}
          <label
            className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium"
            style={{
              borderColor: "var(--rr-border)",
              backgroundColor: "var(--rr-bg)",
              color: "var(--rr-ink)",
            }}
          >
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

          {/* Light / Dark Heritage Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle Light or Dark mode"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border transition hover:border-[#C9A45C]"
            style={{
              borderColor: "var(--rr-border)",
              backgroundColor: "var(--rr-bg)",
              color: "var(--rr-ink)",
            }}
          >
            {darkMode ? (
              <Sun className="h-4 w-4 text-[#DFC48A]" />
            ) : (
              <Moon className="h-4 w-4 text-[#183B2D]" />
            )}
          </button>

          {/* User Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl border px-2 py-1.5 transition hover:border-[#C9A45C]"
              style={{
                borderColor: "var(--rr-border)",
                backgroundColor: "var(--rr-bg)",
                color: "var(--rr-ink)",
              }}
              aria-expanded={profileOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#183B2D] text-[11px] font-semibold text-[#DFC48A]">
                {initials}
              </span>
              <span className="hidden max-w-[120px] truncate text-xs font-semibold sm:inline">
                {userName || "Member"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-10 cursor-default"
                  onClick={() => setProfileOpen(false)}
                  aria-label="Close profile menu"
                />
                <div
                  className="rr-panel absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-2xl p-2"
                >
                  <div className="border-b px-3 py-2.5 rr-subtle-rule">
                    <p className="truncate font-serif text-sm font-semibold">{userName}</p>
                    <p className="truncate text-xs opacity-70">{userEmail}</p>
                  </div>
                  <div className="mt-1 space-y-0.5 text-xs">
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-[#EAE3D3]/60"
                    >
                      <Settings className="h-4 w-4 text-[#C9A45C]" /> Account Settings
                    </Link>
                    <Link
                      href="/privacy"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-[#EAE3D3]/60"
                    >
                      <Shield className="h-4 w-4 text-[#A4A88B]" /> Privacy &amp; DPDP Notice
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-rose-700 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
