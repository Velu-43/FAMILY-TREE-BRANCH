"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-14">
        <div className="card p-8">
          <h1 className="text-2xl font-bold text-stone-900">Create Your Account</h1>
          <p className="mt-1 text-sm text-stone-600">
            Your living family information stays private by default.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
                placeholder="e.g., S. Ramanathan"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Password (min 10 characters)
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Preferred Language
              </label>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="input-field"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="ml">മലയാളം (Malayalam)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>
            <label className="flex items-start gap-2.5 rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded border-stone-300 text-brand-700 focus:ring-brand-600"
              />
              <span>
                I accept the{" "}
                <Link href="/privacy" className="font-semibold text-brand-700 hover:underline">
                  Privacy Notice
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="font-semibold text-brand-700 hover:underline">
                  Terms
                </Link>{" "}
                and consent to storing my account details to build private family trees (aligned with
                India DPDP Act 2023). I can export or delete my account anytime.
              </span>
            </label>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </div>
            )}
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
