import { DashboardMetrics } from "@/lib/data-processing";
import { DollarSign, CalendarDays, Users, TrendingUp, Zap } from "lucide-react";

interface StatCardsProps {
  metrics: DashboardMetrics | null;
  loading?: boolean;
}

type MetricAccent = "revenue" | "bookings" | "show" | "close" | "efficiency";

interface CardConfig {
  label: string;
  key: keyof DashboardMetrics;
  icon: React.ElementType;
  format: (v: number) => string;
  denominatorKey?: keyof DashboardMetrics;
  secondaryKey?: keyof DashboardMetrics;
  secondaryLabel?: (v: number) => string;
  accent: MetricAccent;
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
    accent: "revenue",
  },
  {
    label: "Total Bookings",
    key: "totalBookings",
    icon: CalendarDays,
    format: (v) => v.toLocaleString(),
    secondaryKey: "totalShows",
    secondaryLabel: (v) => `${v} showed up`,
    accent: "bookings",
  },
  {
    label: "Show Rate",
    key: "showRate",
    icon: Users,
    format: (v) => `${v}%`,
    denominatorKey: "totalBookings",
    secondaryKey: "totalShows",
    secondaryLabel: (v) => `${v} total shows`,
    accent: "show",
  },
  {
    label: "Close Rate",
    key: "closeRate",
    icon: TrendingUp,
    format: (v) => `${v}%`,
    denominatorKey: "totalShows",
    secondaryKey: "totalCloses",
    secondaryLabel: (v) => `${v} total closes`,
    accent: "close",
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
    accent: "efficiency",
  },
];

function getRateStyle(value: number): { badge: string; label: string } {
  if (value >= 75) return { badge: "bg-[rgba(16,185,129,0.15)] text-emerald-400", label: "Strong" };
  if (value >= 50) return { badge: "bg-[rgba(245,194,66,0.14)] text-amber-300", label: "Average" };
  return { badge: "bg-[rgba(255,138,31,0.14)] text-orange-300", label: "Low" };
}

function SkeletonCard() {
  return (
    <div className="metric-card ui-panel-hover rounded-[14px] p-6" data-accent="efficiency">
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
      {CARDS.map(({ label, key, icon: Icon, format, denominatorKey, secondaryKey, secondaryLabel, accent }) => {
        const value = metrics[key];
        const secondaryValue = secondaryKey ? metrics[secondaryKey] : null;
        const isRate = key === "showRate" || key === "closeRate";
        const noData = denominatorKey !== undefined && metrics[denominatorKey] === 0;
        const rateStyle = isRate && !noData ? getRateStyle(value) : null;

        return (
          <div
            key={label}
            className="metric-card ui-panel-hover p-6"
            data-accent={accent}
          >
            <div className="flex items-start justify-between">
              {/* Icon badge */}
              <div
                className="metric-icon flex h-10 w-10 items-center justify-center rounded-lg"
              >
                <Icon className="h-5 w-5" style={{ color: "var(--accent)" }} />
              </div>

              {/* Quality badge for rate cards */}
              {rateStyle && (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${rateStyle.badge}`}>
                  {rateStyle.label}
                </span>
              )}
            </div>

            {/* Metric value */}
            <p className="metric-value mt-4 text-3xl font-extrabold tracking-tight">
              {noData ? "—" : format(value)}
            </p>

            {/* Label */}
            <p className="mt-1 text-sm font-semibold" style={{ color: "rgba(255,255,255,0.65)" }}>
              {label}
            </p>

            {/* Secondary stat */}
            {secondaryValue !== null && secondaryLabel && (
              <p
                className="mt-3 border-t pt-3 text-xs font-medium"
                style={{ borderColor: "var(--border)", color: "rgba(255,255,255,0.42)" }}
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
