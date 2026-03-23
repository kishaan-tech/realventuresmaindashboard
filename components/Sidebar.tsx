"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Users,
  Target,
  TrendingUp,
  Settings,
  AlertTriangle,
  BadgeDollarSign,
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
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all"
      style={
        isActive
          ? { background: "rgba(230,0,0,0.12)", color: "#E60000", boxShadow: "inset 3px 0 0 #E60000" }
          : { color: "rgba(255,255,255,0.5)" }
      }
      onMouseEnter={(e) => {
        if (!isActive) {
          (e.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.04)";
          (e.currentTarget as HTMLAnchorElement).style.color = "#ffffff";
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          (e.currentTarget as HTMLAnchorElement).style.background = "";
          (e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.5)";
        }
      }}
    >
      <Icon className="h-4 w-4 flex-shrink-0" style={{ color: isActive ? "#E60000" : undefined }} />
      <span className="flex-1 truncate">{label}</span>
      {badge != null && badge > 0 && (
        <span
          className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
          style={{ background: "#E60000", boxShadow: "0 0 8px rgba(230,0,0,0.5)" }}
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
    { label: "Sales Reps",    icon: Users,            href: "/sales-reps"   },
    { label: "Leads",         icon: Target,           href: "/leads"        },
    { label: "Performance",   icon: TrendingUp,       href: "/performance"  },
    { label: "Commissions",   icon: BadgeDollarSign,  href: "/commissions"  },
    { label: "Overdue PCFs",  icon: AlertTriangle,    href: "/overdue-pcfs", badge: overdueCount },
  ];

  return (
    <aside
      className="flex h-screen w-64 flex-shrink-0 flex-col bg-[#121212]"
      style={{ borderRight: "1px solid rgba(255,255,255,0.06)" }}
    >
      {/* Brand */}
      <div
        className="flex items-center gap-3 px-5 py-4"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="relative h-11 w-11 flex-shrink-0">
          <Image
            src="/brand-academy-logo-v2.png"
            alt="Brand Academy Logo"
            fill
            className="object-contain mix-blend-screen drop-shadow-[0_0_8px_rgba(230,0,0,0.4)]"
          />
        </div>
        <div className="leading-tight min-w-0">
          <p className="text-sm font-bold tracking-wide text-white leading-tight">BRAND ACADEMY</p>
          <p className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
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
      <div className="px-3 py-4" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all"
          style={
            isActive("/settings")
              ? { background: "rgba(230,0,0,0.12)", color: "#E60000", boxShadow: "inset 3px 0 0 #E60000" }
              : { color: "rgba(255,255,255,0.5)" }
          }
          onMouseEnter={(e) => {
            if (!isActive("/settings")) {
              (e.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.04)";
              (e.currentTarget as HTMLAnchorElement).style.color = "#ffffff";
            }
          }}
          onMouseLeave={(e) => {
            if (!isActive("/settings")) {
              (e.currentTarget as HTMLAnchorElement).style.background = "";
              (e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.5)";
            }
          }}
        >
          <Settings className="h-4 w-4" style={{ color: isActive("/settings") ? "#E60000" : undefined }} />
          Settings
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ background: "rgba(230,0,0,0.3)", border: "1px solid rgba(230,0,0,0.5)" }}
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
