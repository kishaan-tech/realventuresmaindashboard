import { AdvancedMetrics } from "@/lib/data-processing";
import { LOW_TICKET_MAX_AMOUNT } from "@/lib/metrics-config";
import {
  Users,
  TrendingUp,
  Zap,
  Target,
  UserCheck,
  UserX,
  CalendarCheck,
  MessageCircleWarning,
  GraduationCap,
} from "lucide-react";

interface AdvancedMetricsSectionProps {
  metrics: AdvancedMetrics | null;
  loading?: boolean;
  showHeader?: boolean;
}

type MetricAccent = "revenue" | "bookings" | "show" | "close" | "efficiency" | "funnel";

interface CardConfig {
  label: string;
  format: (m: AdvancedMetrics) => string;
  sublabel: (m: AdvancedMetrics) => string;
  icon: React.ElementType;
  accent: MetricAccent;
  unavailable?: (m: AdvancedMetrics) => boolean;
  unavailableText?: string;
}

const CORE_CARDS: CardConfig[] = [
  {
    label: "Show Rate",
    format: (m) => `${m.showRate}%`,
    sublabel: (m) => `${m.totalShows} shows of ${m.totalBookings} bookings`,
    icon: Users,
    accent: "show",
    unavailable: (m) => m.totalBookings === 0,
  },
  {
    label: "Close Rate",
    format: (m) => `${m.closeRate}%`,
    sublabel: (m) => `${m.totalCloses} closes of ${m.totalShows} shows`,
    icon: TrendingUp,
    accent: "close",
    unavailable: (m) => m.totalShows === 0,
  },
  {
    label: "Cash per Booked Call",
    format: (m) =>
      m.cashPerBookedCall.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
    sublabel: (m) => `across ${m.totalBookings} booked call${m.totalBookings !== 1 ? "s" : ""}`,
    icon: Zap,
    accent: "efficiency",
    unavailable: (m) => m.totalBookings === 0,
  },
];

const FUNNEL_CARDS: CardConfig[] = [
  {
    label: "Qualified Lead %",
    format: (m) => `${m.qualifiedLeadPercent}%`,
    sublabel: (m) =>
      `${m.qualifiedLeads} of ${m.totalLeads} leads have Qualified? checked`,
    icon: UserCheck,
    accent: "funnel",
    unavailable: (m) => m.totalLeads === 0,
    unavailableText: "No leads in this period",
  },
  {
    label: "Qualified Booking Rate",
    format: (m) => `${m.qualifiedToBookingRate}%`,
    sublabel: (m) =>
      `${m.qualifiedWithBooking} of ${m.totalQualifiedLeads} qualified leads booked a call`,
    icon: CalendarCheck,
    accent: "bookings",
    unavailable: (m) => m.totalQualifiedLeads === 0,
    unavailableText: "No leads with Qualified? checked yet",
  },
  {
    label: "Unqualified → Low Ticket Rate",
    format: (m) => `${m.unqualifiedToLowTicketRate}%`,
    sublabel: (m) =>
      `${m.unqualifiedWithLowTicket} of ${m.unqualifiedLeads} unqualified (Qualified? unchecked) bought low ticket (≤$${LOW_TICKET_MAX_AMOUNT})`,
    icon: UserX,
    accent: "close",
    unavailable: (m) => m.totalLeads === 0 || m.unqualifiedLeads === 0,
    unavailableText: "No unqualified leads (Qualified? unchecked) in this period",
  },
  {
    label: "Free Opt-In → Full",
    format: (m) => `${m.freeTrainingToQuizCompletionRate}%`,
    sublabel: (m) =>
      `${m.fullFunnelLeads} of ${m.freeOptInLeads} free opt-in leads reached full (Source = full)`,
    icon: GraduationCap,
    accent: "show",
    unavailable: (m) => !m.hasQuizFunnelData,
    unavailableText: "Set Source on leads — e.g. Free Training Form or full",
  },
  {
    label: "Lead → Booking Rate",
    format: (m) => `${m.leadToBookingRate}%`,
    sublabel: (m) =>
      `${m.leadsWithBooking} of ${m.totalLeads} leads booked a call`,
    icon: Target,
    accent: "funnel",
    unavailable: (m) => m.totalLeads === 0,
  },
];

function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent,
  unavailable,
  unavailableText,
}: {
  label: string;
  value: string;
  sublabel: string;
  icon: React.ElementType;
  accent: MetricAccent;
  unavailable?: boolean;
  unavailableText?: string;
}) {
  return (
    <div className="metric-card ui-panel-hover p-5" data-accent={accent}>
      <div className="flex items-start justify-between">
        <div className="metric-icon flex h-9 w-9 items-center justify-center rounded-lg">
          <Icon className="h-4 w-4" style={{ color: "var(--accent)" }} />
        </div>
      </div>
      <p className="metric-value mt-3 text-2xl font-extrabold tracking-tight">
        {unavailable ? "—" : value}
      </p>
      <p className="mt-1 text-sm font-semibold" style={{ color: "rgba(255,255,255,0.65)" }}>
        {label}
      </p>
      <p
        className="mt-3 border-t pt-3 text-xs font-medium leading-relaxed"
        style={{ borderColor: "var(--border)", color: "rgba(255,255,255,0.42)" }}
      >
        {unavailable ? (unavailableText ?? "No data in this period") : sublabel}
      </p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="metric-card ui-panel-hover rounded-[14px] p-5" data-accent="efficiency">
      <div className="h-9 w-9 animate-pulse rounded-lg" style={{ background: "rgba(255,255,255,0.07)" }} />
      <div className="mt-3 h-8 w-24 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
      <div className="mt-2 h-3.5 w-32 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
    </div>
  );
}

function ObjectionsPanel({ metrics }: { metrics: AdvancedMetrics }) {
  const maxCount = metrics.objectionBreakdown[0]?.count ?? 0;

  return (
    <div
      className="rounded-xl p-6"
      style={{ background: "var(--panel-bg)", border: "1px solid var(--border)" }}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageCircleWarning className="h-4 w-4" style={{ color: "var(--accent-close)" }} />
            <h3 className="text-sm font-bold text-white tracking-tight">Closing Objections</h3>
          </div>
          <p className="mt-1 text-xs font-medium" style={{ color: "rgba(255,255,255,0.42)" }}>
            From PCFs on showed calls in this period
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-bold"
          style={{
            background: "rgba(255,138,31,0.12)",
            color: "var(--accent-close)",
          }}
        >
          {metrics.totalObjectionsRecorded} recorded
        </span>
      </div>

      {metrics.objectionBreakdown.length === 0 ? (
        <p className="text-sm font-medium" style={{ color: "rgba(255,255,255,0.35)" }}>
          No objections logged yet. Objections appear when closers fill out PCFs on showed calls.
        </p>
      ) : (
        <div className="space-y-4">
          {metrics.objectionBreakdown.map(({ objection, count, percent }) => (
            <div key={objection}>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-white">{objection}</span>
                <span className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {count} · {percent}%
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: maxCount > 0 ? `${(count / maxCount) * 100}%` : "0%",
                    background: "linear-gradient(90deg, var(--accent-close), #ffb347)",
                    boxShadow: "0 0 12px color-mix(in srgb, var(--accent-close) 35%, transparent)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdvancedMetricsSection({
  metrics,
  loading = false,
  showHeader = true,
}: AdvancedMetricsSectionProps) {
  if (loading || !metrics) {
    return (
      <section className={showHeader ? "mt-8" : ""}>
        {showHeader && (
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white tracking-tight">Advanced Metrics</h2>
            <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
              Funnel conversion, call performance, and PCF objections
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={showHeader ? "mt-8" : ""}>
      {showHeader && (
        <div className="mb-5">
          <h2 className="text-lg font-bold text-white tracking-tight">Advanced Metrics</h2>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            Funnel conversion, call performance, and PCF objections
          </p>
        </div>
      )}

      <p
        className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em]"
        style={{ color: "rgba(255,255,255,0.3)" }}
      >
        Call Performance
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CORE_CARDS.map((card) => {
          const unavailable = card.unavailable?.(metrics) ?? false;
          return (
            <MetricCard
              key={card.label}
              label={card.label}
              value={card.format(metrics)}
              sublabel={card.sublabel(metrics)}
              icon={card.icon}
              accent={card.accent}
              unavailable={unavailable}
              unavailableText={card.unavailableText}
            />
          );
        })}
      </div>

      <p
        className="mb-3 mt-8 text-[10px] font-bold uppercase tracking-[0.15em]"
        style={{ color: "rgba(255,255,255,0.3)" }}
      >
        Lead Funnel
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {FUNNEL_CARDS.map((card) => {
          const unavailable = card.unavailable?.(metrics) ?? false;
          return (
            <MetricCard
              key={card.label}
              label={card.label}
              value={card.format(metrics)}
              sublabel={card.sublabel(metrics)}
              icon={card.icon}
              accent={card.accent}
              unavailable={unavailable}
              unavailableText={card.unavailableText}
            />
          );
        })}
      </div>

      {!metrics.hasQualificationData && (
        <div
          className="mt-4 rounded-lg px-4 py-3 text-xs font-medium leading-relaxed"
          style={{
            background: "rgba(245,194,66,0.08)",
            border: "1px solid rgba(245,194,66,0.2)",
            color: "rgba(255,255,255,0.65)",
          }}
        >
          <strong style={{ color: "var(--accent-active)" }}>No leads in range:</strong>{" "}
          Adjust the date range to include leads with Qualified? checked.
        </div>
      )}

      {!metrics.hasQuizFunnelData && (
        <div
          className="mt-4 rounded-lg px-4 py-3 text-xs font-medium leading-relaxed"
          style={{
            background: "rgba(187,0,255,0.08)",
            border: "1px solid rgba(187,0,255,0.2)",
            color: "rgba(255,255,255,0.65)",
          }}
        >
          <strong style={{ color: "var(--accent-show)" }}>Source funnel data needed:</strong>{" "}
          Set <code className="text-[11px]">Source</code> on leads — e.g.{" "}
          <code className="text-[11px]">Free Training Form</code> for free opt-in and{" "}
          <code className="text-[11px]">full</code> when they complete the quiz too.
        </div>
      )}

      <div className="mt-6">
        <ObjectionsPanel metrics={metrics} />
      </div>
    </section>
  );
}
