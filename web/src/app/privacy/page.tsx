import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-12">
        <div className="card space-y-5 p-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-brand-700" />
            <div>
              <h1 className="text-2xl font-bold text-stone-900">Privacy Policy &amp; DPDP Notice</h1>
              <p className="text-xs text-stone-500">Policy Version 1.0 · Aligned with India DPDP Act 2023</p>
            </div>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-stone-700">
            <h2 className="font-bold text-stone-900">1. Living &amp; Minor Protection by Default</h2>
            <p>
              All living members default to <strong>FAMILY_ONLY</strong> privacy and cannot be set to{" "}
              <strong>PUBLIC</strong>. Minor members (under 18) are protected with guardian controls and
              never appear in public search results.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-stone-700">
            <h2 className="font-bold text-stone-900">2. What We Collect &amp; What Not to Upload</h2>
            <p>
              We store only account credentials (hashed with Argon2id), family profiles you choose to
              enter, stories, events, consent logs, and optional family media.{" "}
              <strong>Do not upload government IDs</strong> such as Aadhaar, PAN, Passport, Voter ID, or
              bank documents. Uploaded photos undergo automatic EXIF/GPS metadata stripping before storage.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-stone-700">
            <h2 className="font-bold text-stone-900">3. Human-Controlled AI</h2>
            <p>
              Automated duplicate suggestions are strictly queued for review by a human family admin.
              AI never automatically merges profiles or creates family relationships.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-stone-700">
            <h2 className="font-bold text-stone-900">4. Your Rights (Access, Export &amp; Erasure)</h2>
            <p>
              From <Link href="/settings" className="font-semibold text-brand-700 hover:underline">Settings</Link>,
              you can download a JSON copy of your personal data or permanently erase and anonymize your
              account. Structural tree placeholders remain as &ldquo;Private Relative&rdquo; so other
              relatives&apos; trees stay intact.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-stone-700">
            <h2 className="font-bold text-stone-900">5. Grievance Officer Contact (DPDP Act 2023)</h2>
            {process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ? (
              <div className="rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-900">
                <p>
                  <strong>Name:</strong>{" "}
                  {process.env.NEXT_PUBLIC_GRIEVANCE_NAME || "Grievance Officer"}
                </p>
                <p className="mt-1">
                  <strong>Email:</strong> {process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL}
                </p>
                {process.env.NEXT_PUBLIC_GRIEVANCE_ADDRESS && (
                  <p className="mt-1">
                    <strong>Address:</strong> {process.env.NEXT_PUBLIC_GRIEVANCE_ADDRESS}
                  </p>
                )}
              </div>
            ) : (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                Configure <code>NEXT_PUBLIC_GRIEVANCE_NAME</code>,{" "}
                <code>NEXT_PUBLIC_GRIEVANCE_EMAIL</code>, and{" "}
                <code>NEXT_PUBLIC_GRIEVANCE_ADDRESS</code> in your production environment before
                public launch (as required under the India DPDP Act 2023).
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
