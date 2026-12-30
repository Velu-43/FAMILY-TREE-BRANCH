import Link from "next/link";
import { RootsLogoMark } from "./HeritageArtwork";

export function RootsPublicHeader() {
  return (
    <header className="border-b border-[#C9A45C]/25 bg-[#183B2D] text-[#F7F0E3]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <RootsLogoMark className="h-9 w-9 shrink-0" />
          <div>
            <p className="font-serif text-sm font-semibold tracking-[0.09em] text-[#F7F0E3]">
              ROOTS &amp; RELICS
            </p>
            <p className="text-[10px] tracking-[0.06em] text-[#C9A45C]">
              Family Tree Management System
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-2 text-xs font-semibold sm:gap-3">
          <Link
            href="/privacy"
            className="rounded-lg px-2.5 py-1.5 text-[#EAE3D3]/90 transition hover:bg-[#263B30] hover:text-[#F7F0E3]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="rounded-lg px-2.5 py-1.5 text-[#EAE3D3]/90 transition hover:bg-[#263B30] hover:text-[#F7F0E3]"
          >
            Terms
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-[#C9A45C]/50 px-3 py-1.5 text-[#DFC48A] transition hover:bg-[#263B30]"
          >
            Sign In
          </Link>
        </nav>
      </div>
    </header>
  );
}
