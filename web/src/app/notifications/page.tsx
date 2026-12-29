"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen bg-stone-50">
      <Navbar authenticated />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="h-6 w-6 text-brand-700" />
            <h1 className="text-2xl font-bold text-stone-900">Notifications</h1>
          </div>
          <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        </div>

        <div className="card divide-y divide-stone-100">
          {items.length === 0 ? (
            <p className="p-8 text-center text-sm text-stone-500">You&apos;re all caught up.</p>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`flex items-center justify-between gap-4 p-4 ${n.read_at ? "opacity-70" : "bg-brand-50/40"}`}
              >
                <div>
                  <p className="text-sm font-semibold text-stone-900">{n.title}</p>
                  <p className="text-xs text-stone-500">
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
      </main>
    </div>
  );
}
