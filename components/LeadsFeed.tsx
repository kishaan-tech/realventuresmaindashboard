import { LeadRecord } from "@/lib/airtable";
import { parseISO, formatDistanceToNow, isValid } from "date-fns";
import { Target, ArrowUpRight } from "lucide-react";

interface LeadsFeedProps {
  leads: LeadRecord[];
  loading?: boolean;
}

const SOURCE_COLORS: Record<string, string> = {
  instagram: "bg-[rgba(236,72,153,0.15)] text-pink-400",
  facebook: "bg-[rgba(59,130,246,0.15)] text-blue-400",
  "facebook ads": "bg-[rgba(59,130,246,0.15)] text-blue-400",
  referral: "bg-[rgba(139,92,246,0.15)] text-violet-400",
  youtube: "bg-[rgba(230,0,0,0.2)] text-[#E60000]",
  organic: "bg-[rgba(16,185,129,0.15)] text-emerald-400",
  tiktok: "bg-[rgba(255,255,255,0.08)] text-white/60",
  email: "bg-[rgba(245,158,11,0.15)] text-amber-400",
  linkedin: "bg-[rgba(14,165,233,0.15)] text-sky-400",
};

function sourceChipClass(source: string): string {
  return SOURCE_COLORS[source.toLowerCase()] ?? "bg-[rgba(255,255,255,0.08)] text-white/50";
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = parseISO(dateStr);
    if (!isValid(d)) return "—";
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "—";
  }
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

const AVATAR_COLORS = [
  { bg: "rgba(230,0,0,0.2)", color: "#E60000" },
  { bg: "rgba(139,92,246,0.2)", color: "#a78bfa" },
  { bg: "rgba(16,185,129,0.2)", color: "#34d399" },
  { bg: "rgba(245,158,11,0.2)", color: "#fbbf24" },
  { bg: "rgba(59,130,246,0.2)", color: "#60a5fa" },
];

function avatarStyle(name: string) {
  const code = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length];
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <div className="h-9 w-9 flex-shrink-0 animate-pulse rounded-full" style={{ background: "rgba(255,255,255,0.07)" }} />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 w-32 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
        <div className="h-3 w-20 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
      </div>
      <div className="h-3 w-16 animate-pulse rounded" style={{ background: "rgba(255,255,255,0.07)" }} />
    </div>
  );
}

export default function LeadsFeed({ leads, loading = false }: LeadsFeedProps) {
  const recent = [...leads]
    .sort((a, b) => {
      const da = a.dateAdded ? parseISO(a.dateAdded).getTime() : 0;
      const db = b.dateAdded ? parseISO(b.dateAdded).getTime() : 0;
      return db - da;
    })
    .slice(0, 5);

  return (
    <div
      className="flex flex-col rounded-xl"
      style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ background: "rgba(230,0,0,0.12)" }}
          >
            <Target className="h-4 w-4 text-[#E60000]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Recent Leads</h2>
            <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
              5 most recently added
            </p>
          </div>
        </div>
        <button className="flex items-center gap-1 text-xs font-bold text-[#E60000] transition-opacity hover:opacity-70">
          View all
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Feed */}
      <div className="px-6">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
        ) : recent.length === 0 ? (
          <p className="py-12 text-center text-sm font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
            No leads found
          </p>
        ) : (
          recent.map((lead) => {
            const av = avatarStyle(lead.name || "?");
            return (
              <div
                key={lead.id}
                className="flex items-center gap-3 py-3.5 transition-colors"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
              >
                {/* Avatar */}
                <div
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: av.bg, color: av.color }}
                >
                  {lead.name ? getInitials(lead.name) : "?"}
                </div>

                {/* Name + source */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {lead.name || "Unknown Lead"}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {lead.source && (
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${sourceChipClass(lead.source)}`}>
                        {lead.source}
                      </span>
                    )}
                    {lead.setBy && (
                      <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.35)" }}>
                        via {lead.setBy}
                      </span>
                    )}
                  </div>
                </div>

                {/* Date */}
                <span className="flex-shrink-0 text-xs font-medium" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {formatDate(lead.dateAdded)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
