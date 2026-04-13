"use client";

import { useEffect, useRef, useState } from "react";
import { format, subDays, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { CalendarDays, ChevronDown, X } from "lucide-react";

export interface DateRange {
  start: Date;
  end: Date;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

const PRESETS = [
  {
    label: "Last 7 days",
    range: (): DateRange => ({ start: subDays(new Date(), 6), end: new Date() }),
  },
  {
    label: "Last 30 days",
    range: (): DateRange => ({ start: subDays(new Date(), 29), end: new Date() }),
  },
  {
    label: "This month",
    range: (): DateRange => ({
      start: startOfMonth(new Date()),
      end: endOfMonth(new Date()),
    }),
  },
  {
    label: "Last month",
    range: (): DateRange => ({
      start: startOfMonth(subMonths(new Date(), 1)),
      end: endOfMonth(subMonths(new Date(), 1)),
    }),
  },
  {
    label: "Last 90 days",
    range: (): DateRange => ({ start: subDays(new Date(), 89), end: new Date() }),
  },
];

function toInputValue(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export default function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setDraft(value); }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function applyDraft() { onChange(draft); setOpen(false); }
  function applyPreset(range: DateRange) { onChange(range); setDraft(range); setOpen(false); }
  function clearRange() {
    const reset: DateRange = { start: subDays(new Date(), 29), end: new Date() };
    onChange(reset); setDraft(reset);
  }

  const displayLabel = `${format(value.start, "MMM d, yyyy")} → ${format(value.end, "MMM d, yyyy")}`;

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-[10px] px-4 py-2 text-sm font-semibold text-white transition-all focus:outline-none"
        style={{
          background: "var(--panel-bg)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: open ? "0 0 0 2px color-mix(in srgb, var(--accent-active) 40%, transparent)" : undefined,
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.borderColor = "color-mix(in srgb, var(--accent-active) 45%, rgba(255,255,255,0.10))";
        }}
        onMouseLeave={(e) => {
          if (!open)
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.1)";
        }}
      >
        <CalendarDays className="h-4 w-4" style={{ color: "var(--accent-active)" }} />
        <span>{displayLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform`}
          style={{ color: "rgba(255,255,255,0.4)", transform: open ? "rotate(180deg)" : undefined }}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute right-0 z-50 mt-2 w-[340px] rounded-xl"
          style={{
            background: "var(--panel-bg)",
            border: "1px solid rgba(255,255,255,0.10)",
            boxShadow: "0 20px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)",
          }}
        >
          {/* Presets */}
          <div className="px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em]"
              style={{ color: "rgba(255,255,255,0.3)" }}>
              Quick select
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => applyPreset(p.range())}
                  className="rounded-md px-2.5 py-1 text-xs font-semibold transition-all"
                  style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "color-mix(in srgb, var(--accent-active) 18%, transparent)";
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--accent-active)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
                    (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.6)";
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom inputs */}
          <div className="px-4 py-4">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em]"
              style={{ color: "rgba(255,255,255,0.3)" }}>
              Custom range
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(["Start date", "End date"] as const).map((lbl) => {
                const isStart = lbl === "Start date";
                return (
                  <div key={lbl}>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: "rgba(255,255,255,0.4)" }}>
                      {lbl}
                    </label>
                    <input
                      type="date"
                      value={toInputValue(isStart ? draft.start : draft.end)}
                      max={isStart ? toInputValue(draft.end) : undefined}
                      min={!isStart ? toInputValue(draft.start) : undefined}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          [isStart ? "start" : "end"]: new Date(
                            e.target.value + (isStart ? "T00:00:00" : "T23:59:59")
                          ),
                        }))
                      }
                      className="w-full rounded-lg px-3 py-1.5 text-sm font-medium text-white focus:outline-none focus:ring-2"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
          >
            <button
              onClick={clearRange}
              className="flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-70"
              style={{ color: "rgba(255,255,255,0.4)" }}
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              onClick={applyDraft}
              className="rounded-[10px] px-4 py-1.5 text-xs font-extrabold transition-all hover:opacity-95 focus:outline-none"
              style={{
                background: "var(--accent-active)",
                color: "#0b0b0b",
                boxShadow: "0 0 16px color-mix(in srgb, var(--accent-active) 28%, transparent)",
              }}
            >
              Apply range
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
