"use client";

import { useEffect, useState } from "react";
import { Bell, RefreshCw, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import DateRangePicker, { DateRange } from "./DateRangePicker";

export interface TopBarProps {
  dateRange: DateRange;
  onDateRangeChange: (r: DateRange) => void;
  isRefreshing: boolean;
  loadingData: boolean;
  lastUpdated: Date | null;
  onRefresh: () => void;
}

export default function TopBar({
  dateRange,
  onDateRangeChange,
  isRefreshing,
  loadingData,
  lastUpdated,
  onRefresh,
}: TopBarProps) {
  // Re-render every 30 s so the "Updated X ago" label stays fresh
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <header
      className="flex flex-shrink-0 items-center justify-between px-8 py-4"
      style={{
        background: "var(--topbar-bg)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: "rgba(255,255,255,0.3)" }}
          />
          <input
            type="text"
            placeholder="Search..."
            className="h-9 w-56 rounded-lg pl-9 pr-4 text-sm font-medium text-white placeholder-white/30 focus:outline-none focus:ring-2"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              boxShadow: "0 0 0 0 transparent",
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          {isRefreshing ? (
            <span
              className="flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: "rgba(255,255,255,0.4)" }}
            >
              <RefreshCw className="h-3.5 w-3.5 animate-spin" style={{ color: "var(--accent-active)" }} />
              Refreshing…
            </span>
          ) : lastUpdated ? (
            <span
              className="text-xs font-medium"
              style={{ color: "rgba(255,255,255,0.35)" }}
            >
              Updated {formatDistanceToNow(lastUpdated, { addSuffix: true })}
            </span>
          ) : null}

          <button
            onClick={onRefresh}
            disabled={isRefreshing || loadingData}
            title="Refresh now"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-all disabled:opacity-30"
            style={{
              border: "1px solid rgba(255,255,255,0.08)",
              color: "rgba(255,255,255,0.5)",
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-lg transition-all"
          style={{
            border: "1px solid rgba(255,255,255,0.08)",
            color: "rgba(255,255,255,0.5)",
          }}
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent-active)" }} />
        </button>

        <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
      </div>
    </header>
  );
}
