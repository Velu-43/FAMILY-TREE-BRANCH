"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Clock,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Trees,
  Users,
  X,
} from "lucide-react";
import { RootsLogoMark } from "./HeritageArtwork";

interface FamilyOption {
  id: string;
  name: string;
}

export function RootsSidebar({
  activeFamilyId,
  families,
  onSelectFamily,
  mobileOpen,
  onCloseMobile,
}: {
  activeFamilyId: string | null;
  families: FamilyOption[];
  onSelectFamily: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname() || "";
  const fBase = activeFamilyId ? `/families/${activeFamilyId}` : null;

  const isExactFamilyAdmin = Boolean(fBase && pathname === fBase);
  const navItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      label: "Family Tree",
      href: fBase ? `${fBase}/tree` : "/dashboard",
      icon: Trees,
      active: pathname.endsWith("/tree"),
    },
    {
      label: "Members",
      href: fBase ? `${fBase}/search` : "/dashboard",
      icon: Users,
      active: pathname.endsWith("/search") || pathname.includes("/members/"),
    },
    {
      label: "Timeline",
      href: "/dashboard#timeline",
      icon: Clock,
      active: false,
    },
    {
      label: "Gallery",
      href: fBase ? `${fBase}/archive` : "/dashboard",
      icon: ImageIcon,
      active: pathname.endsWith("/archive"),
    },
    {
      label: "Documents",
      href: fBase ? `${fBase}/archive` : "/dashboard",
      icon: FileText,
      active: false,
    },
    {
      label: "Events",
      href: "/dashboard#events",
      icon: Calendar,
      active: false,
    },
    {
      label: "Admin Panel",
      href: fBase ?? "/dashboard",
      icon: ShieldCheck,
      active:
        isExactFamilyAdmin ||
        pathname.endsWith("/relationships") ||
        pathname.endsWith("/network"),
    },
    {
      label: "Settings",
      href: "/settings",
      icon: Settings,
      active: pathname === "/settings" || pathname === "/notifications",
    },
    {
      label: "Help & Support",
      href: "/privacy",
      icon: HelpCircle,
      active: pathname === "/privacy" || pathname === "/terms",
    },
  ];

  const content = (
    <div className="flex h-full flex-col bg-[#183B2D] text-[#F7F0E3]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-[#C9A45C]/20 px-5 py-6">
        <Link href="/dashboard" className="flex items-center gap-3" onClick={onCloseMobile}>
          <RootsLogoMark className="h-10 w-10 shrink-0" />
          <div className="min-w-0">
            <p className="font-serif text-base font-semibold tracking-[0.08em] text-[#F7F0E3]">
              ROOTS &amp; RELICS
            </p>
            <p className="truncate text-[10px] tracking-[0.06em] text-[#C9A45C]">
              Family Tree Management System
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#A4A88B] hover:bg-[#263B30] hover:text-[#F7F0E3] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active Family Selector */}
      {families.length > 0 && (
        <div className="border-b border-[#C9A45C]/15 px-4 py-4">
          <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A4A88B]">
            Active Heritage House
          </label>
          <select
            value={activeFamilyId || ""}
            onChange={(e) => onSelectFamily(e.target.value)}
            className="w-full rounded-xl border border-[#C9A45C]/30 bg-[#263B30] px-3 py-2 text-xs font-medium text-[#F7F0E3] focus:border-[#C9A45C] focus:outline-none"
          >
            {families.map((fam) => (
              <option key={fam.id} value={fam.id}>
                {fam.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary">
        {navItems.map(({ label, href, icon: Icon, active }) => (
          <Link
            key={label}
            href={href}
            onClick={onCloseMobile}
            className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
              active
                ? "bg-[#263B30] font-semibold text-[#F7F0E3]"
                : "text-[#EAE3D3]/80 hover:bg-[#263B30]/70 hover:text-[#F7F0E3]"
            }`}
          >
            {active && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#C9A45C]" />
            )}
            <Icon
              className={`h-[18px] w-[18px] shrink-0 transition ${
                active ? "text-[#C9A45C]" : "text-[#A4A88B] group-hover:text-[#C9A45C]"
              }`}
              strokeWidth={1.7}
            />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </nav>

      {/* Subtle footer crest */}
      <div className="border-t border-[#C9A45C]/15 px-5 py-4 text-[11px] text-[#A4A88B]">
        <p className="font-serif italic text-[#DFC48A]">“Preserving generations.”</p>
        <p className="mt-0.5 text-[10px] opacity-80">Living &amp; minor privacy locked by default</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-[#C9A45C]/20">
        {content}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="fixed inset-0 bg-[#10241B]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-label="Close sidebar overlay"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  );
}
