"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Target,
  TrendingUp,
  Settings,
  AlertTriangle,
  BadgeDollarSign,
  LineChart,
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  badge?: number | null;
}

function NavLink({
  href,
  icon: Icon,
  label,
  isActive,
  badge,
}: NavItem & { isActive: boolean }) {
  const activeStyle: React.CSSProperties = {
    background: "color-mix(in srgb, var(--accent-active) 14%, transparent)",
    color: "var(--text)",
    boxShadow: "inset 3px 0 0 var(--accent-active)",
  };
  const inactiveStyle: React.CSSProperties = { color: "rgba(255,255,255,0.55)" };

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all hover:bg-white/[0.04] hover:text-white"
      style={isActive ? activeStyle : inactiveStyle}
    >
      <Icon
        className="h-4 w-4 flex-shrink-0"
        style={{ color: isActive ? "var(--accent-active)" : "rgba(255,255,255,0.55)" }}
      />
      <span className="flex-1 truncate">{label}</span>
      {badge != null && badge > 0 && (
        <span
          className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
          style={{ background: "var(--danger)", boxShadow: "0 0 10px color-mix(in srgb, var(--danger) 45%, transparent)" }}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [overdueCount, setOverdueCount] = useState<number | null>(null);

  // Fetch overdue count on mount so the badge stays live
  useEffect(() => {
    fetch("/api/overdue-pcfs")
      .then((r) => r.json())
      .then((data) => setOverdueCount(Array.isArray(data) ? data.length : 0))
      .catch(() => setOverdueCount(null));
  }, []);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  const navItems: NavItem[] = [
    { label: "Overview",      icon: LayoutDashboard,  href: "/"             },
    { label: "Bookings",      icon: CalendarDays,     href: "/bookings"     },
    { label: "Transactions",  icon: CreditCard,       href: "/transactions" },
    { label: "Leads",         icon: Target,           href: "/leads"        },
    { label: "Performance",      icon: TrendingUp,       href: "/performance"      },
    { label: "Advanced Metrics", icon: LineChart,        href: "/advanced-metrics" },
    { label: "Commissions",      icon: BadgeDollarSign,  href: "/commissions"      },
    { label: "Overdue PCFs",  icon: AlertTriangle,    href: "/overdue-pcfs", badge: overdueCount },
  ];

  return (
    <aside
      className="flex h-screen w-64 flex-shrink-0 flex-col"
      style={{ background: "var(--sidebar-bg)", borderRight: "1px solid var(--border)" }}
    >
      {/* Brand */}
      <div
        className="flex items-center gap-3 px-5 py-4"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="relative h-11 w-11 flex-shrink-0">
          <Image
            src="/real-ventures-logo.png"
            alt="Real Ventures Logo"
            fill
            sizes="44px"
            className="object-contain mix-blend-screen drop-shadow-[0_0_10px_rgba(245,194,66,0.22)]"
          />
        </div>
        <div className="leading-tight min-w-0">
          <p className="text-sm font-bold tracking-wide text-white leading-tight">REAL VENTURES</p>
          <p className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            Dashboard
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-5">
        <p
          className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.15em]"
          style={{ color: "rgba(255,255,255,0.3)" }}
        >
          Main Menu
        </p>
        {navItems.map(({ label, icon, href, badge }) => (
          <NavLink
            key={label}
            href={href}
            icon={icon}
            label={label}
            isActive={isActive(href)}
            badge={badge}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4" style={{ borderTop: "1px solid var(--border)" }}>
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all hover:bg-white/[0.04] hover:text-white"
          style={
            isActive("/settings")
              ? {
                  background: "color-mix(in srgb, var(--accent-active) 14%, transparent)",
                  color: "var(--text)",
                  boxShadow: "inset 3px 0 0 var(--accent-active)",
                }
              : { color: "rgba(255,255,255,0.55)" }
          }
        >
          <Settings
            className="h-4 w-4"
            style={{ color: isActive("/settings") ? "var(--accent-active)" : "rgba(255,255,255,0.55)" }}
          />
          Settings
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.09)",
              color: "rgba(255,255,255,0.9)",
            }}
          >
            A
          </div>
          <div className="leading-tight">
            <p className="text-xs font-semibold text-white">Admin</p>
            <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>View only</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
