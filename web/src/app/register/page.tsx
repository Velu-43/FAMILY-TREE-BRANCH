"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoldenHeritageTreeSvg, RootsLogoMark } from "@/components/roots/HeritageArtwork";
import { ApiError, apiFetch, setSessionTokens } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [locale, setLocale] = useState("en");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const data = await apiFetch<{ access: string; refresh: string }>(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            full_name: fullName,
            email,
            password,
            preferred_locale: locale,
            privacy_consent: consent,
          }),
        },
        false
      );
      setSessionTokens(data.access, data.refresh);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        const extra = Object.entries(err.details)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
          .join(" | ");
        setError(extra || err.message);
      } else {
        setError("Could not register. Please check the API server.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F7F0E3] text-[#292D29] lg:grid-cols-2">
      {/* Left Heritage Panel */}
      <aside className="hidden flex-col justify-between bg-[#183B2D] p-10 text-[#F7F0E3] lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-hidden">
        <Link href="/" className="flex items-center gap-3">
          <RootsLogoMark className="h-10 w-10" />
          <div>
            <p className="font-serif text-lg font-semibold tracking-[0.1em]">ROOTS &amp; RELICS</p>
            <p className="text-[11px] tracking-[0.06em] text-[#C9A45C]">
              Family Tree Management System
            </p>
          </div>
        </Link>
        <div className="mx-auto w-full max-w-xs">
          <GoldenHeritageTreeSvg />
        </div>
        <p className="pl-10 text-xs leading-relaxed text-[#A4A88B]">
          Living relatives and minors are protected privately by default, aligned with the India DPDP Act 2023.
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-3xl border border-[#D7CCB4] bg-[#FDF9F1] p-8 shadow-sm">
          <Link href="/" className="mb-6 flex items-center gap-2.5 lg:hidden">
            <RootsLogoMark className="h-9 w-9" />
            <span className="font-serif text-base font-semibold tracking-[0.08em] text-[#183B2D]">
              ROOTS &amp; RELICS
            </span>
          </Link>

          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
            Begin Your Chronicle
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#183B2D]">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-[#5B6258]">
            Your living family details stay private by default.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6258]">
                Full Name
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
                placeholder="e.g., S. Ramanathan"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6258]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6258]">
                Password (min 10 characters)
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6258]">
                Preferred Language
              </label>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="ml">മലയാളം (Malayalam)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>
            <label className="flex items-start gap-2.5 rounded-xl border border-[#D7CCB4] bg-[#EAE3D3]/60 p-3 text-xs text-[#292D29]">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded border-[#A4A88B] text-[#183B2D] focus:ring-[#C9A45C]"
              />
              <span>
                I accept the{" "}
                <Link href="/privacy" className="font-semibold text-[#183B2D] hover:underline">
                  Privacy Notice
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="font-semibold text-[#183B2D] hover:underline">
                  Terms
                </Link>{" "}
                and consent to storing my account details (aligned with India DPDP Act 2023).
              </span>
            </label>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#183B2D] py-2.5 text-sm font-semibold text-[#F7F0E3] transition hover:bg-[#263B30] disabled:opacity-50"
            >
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5B6258]">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#183B2D] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
