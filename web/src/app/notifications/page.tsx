"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch } from "@/lib/api";

interface NotificationItem {
  id: string;
  notification_type: string;
  title: string;
  read_at: string | null;
  created_at: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<{ results?: NotificationItem[] } | NotificationItem[]>("/notifications");
      setItems(Array.isArray(res) ? res : res.results || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: "POST" });
    load();
  };

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all", { method: "POST" });
    load();
  };

  return (
    <RootsShell maxWidth="max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
              Heritage Updates
            </p>
            <h1 className="font-serif text-2xl font-semibold">Notifications</h1>
          </div>
        </div>
        <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </button>
      </div>

      <div className="card divide-y divide-[#EAE3D3]">
        {items.length === 0 ? (
          <p className="p-8 text-center text-sm opacity-70">You&apos;re all caught up.</p>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`flex items-center justify-between gap-4 p-4 ${n.read_at ? "opacity-65" : "bg-[#C9A45C]/10"}`}
            >
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="text-xs opacity-65">
                  {n.notification_type} · {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              {!n.read_at && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </RootsShell>
  );
}
