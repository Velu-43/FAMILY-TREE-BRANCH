"use client";

import { ReactNode, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { RootsSidebar } from "./RootsSidebar";
import { RootsTopNav } from "./RootsTopNav";

interface FamilyOption {
  id: string;
  name: string;
}

export function RootsShell({
  children,
  activeFamilyId: explicitFamilyId,
  maxWidth = "max-w-7xl",
}: {
  children: ReactNode;
  activeFamilyId?: string;
  maxWidth?: string;
}) {
  const params = useParams<{ familyId?: string }>();
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [families, setFamilies] = useState<FamilyOption[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(
    explicitFamilyId || (typeof params?.familyId === "string" ? params.familyId : null)
  );

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("rr_theme") : null;
    if (saved === "dark") setDarkMode(true);
  }, []);

  useEffect(() => {
    const paramFid =
      explicitFamilyId || (typeof params?.familyId === "string" ? params.familyId : null);
    if (paramFid) setSelectedFamilyId(paramFid);
  }, [explicitFamilyId, params?.familyId]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<{ full_name: string; email: string }>("/me"),
      apiFetch<{ results?: FamilyOption[] } | FamilyOption[]>("/families"),
    ])
      .then(([me, famRes]) => {
        if (cancelled) return;
        setUserName(me.full_name || "");
        setUserEmail(me.email || "");
        const list = Array.isArray(famRes) ? famRes : famRes.results || [];
        setFamilies(list);
        setSelectedFamilyId((cur) => cur || list[0]?.id || null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.push("/login");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const toggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("rr_theme", next ? "dark" : "light");
      }
      return next;
    });
  };

  const handleSelectFamily = (id: string) => {
    setSelectedFamilyId(id);
    if (params?.familyId) {
      router.push(`/families/${id}`);
    }
  };

  return (
    <div
      className={darkMode ? "roots-dark min-h-screen" : "min-h-screen"}
      style={{ backgroundColor: "var(--rr-bg)", color: "var(--rr-ink)" }}
    >
      <RootsSidebar
        activeFamilyId={selectedFamilyId}
        families={families}
        onSelectFamily={handleSelectFamily}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64">
        <RootsTopNav
          activeFamilyId={selectedFamilyId}
          userName={userName}
          userEmail={userEmail}
          darkMode={darkMode}
          onToggleDark={toggleDark}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className={`mx-auto ${maxWidth} px-4 py-6 sm:px-6 lg:px-8`}>{children}</main>
      </div>
    </div>
  );
}
