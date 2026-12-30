import Link from "next/link";
import { ScrollText } from "lucide-react";
import { RootsPublicHeader } from "@/components/roots/RootsPublicHeader";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F7F0E3] text-[#292D29]">
      <RootsPublicHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="rr-panel space-y-5 rounded-2xl p-8 text-sm leading-relaxed text-[#292D29]/90">
          <div className="flex items-center gap-3 border-b pb-4 rr-subtle-rule">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
              <ScrollText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-[#183B2D]">Terms of Service</h1>
              <p className="text-xs text-[#5B6258]">Version 1.1 · ROOTS &amp; RELICS</p>
            </div>
          </div>

          <p>
            By using ROOTS &amp; RELICS, you agree to enter accurate family information respectfully,
            obtain appropriate consent before sharing living relatives&apos; details or photos, and
            respect family privacy settings.
          </p>
          <p>
            You agree <strong>not</strong> to upload sensitive government identification documents
            (Aadhaar, PAN, Passport, etc.), impersonate another person, scrape public ancestor pages,
            or bypass family access permissions.
          </p>
          <p>
            See our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-[#183B2D] underline decoration-[#C9A45C] underline-offset-2"
            >
              Privacy Policy &amp; DPDP Notice
            </Link>{" "}
            for details on data protection, consent, and erasure.
          </p>
        </div>
      </main>
    </div>
  );
}
