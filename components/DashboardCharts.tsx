"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface RechartTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}
import type { DayBucket, WeekBucket, DayCashBucket } from "@/lib/data-processing";

interface DashboardChartsProps {
  bookingsPerDay: DayBucket[];
  cashPerWeek: WeekBucket[];
  cashPerDay: DayCashBucket[];
  loading?: boolean;
}

// ---------------------------------------------------------------------------
// Custom tooltips
// ---------------------------------------------------------------------------

function BookingsTooltip({ active, payload, label }: RechartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg px-3 py-2"
      style={{
        background: "#121212",
        border: "1px solid rgba(230,0,0,0.3)",
        boxShadow: "0 0 16px rgba(230,0,0,0.15)",
      }}
    >
      <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>{label}</p>
      <p className="mt-0.5 text-sm font-bold text-[#E60000]">
        {payload[0].value} booking{payload[0].value !== 1 ? "s" : ""}
      </p>
    </div>
  );
}

function CashTooltip({ active, payload, label }: RechartTooltipProps) {
  if (!active || !payload?.length) return null;
  const amount = payload[0].value ?? 0;
  return (
    <div
      className="rounded-lg px-3 py-2"
      style={{
        background: "#121212",
        border: "1px solid rgba(230,0,0,0.3)",
        boxShadow: "0 0 16px rgba(230,0,0,0.15)",
      }}
    >
      <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
        Week of {label}
      </p>
      <p className="mt-0.5 text-sm font-bold text-[#E60000]">
        {amount.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        })}
      </p>
    </div>
  );
}

function CashDayTooltip({ active, payload, label }: RechartTooltipProps) {
  if (!active || !payload?.length) return null;
  const amount = payload[0].value ?? 0;
  return (
    <div
      className="rounded-lg px-3 py-2"
      style={{
        background: "#121212",
        border: "1px solid rgba(230,0,0,0.3)",
        boxShadow: "0 0 16px rgba(230,0,0,0.15)",
      }}
    >
      <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>{label}</p>
      <p className="mt-0.5 text-sm font-bold text-[#E60000]">
        {amount.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        })}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function ChartSkeleton() {
  return (
    <div className="flex h-full w-full items-end gap-1 px-4 pb-4 pt-8">
      {Array.from({ length: 14 }).map((_, i) => (
        <div
          key={i}
          className="flex-1 animate-pulse rounded-sm"
          style={{
            height: `${30 + Math.sin(i) * 20 + 20}%`,
            background: "rgba(230,0,0,0.08)",
          }}
        />
      ))}
    </div>
  );
}

const tickStyle = { fill: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "inherit" };

function tickInterval(dataLength: number): number {
  if (dataLength <= 14) return 0;
  if (dataLength <= 31) return 2;
  return Math.ceil(dataLength / 12);
}

// ---------------------------------------------------------------------------
// Card wrapper shared by both charts
// ---------------------------------------------------------------------------

function ChartCard({
  title,
  subtitle,
  badge,
  badgeColor,
  children,
}: {
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl p-6"
      style={{
        background: "#1a1a1a",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div className="mb-5 flex items-start justify-between">
        <div>
          <h2 className="text-sm font-bold text-white">{title}</h2>
          <p className="mt-0.5 text-xs font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
            {subtitle}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-bold"
          style={{ background: badgeColor, color: "#E60000" }}
        >
          {badge}
        </span>
      </div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function DashboardCharts({
  bookingsPerDay,
  cashPerWeek,
  cashPerDay,
  loading = false,
}: DashboardChartsProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="mt-5 flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* ── Chart 1: Bookings per Day ── */}
      <ChartCard
        title="Bookings per Day"
        subtitle="Total appointments scheduled"
        badge="Daily"
        badgeColor="rgba(230,0,0,0.12)"
      >
        <div className="h-56">
          {loading || !mounted ? (
            <ChartSkeleton />
          ) : bookingsPerDay.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
              No bookings in this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={bookingsPerDay}
                barSize={bookingsPerDay.length > 20 ? 6 : 12}
                margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E60000" stopOpacity={1} />
                    <stop offset="100%" stopColor="#900000" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="day"
                  tick={tickStyle}
                  tickLine={false}
                  axisLine={false}
                  interval={tickInterval(bookingsPerDay.length)}
                />
                <YAxis tick={tickStyle} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<BookingsTooltip />} cursor={{ fill: "rgba(230,0,0,0.05)" }} />
                <Bar dataKey="count" fill="url(#barGrad)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>

      {/* ── Chart 2: Cash Collected per Week ── */}
      <ChartCard
        title="Cash Collected per Week"
        subtitle="Total revenue by week (Mon–Sun)"
        badge="Weekly"
        badgeColor="rgba(230,0,0,0.12)"
      >
        <div className="h-56">
          {loading || !mounted ? (
            <ChartSkeleton />
          ) : cashPerWeek.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
              No transactions in this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={cashPerWeek}
                margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E60000" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#E60000" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="week"
                  tick={tickStyle}
                  tickLine={false}
                  axisLine={false}
                  interval={tickInterval(cashPerWeek.length)}
                />
                <YAxis
                  tick={tickStyle}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
                  }
                />
                <Tooltip content={<CashTooltip />} />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#E60000"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#E60000", strokeWidth: 0 }}
                  activeDot={{
                    r: 5,
                    fill: "#E60000",
                    stroke: "#121212",
                    strokeWidth: 2,
                    style: { filter: "drop-shadow(0 0 6px #E60000)" },
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>
      </div>

      {/* ── Chart 3: Cash Collected per Day (full width) ── */}
      <ChartCard
        title="Cash Collected per Day"
        subtitle="Daily revenue breakdown across the selected period"
        badge="Daily"
        badgeColor="rgba(230,0,0,0.12)"
      >
        <div className="h-56">
          {loading || !mounted ? (
            <ChartSkeleton />
          ) : cashPerDay.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
              No transactions in this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cashPerDay}
                barSize={cashPerDay.length > 20 ? 6 : 12}
                margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="cashDayGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E60000" stopOpacity={1} />
                    <stop offset="100%" stopColor="#900000" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="day"
                  tick={tickStyle}
                  tickLine={false}
                  axisLine={false}
                  interval={tickInterval(cashPerDay.length)}
                />
                <YAxis
                  tick={tickStyle}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
                  }
                />
                <Tooltip content={<CashDayTooltip />} cursor={{ fill: "rgba(230,0,0,0.05)" }} />
                <Bar dataKey="amount" fill="url(#cashDayGrad)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>
    </div>
  );
}
