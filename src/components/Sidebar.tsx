"use client";

import React from "react";
import {
  Activity,
  Bot,
  CalendarRange,
  Command,
  ListTodo,
  Plus,
  X,
} from "lucide-react";
import type { Project, ProjectStatus } from "@/lib/types";
import { STATUS_META, StatusIcon } from "./StatusIcons";

export type ActiveView = "timeline" | "list" | "activity" | "api";

interface SidebarProps {
  activeView: ActiveView;
  onChangeView: (v: ActiveView) => void;
  projects: Project[];
  statusFilter: ProjectStatus | "all";
  onChangeStatusFilter: (s: ProjectStatus | "all") => void;
  onSelectProject: (p: Project) => void;
  onOpenNewProject: () => void;
  onOpenCommandPalette: () => void;
  aiUpdatesCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  onChangeView,
  projects,
  statusFilter,
  onChangeStatusFilter,
  onSelectProject,
  onOpenNewProject,
  onOpenCommandPalette,
  aiUpdatesCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const countsByStatus = projects.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});

  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    { id: "timeline", label: "Frise Roadmap", icon: <CalendarRange className="h-3.5 w-3.5" /> },
    { id: "list", label: "Liste Projets", icon: <ListTodo className="h-3.5 w-3.5" />, badge: projects.length },
    { id: "activity", label: "Activité & Logs", icon: <Activity className="h-3.5 w-3.5" />, badge: aiUpdatesCount },
    { id: "api", label: "API & Agents IA", icon: <Bot className="h-3.5 w-3.5" /> },
  ];

  const statusFilters: Array<ProjectStatus | "all"> = [
    "all",
    "in_progress",
    "planned",
    "backlog",
    "done",
  ];

  const content = (
    <aside className="flex h-full w-[232px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0F1115] select-none">
      {/* Workspace header */}
      <div className="flex h-12 items-center justify-between border-b border-white/[0.07] px-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#5E6AD2] text-[11px] font-semibold text-white">
            M
          </div>
          <span className="text-[13px] font-semibold tracking-[-0.02em] text-[#F3F4F6]">
            Meridian
          </span>
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
            LOCAL
          </span>
        </div>
        <button
          onClick={onCloseMobile}
          className="rounded p-1 text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick search / Command palette trigger */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={onOpenCommandPalette}
          className="flex w-full items-center justify-between rounded-md border border-white/[0.07] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#9CA3AF] transition-colors duration-150 hover:border-white/[0.14] hover:text-[#F3F4F6]"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3 w-3 text-[#6B7280]" />
            Rechercher…
          </span>
          <kbd className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#6B7280]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Main views */}
      <nav className="space-y-0.5 px-2 py-1" aria-label="Navigation principale">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onChangeView(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors duration-150 ${
                isActive
                  ? "bg-white/[0.08] font-medium text-[#F3F4F6]"
                  : "text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className={isActive ? "text-[#5E6AD2]" : "text-[#6B7280]"}>
                  {item.icon}
                </span>
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Status filter section */}
      <div className="mt-4 px-3">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium tracking-[0.04em] text-[#6B7280] uppercase">
            Filtres statut
          </span>
        </div>
        <div className="space-y-0.5">
          {statusFilters.map((st) => {
            const isActive = statusFilter === st;
            const count = st === "all" ? projects.length : countsByStatus[st] ?? 0;
            return (
              <button
                key={st}
                onClick={() => {
                  onChangeStatusFilter(st);
                  if (activeView !== "timeline" && activeView !== "list") {
                    onChangeView("timeline");
                  }
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-[12px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[#5E6AD2]/15 text-[#F3F4F6]"
                    : "text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
                }`}
              >
                <span className="flex items-center gap-2">
                  {st === "all" ? (
                    <span className="inline-block h-2.5 w-2.5 rounded-full border border-[#6B7280]" />
                  ) : (
                    <StatusIcon status={st} size={13} />
                  )}
                  {st === "all" ? "Tous les projets" : STATUS_META[st].label}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick jump projects */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col px-3">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium tracking-[0.04em] text-[#6B7280] uppercase">
            Projets
          </span>
          <button
            onClick={onOpenNewProject}
            className="rounded p-0.5 text-[#6B7280] transition-colors hover:bg-white/[0.08] hover:text-[#F3F4F6]"
            title="Nouveau projet (C)"
            aria-label="Nouveau projet"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1 space-y-0.5 overflow-y-auto pr-0.5 pb-3">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                onSelectProject(p);
                onCloseMobile();
              }}
              className="group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12px] text-[#9CA3AF] transition-colors hover:bg-white/[0.05] hover:text-[#F3F4F6]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: p.color }}
                />
                <span className="truncate">{p.name}</span>
              </span>
              <span className="ml-2 shrink-0 font-mono text-[10px] tabular-nums text-[#6B7280] group-hover:text-[#9CA3AF]">
                {p.progress}%
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Footer API status */}
      <div className="border-t border-white/[0.07] px-3.5 py-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-[#9CA3AF]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3FB950]" />
            API IA active
          </span>
          <span className="font-mono text-[10px] text-[#6B7280]">:3456</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full lg:block">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
