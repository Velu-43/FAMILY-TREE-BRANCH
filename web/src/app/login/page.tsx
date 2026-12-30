"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoldenHeritageTreeSvg, RootsLogoMark } from "@/components/roots/HeritageArtwork";
import { ApiError, apiFetch, setSessionTokens } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const data = await apiFetch<{ access: string; refresh: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password, device_label: "Web Browser" }),
        },
        false
      );
      setSessionTokens(data.access, data.refresh);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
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
        <blockquote className="pl-10 font-serif text-lg italic text-[#EAE3D3]/90">
          &ldquo;Every family carries a living archive worth protecting for the next generation.&rdquo;
        </blockquote>
      </aside>

      {/* Right Form Panel */}
      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-3xl border border-[#D7CCB4] bg-[#FDF9F1] p-8 shadow-sm">
          <Link href="/" className="mb-6 flex items-center gap-2.5 lg:hidden">
            <RootsLogoMark className="h-9 w-9" />
            <span className="font-serif text-base font-semibold tracking-[0.08em] text-[#183B2D]">
              ROOTS &amp; RELICS
            </span>
          </Link>

          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
            Welcome Back
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#183B2D]">Sign In</h1>
          <p className="mt-1 text-sm text-[#5B6258]">
            Access your private family trees, chronicle, and invitations.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/25"
              />
            </div>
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
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#5B6258]">
            <Link href="/forgot-password" className="font-semibold text-[#183B2D] hover:underline">
              Forgot your password?
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-[#5B6258]">
            New here?{" "}
            <Link href="/register" className="font-semibold text-[#183B2D] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
