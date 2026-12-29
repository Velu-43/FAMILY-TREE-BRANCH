"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Globe, LogOut, Settings, Trees } from "lucide-react";
import { apiFetch, clearSessionTokens } from "@/lib/api";
import { useLocale, type Locale } from "@/lib/i18n";

export function Navbar({ authenticated = false }: { authenticated?: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const refresh =
        typeof window !== "undefined" ? sessionStorage.getItem("ftb_refresh") : null;
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh }),
      });
    } catch {
      // Clear local session regardless
    }
    clearSessionTokens();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href={authenticated ? "/dashboard" : "/"} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <Trees className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold tracking-tight text-stone-900 sm:text-base">
            {t("brand")}
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <label className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-xs font-medium text-stone-700">
            <Globe className="h-3.5 w-3.5" />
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

          {authenticated ? (
            <>
              <Link
                href="/dashboard"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 sm:inline-flex"
              >
                {t("navDashboard")}
              </Link>
              <Link
                href="/notifications"
                className="inline-flex items-center rounded-lg px-2 py-1.5 text-stone-700 hover:bg-stone-100"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
              </Link>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">{t("navSettings")}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t("navLogout")}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                {t("ctaLogin")}
              </Link>
              <Link href="/register" className="btn-primary px-3.5 py-2">
                {t("ctaStart")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
