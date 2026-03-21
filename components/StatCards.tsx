import { DashboardMetrics } from "@/lib/data-processing";
import { DollarSign, CalendarDays, Users, TrendingUp, Zap } from "lucide-react";

interface StatCardsProps {
  metrics: DashboardMetrics | null;
  loading?: boolean;
}

interface CardConfig {
  label: string;
  key: keyof DashboardMetrics;
  icon: React.ElementType;
  format: (v: number) => string;
  denominatorKey?: keyof DashboardMetrics;
  secondaryKey?: keyof DashboardMetrics;
  secondaryLabel?: (v: number) => string;
}

const CARDS: CardConfig[] = [
  {
    label: "Total Cash Collected",
    key: "totalCashCollected",
    icon: DollarSign,
    format: (v) =>
      v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
    secondaryKey: "totalCloses",
    secondaryLabel: (v) => `from ${v} closed deal${v !== 1 ? "s" : ""}`,
  },
  {
    label: "Total Bookings",
    key: "totalBookings",
    icon: CalendarDays,
    format: (v) => v.toLocaleString(),
    secondaryKey: "totalShows",
    secondaryLabel: (v) => `${v} showed up`,
  },
  {
    label: "Show Rate",
    key: "showRate",
    icon: Users,
    format: (v) => `${v}%`,
    denominatorKey: "totalBookings",
    secondaryKey: "totalShows",
    secondaryLabel: (v) => `${v} total shows`,
  },
  {
    label: "Close Rate",
    key: "closeRate",
    icon: TrendingUp,
    format: (v) => `${v}%`,
    denominatorKey: "totalShows",
    secondaryKey: "totalCloses",
    secondaryLabel: (v) => `${v} total closes`,
  },
  {
    label: "Cash per Booked Call",
    key: "cashPerBookedCall",
    icon: Zap,
    format: (v) =>
      v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
    denominatorKey: "totalBookings",
    secondaryKey: "totalBookings",
    secondaryLabel: (v) => `across ${v} booked call${v !== 1 ? "s" : ""}`,
  },
];

function getRateStyle(value: number): { badge: string; label: string } {
  if (value >= 75) return { badge: "bg-[rgba(16,185,129,0.15)] text-emerald-400", label: "Strong" };
  if (value >= 50) return { badge: "bg-[rgba(245,158,11,0.15)] text-amber-400", label: "Average" };
  return { badge: "bg-[rgba(230,0,0,0.2)] text-[#E60000]", label: "Low" };
}

function SkeletonCard() {
  return (
    <div
      className="rounded-xl p-6"
      style={{
        background: "#1a1a1a",
        border: "1px solid rgba(255,255,255,0.08)",
        borderLeft: "4px solid rgba(230,0,0,0.3)",
      }}
    >
      <div className="flex items-start justify-between">
        <div className="h-10 w-10 animate-pulse rounded-lg" style={{ background: "rgba(255,255,255,0.07)" }} />
        <div className="h-4 w-16 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
      </div>
      <div className="mt-4 h-9 w-28 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
      <div className="mt-2 h-3.5 w-36 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
    </div>
  );
}

export default function StatCards({ metrics, loading = false }: StatCardsProps) {
  if (loading || !metrics) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {CARDS.map((c) => <SkeletonCard key={c.label} />)}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {CARDS.map(({ label, key, icon: Icon, format, denominatorKey, secondaryKey, secondaryLabel }) => {
        const value = metrics[key];
        const secondaryValue = secondaryKey ? metrics[secondaryKey] : null;
        const isRate = key === "showRate" || key === "closeRate";
        const noData = denominatorKey !== undefined && metrics[denominatorKey] === 0;
        const rateStyle = isRate && !noData ? getRateStyle(value) : null;

        return (
          <div
            key={label}
            className="group relative rounded-xl p-6 transition-all"
            style={{
              background: "#1a1a1a",
              border: "1px solid rgba(255,255,255,0.08)",
              borderLeft: "4px solid #E60000",
              boxShadow: "0 0 20px rgba(230,0,0,0.1)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLDivElement).style.boxShadow =
                "0 0 30px rgba(230,0,0,0.2)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLDivElement).style.boxShadow =
                "0 0 20px rgba(230,0,0,0.1)";
            }}
          >
            <div className="flex items-start justify-between">
              {/* Icon badge */}
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg"
                style={{ background: "rgba(230,0,0,0.12)" }}
              >
                <Icon className="h-5 w-5 text-[#E60000]" />
              </div>

              {/* Quality badge for rate cards */}
              {rateStyle && (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${rateStyle.badge}`}>
                  {rateStyle.label}
                </span>
              )}
            </div>

            {/* Metric value */}
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#E60000]">
              {noData ? "—" : format(value)}
            </p>

            {/* Label */}
            <p className="mt-1 text-sm font-semibold text-white/60">{label}</p>

            {/* Secondary stat */}
            {secondaryValue !== null && secondaryLabel && (
              <p
                className="mt-3 border-t pt-3 text-xs font-medium"
                style={{ borderColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }}
              >
                {noData ? "No data in this period" : secondaryLabel(secondaryValue)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
