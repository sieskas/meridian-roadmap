"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import type { Project, ProjectStatus } from "@/lib/types";
import { formatShortDateFr } from "@/lib/date-utils";
import {
  HealthBadge,
  PriorityIcon,
  STATUS_META,
  StatusIcon,
} from "./StatusIcons";

interface ProjectListViewProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
}

const STATUS_ORDER: ProjectStatus[] = [
  "in_progress",
  "planned",
  "backlog",
  "paused",
  "done",
  "canceled",
];

export function ProjectListView({
  projects,
  onSelectProject,
}: ProjectListViewProps) {
  const grouped = STATUS_ORDER.map((status) => ({
    status,
    items: projects.filter((p) => p.status === status),
  })).filter((g) => g.items.length > 0);

  if (grouped.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-10 text-[13px] text-[#6B7280]">
        Aucun projet à afficher.
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {grouped.map((group) => (
        <section key={group.status} className="border-b border-white/[0.06]">
          <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-white/[0.05] bg-[#0F1115] px-5 py-2">
            <StatusIcon status={group.status} size={14} />
            <span className="text-[12px] font-medium text-[#E5E7EB]">
              {STATUS_META[group.status].label}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
              {group.items.length}
            </span>
          </div>

          <div className="divide-y divide-white/[0.04]">
            {group.items.map((p) => {
              const doneMs = p.milestones.filter((m) => m.status === "done").length;
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="group flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-white/[0.025] sm:flex-nowrap"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: p.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-[#F3F4F6] group-hover:text-white">
                          {p.name}
                        </span>
                        <span className="hidden rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-[#6B7280] md:inline">
                          {p.slug}
                        </span>
                        {p.latestUpdate?.source === "ai" && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#5E6AD2]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#9DA5F0]">
                            <Sparkles className="h-2.5 w-2.5" />
                            {p.latestUpdate.author}
                          </span>
                        )}
                      </div>
                      {p.summary && (
                        <p className="mt-0.5 truncate text-[12px] text-[#6B7280]">
                          {p.summary}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <PriorityIcon priority={p.priority} />
                    <HealthBadge health={p.health} />
                    <div className="hidden w-24 items-center gap-2 md:flex">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                        />
                      </div>
                      <span className="w-7 text-right font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                        {p.progress}%
                      </span>
                    </div>
                    <span className="hidden font-mono text-[11px] tabular-nums text-[#6B7280] lg:inline">
                      {doneMs}/{p.milestones.length} jalons
                    </span>
                    <span className="w-32 text-right font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                      {formatShortDateFr(p.startDate)} → {formatShortDateFr(p.targetDate)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
