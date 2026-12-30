"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ShieldAlert } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch, clearSessionTokens } from "@/lib/api";

interface Session {
  id: string;
  device_label: string;
  is_valid: boolean;
  created_at: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<{ email: string }>("/me"),
      apiFetch<{ results?: Session[] } | Session[]>("/me/sessions"),
    ])
      .then(([me, sess]) => {
        setEmail(me.email);
        setSessions(Array.isArray(sess) ? sess : sess.results || []);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.push("/login");
      });
  }, [router]);

  const handleExport = async () => {
    const data = await apiFetch("/me/data-export", { method: "POST" });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-family-tree-data.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Personal data export downloaded.");
  };

  const handleErase = async () => {
    if (!confirm("Permanently delete & anonymize your account? Family tree links will show 'Private Relative'.")) {
      return;
    }
    try {
      await apiFetch("/me/delete-account", {
        method: "POST",
        body: JSON.stringify({ confirm: true }),
      });
      clearSessionTokens();
      router.push("/");
    } catch {
      setError("Could not delete account.");
    }
  };

  return (
    <RootsShell maxWidth="max-w-3xl">
      <div className="space-y-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
            Security &amp; Data Rights
          </p>
          <h1 className="font-serif text-2xl font-semibold">Account &amp; Privacy Settings</h1>
          <p className="text-sm opacity-70">{email}</p>
        </div>
        {notice && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <section className="card space-y-3 p-6">
          <h2 className="font-serif font-semibold">Active Devices / Sessions</h2>
          <div className="divide-y divide-[#EAE3D3]">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                <span>
                  {s.device_label} · <span className="text-xs opacity-65">{new Date(s.created_at).toLocaleString()}</span>
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s.is_valid ? "bg-emerald-50 text-emerald-800" : "bg-[#EAE3D3] opacity-70"}`}>
                  {s.is_valid ? "Active" : "Revoked"}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-serif font-semibold">DPDP Act Data Rights</h2>
          <button type="button" onClick={handleExport} className="btn-secondary text-sm">
            <Download className="h-4 w-4 text-[#C9A45C]" /> Download My Personal Data (JSON)
          </button>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-rose-800">
              <ShieldAlert className="h-4 w-4" /> Right to Erasure
            </div>
            <p className="mt-1 text-xs text-rose-700">
              Deleting your account removes your personal info and anonymizes your linked profile to &ldquo;Private Relative&rdquo; without breaking relatives&apos; family trees.
            </p>
            <button type="button" onClick={handleErase} className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700">
              Delete &amp; Anonymize My Account
            </button>
          </div>
        </section>
      </div>
    </RootsShell>
  );
}
