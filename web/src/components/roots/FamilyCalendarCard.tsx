"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CalendarEvent {
  id: string;
  title: string;
  starts_at: string;
  venue: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function FamilyCalendarCard({ events }: { events: CalendarEvent[] }) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthName = cursor.toLocaleString("en-US", { month: "long", year: "numeric" });
  const startOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventsByDay = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>();
    for (const ev of events) {
      const d = new Date(ev.starts_at);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const list = map.get(d.getDate()) || [];
        list.push(ev);
        map.set(d.getDate(), list);
      }
    }
    return map;
  }, [events, year, month]);

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const activeEvents = selectedDay ? eventsByDay.get(selectedDay) || [] : [];

  return (
    <section className="rr-panel rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
            Family Calendar
          </p>
          <h3 className="font-serif text-base font-semibold">{monthName}</h3>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedDay(null);
              setCursor(new Date(year, month - 1, 1));
            }}
            className="rounded-lg border p-1 transition hover:border-[#C9A45C]"
            style={{ borderColor: "var(--rr-border)" }}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDay(null);
              setCursor(new Date(year, month + 1, 1));
            }}
            className="rounded-lg border p-1 transition hover:border-[#C9A45C]"
            style={{ borderColor: "var(--rr-border)" }}
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold opacity-60">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty-${idx}`} />;
          const isToday =
            day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          const hasEvent = eventsByDay.has(day);
          const isSelected = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day === selectedDay ? null : day)}
              className={`relative flex h-8 flex-col items-center justify-center rounded-lg font-medium transition ${
                isSelected
                  ? "bg-[#C9A45C] text-[#183B2D]"
                  : isToday
                    ? "bg-[#183B2D] text-[#F7F0E3]"
                    : hasEvent
                      ? "bg-[#EAE3D3]/80 font-semibold text-[#183B2D]"
                      : "hover:bg-[#EAE3D3]/50"
              }`}
            >
              <span>{day}</span>
              {hasEvent && (
                <span
                  className={`h-1 w-1 rounded-full ${
                    isSelected || isToday ? "bg-[#F7F0E3]" : "bg-[#C9A45C]"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {selectedDay !== null && (
        <div className="mt-3 rounded-xl border p-2.5 text-xs rr-subtle-rule" style={{ backgroundColor: "var(--rr-bg)" }}>
          {activeEvents.length === 0 ? (
            <p className="opacity-70">No events scheduled on this day.</p>
          ) : (
            activeEvents.map((ev) => (
              <p key={ev.id} className="font-semibold">
                {ev.title} {ev.venue ? `· ${ev.venue}` : ""}
              </p>
            ))
          )}
        </div>
      )}
    </section>
  );
}
