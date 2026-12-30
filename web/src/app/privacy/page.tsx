import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { RootsPublicHeader } from "@/components/roots/RootsPublicHeader";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F7F0E3] text-[#292D29]">
      <RootsPublicHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-12">
        <div className="rr-panel space-y-5 rounded-2xl p-8">
          <div className="flex items-center gap-3 border-b pb-4 rr-subtle-rule">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-[#183B2D]">
                Privacy Policy &amp; DPDP Notice
              </h1>
              <p className="text-xs text-[#5B6258]">
                Policy Version 1.1 · Aligned with India DPDP Act 2023
              </p>
            </div>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-[#292D29]/90">
            <h2 className="font-serif text-base font-semibold text-[#183B2D]">
              1. Living &amp; Minor Protection by Default
            </h2>
            <p>
              All living members default to <strong>FAMILY_ONLY</strong> privacy and cannot be set to{" "}
              <strong>PUBLIC</strong>. Minor members (under 18) are protected with guardian controls and
              never appear in public search results.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#292D29]/90">
            <h2 className="font-serif text-base font-semibold text-[#183B2D]">
              2. What We Collect &amp; What Not to Upload
            </h2>
            <p>
              We store only account credentials (hashed with Argon2id), family profiles you choose to
              enter, stories, events, consent logs, and optional family media.{" "}
              <strong>Do not upload government IDs</strong> such as Aadhaar, PAN, Passport, Voter ID, or
              bank documents. Uploaded photos undergo automatic EXIF/GPS metadata stripping before storage.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#292D29]/90">
            <h2 className="font-serif text-base font-semibold text-[#183B2D]">
              3. Zero-AI Commitment
            </h2>
            <p>
              ROOTS &amp; RELICS contains no AI chatbots, automated recommendations, or AI-generated
              family content. All profiles, merges, and relationships are curated directly by
              authorized human family members.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#292D29]/90">
            <h2 className="font-serif text-base font-semibold text-[#183B2D]">
              4. Your Rights (Access, Export &amp; Erasure)
            </h2>
            <p>
              From{" "}
              <Link href="/settings" className="font-semibold text-[#183B2D] underline decoration-[#C9A45C] underline-offset-2">
                Settings
              </Link>
              , you can download a JSON copy of your personal data or permanently erase and anonymize your
              account. Structural tree placeholders remain as &ldquo;Private Relative&rdquo; so other
              relatives&apos; trees stay intact.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#292D29]/90">
            <h2 className="font-serif text-base font-semibold text-[#183B2D]">
              5. Grievance Officer Contact (DPDP Act 2023)
            </h2>
            {process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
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
              <p className="rounded-xl border border-[#C9A45C]/40 bg-[#EAE3D3] p-3 text-xs text-[#292D29]">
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
