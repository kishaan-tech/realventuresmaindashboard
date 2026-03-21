"use client";

import { useState } from "react";
import { subDays } from "date-fns";
import { Database, Key, RefreshCw, Shield, Bell, Palette } from "lucide-react";
import PageShell from "@/components/PageShell";
import TopBar from "@/components/TopBar";
import { DateRange } from "@/components/DateRangePicker";

function SettingCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl p-6"
      style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.08)" }}
    >
      <div className="flex items-start gap-4">
        <div
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg"
          style={{ background: "rgba(230,0,0,0.12)" }}
        >
          <Icon className="h-5 w-5 text-[#E60000]" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <p className="mt-0.5 text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>
            {description}
          </p>
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </div>
  );
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.35)" }}>
        {label}
      </label>
      <div
        className="rounded-lg px-3 py-2 text-sm font-medium text-white font-mono"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        {value}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: subDays(new Date(), 29),
    end: new Date(),
  });

  return (
    <PageShell>
      <TopBar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        isRefreshing={false}
        loadingData={false}
        lastUpdated={null}
        onRefresh={() => {}}
      />

      <main className="flex-1 overflow-y-auto px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
          <p className="mt-1 text-sm font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
            Dashboard configuration and integrations
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SettingCard
            icon={Database}
            title="Airtable Integration"
            description="Connected to your Airtable base. All data is fetched in real-time via the Airtable REST API."
          >
            <div className="flex flex-col gap-3">
              <ReadonlyField label="Base ID" value="appWgvOpfi8Qmtmru" />
              <ReadonlyField label="API Key" value="pat••••••••••••••••••••••••" />
              <div className="flex items-center gap-2 mt-1">
                <div className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-xs font-semibold" style={{ color: "#4ade80" }}>
                  Connected
                </span>
              </div>
            </div>
          </SettingCard>

          <SettingCard
            icon={RefreshCw}
            title="Auto-Refresh"
            description="Data is automatically refreshed in the background to keep your dashboard current."
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium" style={{ color: "rgba(255,255,255,0.6)" }}>
                  Refresh interval
                </span>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold"
                  style={{ background: "rgba(230,0,0,0.12)", color: "#E60000" }}
                >
                  60 seconds
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium" style={{ color: "rgba(255,255,255,0.6)" }}>
                  Timestamp update
                </span>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold"
                  style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
                >
                  30 seconds
                </span>
              </div>
            </div>
          </SettingCard>

          <SettingCard
            icon={Key}
            title="Airtable Tables"
            description="Tables configured for this dashboard and their expected fields."
          >
            <div className="flex flex-col gap-2">
              {[
                { table: "Bookings", fields: "Lead Name, Start Time, Status, Set By, Closer, Showed Up?, Closed?, Cash Collected" },
                { table: "Transactions", fields: "Amount, Date, Status, Set By, Closed By, Setter Commission, Closer Commission" },
                { table: "Sales Reps", fields: "Rep Name, Email, Role, Set %, Close %" },
                { table: "Leads", fields: "Lead Name, Email, Phone, Source, Set By, Date Added" },
              ].map(({ table, fields }) => (
                <div
                  key={table}
                  className="rounded-lg p-3"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <p className="text-xs font-bold text-white">{table}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>
                    {fields}
                  </p>
                </div>
              ))}
            </div>
          </SettingCard>

          <div className="flex flex-col gap-5">
            <SettingCard
              icon={Shield}
              title="Security"
              description="API credentials are stored server-side in .env.local and never exposed to the browser."
            >
              <div
                className="rounded-lg p-3 text-xs font-medium"
                style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.15)", color: "rgba(74,222,128,0.9)" }}
              >
                All Airtable requests are proxied through Next.js API routes — your API key is kept secret.
              </div>
            </SettingCard>

            <SettingCard
              icon={Bell}
              title="Notifications"
              description="Alert settings for performance thresholds (coming soon)."
            >
              <div
                className="rounded-lg p-3 text-xs font-medium"
                style={{ background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.4)" }}
              >
                Notification preferences will be available in a future update.
              </div>
            </SettingCard>

            <SettingCard
              icon={Palette}
              title="Appearance"
              description="Dashboard theme and display preferences (coming soon)."
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white"
                  style={{ background: "rgba(230,0,0,0.12)", border: "1px solid rgba(230,0,0,0.3)" }}
                >
                  <div className="h-3 w-3 rounded-full bg-[#E60000]" />
                  Dark · Red
                </div>
              </div>
            </SettingCard>
          </div>
        </div>

        <div className="h-8" />
      </main>
    </PageShell>
  );
}
