"use client";

import {
  CalendarDays,
  ExternalLink,
  Kanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Radar,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/actions/auth";
import type { PipelineLite, UserLite } from "@/lib/types";
import { Logo } from "./brand";
import { NewLeadDialog } from "./new-lead-dialog";
import { Avatar, cn } from "./ui";

type Props = {
  children: ReactNode;
  user: { name: string; email: string; role: string };
  pipelines: PipelineLite[];
  team: UserLite[];
  counts: { tasksDue: number; callsToday: number };
};

export function Shell({ children, user, pipelines, team, counts }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => setMobileOpen(false), [pathname]);

  const nav = [
    { href: "/", label: "Painel", icon: LayoutDashboard },
    { href: "/pipeline", label: "Pipeline", icon: Kanban },
    { href: "/leads", label: "Leads", icon: Users },
    { href: "/prospeccao", label: "Prospecção", icon: Radar },
    { href: "/agenda", label: "Agenda", icon: CalendarDays, badge: counts.callsToday, badgeTone: "gold" },
    { href: "/tarefas", label: "Tarefas", icon: ListChecks, badge: counts.tasksDue, badgeTone: "rose" },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <nav className="mt-2 flex-1 space-y-0.5 px-3">
        <p className="px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">Comercial</p>
        {nav.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white/90",
              )}
            >
              <item.icon className={cn("size-[18px]", active ? "text-gold-400" : "text-white/40 group-hover:text-white/70")} />
              <span className="flex-1">{item.label}</span>
              {!!item.badge && (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 py-px text-center text-[10px] font-bold tabular",
                    item.badgeTone === "rose" ? "bg-rose-500/90 text-white" : "bg-gold-500 text-ink",
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
        <p className="px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">Sistema</p>
        <Link
          href="/configuracoes"
          className={cn(
            "group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition",
            isActive("/configuracoes") ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white/90",
          )}
        >
          <Settings className={cn("size-[18px]", isActive("/configuracoes") ? "text-gold-400" : "text-white/40")} />
          Configurações
        </Link>
        <a
          href="/aplicacao"
          target="_blank"
          className="group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-white/55 transition hover:bg-white/[0.04] hover:text-white/90"
        >
          <ExternalLink className="size-[18px] text-white/40" />
          Formulário público
        </a>
      </nav>
      <div className="m-3 flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
        <Avatar name={user.name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-white">{user.name}</p>
          <p className="truncate text-[11px] text-white/40">{user.role === "ADMIN" ? "Administradora" : "Equipe"}</p>
        </div>
        <form action={logoutAction}>
          <button className="rounded-md p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white" title="Sair">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-ink lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-ink shadow-pop">
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-md p-1.5 text-white/60 hover:bg-white/10">
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-line/80 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button onClick={() => setMobileOpen(true)} className="-ml-1 rounded-lg p-2 text-ink hover:bg-line-2 lg:hidden" aria-label="Menu">
            <Menu className="size-5" />
          </button>
          <form
            className="relative max-w-md flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(q.trim() ? `/leads?q=${encodeURIComponent(q.trim())}` : "/leads");
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar lead por nome, telefone, @…"
              className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-subtle focus:border-gold-400 focus:ring-4 focus:ring-gold-100"
            />
          </form>
          <div className="ml-auto">
            <NewLeadDialog pipelines={pipelines} team={team} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
