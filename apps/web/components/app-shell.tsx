"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  BarChart3,
  ClipboardList,
  Gauge,
  Handshake,
  Home,
  LayoutDashboard,
  Map,
  Settings,
  Tags,
  Users,
  Workflow
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads/discovery", label: "Lead Discovery", icon: Map },
  { href: "/leads", label: "Lead Pipeline", icon: ClipboardList },
  { href: "/properties", label: "Properties", icon: Home },
  { href: "/deals", label: "Deals / Offers", icon: Handshake },
  { href: "/buyers", label: "Buyers", icon: Users },
  { href: "/pipeline", label: "Pipeline Board", icon: Workflow },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/contracts", label: "Contracts", icon: Tags },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="glass-shell min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="border-b border-line/70 bg-[color:var(--bg-elevated)] backdrop-blur-xl lg:sticky lg:top-0 lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between gap-3 border-b border-line/70 px-5">
          <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-brand to-signal text-white shadow-[0_12px_28px_rgba(15,139,141,0.24)]">
            <Gauge size={20} aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-wide">TotalREI</div>
            <div className="text-xs text-slate-500">Acquisition CRM</div>
          </div>
          </div>
          <ThemeToggle />
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:block">
          {nav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/leads"
                ? pathname === "/leads" || (pathname.startsWith("/leads/") && !pathname.startsWith("/leads/discovery"))
                : pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "focus-ring flex h-10 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-medium transition",
                  active
                    ? "bg-gradient-to-r from-brand to-signal text-white shadow-[0_12px_30px_rgba(47,111,237,0.18)]"
                    : "text-muted hover:bg-field hover:text-ink"
                )}
              >
                <Icon size={17} aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden px-4 pb-4 lg:block">
          <div className="map-surface h-40 p-4">
            <div className="map-road left-6 top-12 w-36 rotate-12" />
            <div className="map-road left-4 top-28 w-44 -rotate-6" />
            <div className="map-road left-24 top-5 h-32 w-px rotate-[18deg]" />
            <div className="absolute left-10 top-16 h-2.5 w-2.5 rounded-full bg-rose-400 shadow-[0_0_24px_rgba(251,113,133,0.9)]" />
            <div className="absolute right-12 top-24 h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_24px_rgba(110,231,183,0.9)]" />
            <div className="absolute bottom-6 left-24 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_20px_rgba(252,211,77,0.9)]" />
            <div className="relative z-10 mt-20 text-xs font-semibold uppercase tracking-wide text-white/85">Cleveland acquisition map</div>
          </div>
        </div>
      </aside>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
