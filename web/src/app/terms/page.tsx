import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="card space-y-5 p-8 text-sm leading-relaxed text-stone-700">
          <h1 className="text-2xl font-bold text-stone-900">Terms of Service</h1>
          <p className="text-xs text-stone-500">Version 1.0 · FAMILY TREE BRANCH</p>

          <p>
            By using FAMILY TREE BRANCH, you agree to enter accurate family information respectfully,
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
            <Link href="/privacy" className="font-semibold text-brand-700 hover:underline">
              Privacy Policy &amp; DPDP Notice
            </Link>{" "}
            for details on data protection, consent, and erasure.
          </p>
        </div>
      </main>
    </div>
  );
}
