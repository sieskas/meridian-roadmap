"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import type { Milestone, Project, ZoomLevel } from "@/lib/types";
import {
  addDays,
  buildTimelineColumns,
  computeTimelineRange,
  diffDays,
  formatShortDateFr,
  getTodayIso,
} from "@/lib/date-utils";
import {
  HealthBadge,
  MilestoneDiamond,
  PriorityIcon,
  StatusIcon,
} from "./StatusIcons";

interface TimelineViewProps {
  projects: Project[];
  zoom: ZoomLevel;
  pulsingProjectIds: Set<string>;
  scrollToTodaySignal: number;
  onSelectProject: (project: Project) => void;
  onUpdateProjectDates: (
    projectId: string,
    startDate: string,
    targetDate: string
  ) => Promise<void>;
  onToggleMilestone: (milestone: Milestone) => Promise<void>;
}

interface DragState {
  projectId: string;
  mode: "move" | "resize-left" | "resize-right";
  startClientX: number;
  origStart: string;
  origTarget: string;
  deltaDays: number;
}

export function TimelineView({
  projects,
  zoom,
  pulsingProjectIds,
  scrollToTodaySignal,
  onSelectProject,
  onUpdateProjectDates,
  onToggleMilestone,
}: TimelineViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoveredMilestone, setHoveredMilestone] = useState<{
    milestone: Milestone;
    projectColor: string;
    x: number;
    y: number;
  } | null>(null);

  const todayIso = getTodayIso();

  const allDates = useMemo(() => {
    const out: string[] = [];
    for (const p of projects) {
      out.push(p.startDate, p.targetDate);
      for (const m of p.milestones) out.push(m.targetDate);
    }
    return out;
  }, [projects]);

  const range = useMemo(() => computeTimelineRange(allDates, zoom), [allDates, zoom]);
  const { groups, ticks } = useMemo(
    () => buildTimelineColumns(range, zoom),
    [range, zoom]
  );

  const todayX = useMemo(
    () => diffDays(range.startDate, todayIso) * range.pxPerDay,
    [range, todayIso]
  );

  // Center on Today on initial load, zoom change, viewport resize, or "Aujourd'hui" button click
  useEffect(() => {
    const centerOnToday = (smooth: boolean) => {
      const el = scrollRef.current;
      if (!el) return;
      const isMobile = el.clientWidth < 640;
      const stickyCol = isMobile ? 156 : 356;
      const viewportCanvasWidth = Math.max(180, el.clientWidth - stickyCol);
      const anchorRatio = isMobile ? 0.58 : 0.44;
      const targetScroll = Math.max(0, todayX - viewportCanvasWidth * anchorRatio);
      el.scrollTo({ left: targetScroll, behavior: smooth ? "smooth" : "auto" });
    };

    centerOnToday(scrollToTodaySignal > 0);
    const onResize = () => centerOnToday(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [zoom, todayX, scrollToTodaySignal]);

  // Global mouse listeners for smooth drag-to-move / resize
  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: MouseEvent) => {
      const dx = e.clientX - drag.startClientX;
      const deltaDays = Math.round(dx / range.pxPerDay);
      setDrag((prev) => (prev ? { ...prev, deltaDays } : null));
    };

    const handleUp = () => {
      setDrag((current) => {
        if (!current) return null;
        if (current.deltaDays !== 0) {
          let nextStart = current.origStart;
          let nextTarget = current.origTarget;
          if (current.mode === "move") {
            nextStart = addDays(current.origStart, current.deltaDays);
            nextTarget = addDays(current.origTarget, current.deltaDays);
          } else if (current.mode === "resize-left") {
            const candidate = addDays(current.origStart, current.deltaDays);
            nextStart = candidate <= current.origTarget ? candidate : current.origTarget;
          } else if (current.mode === "resize-right") {
            const candidate = addDays(current.origTarget, current.deltaDays);
            nextTarget = candidate >= current.origStart ? candidate : current.origStart;
          }
          void onUpdateProjectDates(current.projectId, nextStart, nextTarget);
        }
        return null;
      });
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [drag, range.pxPerDay, onUpdateProjectDates]);

  const toggleExpand = (projectId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const getEffectiveDates = (project: Project) => {
    if (!drag || drag.projectId !== project.id) {
      return { start: project.startDate, target: project.targetDate };
    }
    if (drag.mode === "move") {
      return {
        start: addDays(drag.origStart, drag.deltaDays),
        target: addDays(drag.origTarget, drag.deltaDays),
      };
    }
    if (drag.mode === "resize-left") {
      const candidate = addDays(drag.origStart, drag.deltaDays);
      return {
        start: candidate <= drag.origTarget ? candidate : drag.origTarget,
        target: drag.origTarget,
      };
    }
    const candidate = addDays(drag.origTarget, drag.deltaDays);
    return {
      start: drag.origStart,
      target: candidate >= drag.origStart ? candidate : drag.origStart,
    };
  };

  if (projects.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
        <p className="text-[14px] font-medium text-[#F3F4F6]">
          Aucun projet sur la frise pour le moment
        </p>
        <p className="mt-1.5 max-w-md text-[12px] leading-relaxed text-[#6B7280]">
          Appuyez sur <kbd className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-[11px] text-[#9CA3AF]">C</kbd> ou cliquez sur <span className="text-[#D1D5DB]">+ Projet</span>, ou demandez à Claude / Gemini d&apos;ajouter vos projets via <code className="font-mono text-[#9CA3AF]">POST /api/projects</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        ref={scrollRef}
        className="relative flex-1 overflow-auto"
      >
        <div
          className="relative flex min-h-full flex-col"
          style={{ width: `${range.totalWidth + 356}px` }}
        >
          {/* Sticky Timeline Header */}
          <div className="sticky top-0 z-40 flex border-b border-white/[0.07] bg-[#0F1115]">
            {/* Sticky Top-Left Corner */}
            <div className="sticky left-0 z-50 flex h-[54px] w-[156px] shrink-0 items-end justify-between border-r border-white/[0.07] bg-[#0F1115] px-3 pb-2 sm:w-[356px] sm:px-4">
              <span className="text-[11px] font-medium tracking-[0.04em] text-[#6B7280] uppercase">
                Projets ({projects.length})
              </span>
              <span className="hidden font-mono text-[10px] text-[#6B7280] sm:inline">
                Avancement
              </span>
            </div>

            {/* 2-Tier Date Columns Header */}
            <div
              className="relative h-[54px] shrink-0"
              style={{ width: `${range.totalWidth}px` }}
            >
              {/* Top Tier: Groups (Months / Quarters / Years) */}
              <div className="relative h-[26px] border-b border-white/[0.05]">
                {groups.map((g) => (
                  <div
                    key={g.key}
                    className={`absolute top-0 bottom-0 flex items-center border-r border-white/[0.05] text-[11px] font-medium capitalize ${
                      g.isCurrent ? "text-[#F3F4F6]" : "text-[#6B7280]"
                    }`}
                    style={{ left: `${g.left}px`, width: `${g.width}px` }}
                  >
                    <span className="sticky left-[168px] inline-block truncate px-2.5 sm:left-[368px]">
                      {g.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom Tier: Ticks (Weeks / Months / Quarters) */}
              <div className="relative h-[28px]">
                {ticks.map((t) => (
                  <div
                    key={t.key}
                    className={`absolute top-0 bottom-0 flex items-center gap-1 border-r border-white/[0.05] font-mono text-[10px] tabular-nums ${
                      t.isCurrent
                        ? "bg-[#5E6AD2]/[0.07] font-medium text-[#F3F4F6]"
                        : "text-[#6B7280]"
                    }`}
                    style={{ left: `${t.left}px`, width: `${t.width}px` }}
                  >
                    <span className="sticky left-[164px] inline-flex items-center gap-1 truncate px-2 capitalize sm:left-[364px]">
                      <span>{t.label}</span>
                      {t.sublabel && zoom === "quarters" && (
                        <span className="hidden truncate text-[9px] text-[#525866] sm:inline">
                          {t.sublabel}
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>

              {/* Today Pill in Header */}
              <div
                className="pointer-events-none absolute bottom-0 z-30 -translate-x-1/2"
                style={{ left: `${todayX}px` }}
              >
                <div className="rounded-t-[3px] bg-[#E5534B] px-1.5 py-[1px] font-mono text-[9px] font-semibold tracking-tight text-white">
                  AUJ
                </div>
              </div>
            </div>
          </div>

          {/* Rows Container + Full-Height Vertical Gridlines + Today Hairline */}
          <div className="relative flex-1">
            {/* Background Vertical Gridlines Layer */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 left-[156px] sm:left-[356px]"
              style={{ width: `${range.totalWidth}px` }}
            >
              {ticks.map((t) => (
                <div
                  key={`grid-${t.key}`}
                  className={`absolute top-0 bottom-0 border-r ${
                    t.isCurrent
                      ? "border-white/[0.06] bg-white/[0.012]"
                      : "border-white/[0.04]"
                  }`}
                  style={{ left: `${t.left}px`, width: `${t.width}px` }}
                />
              ))}

              {/* Today vertical hairline */}
              <div
                className="absolute top-0 bottom-0 z-20 w-[1px] bg-[#E5534B]/80"
                style={{ left: `${todayX}px` }}
              />
            </div>

            {/* Project Rows */}
            {projects.map((project) => {
              const isExpanded = expandedIds.has(project.id);
              const isDragging = drag?.projectId === project.id;
              const isPulsing = pulsingProjectIds.has(project.id);
              const { start, target } = getEffectiveDates(project);

              const barLeft = diffDays(range.startDate, start) * range.pxPerDay;
              const barDurationDays = Math.max(3, diffDays(start, target) + 1);
              const barWidth = Math.max(52, barDurationDays * range.pxPerDay);

              return (
                <div key={project.id} className="border-b border-white/[0.05]">
                  {/* Main Project Row */}
                  <div className="group/row flex h-[58px] items-center transition-colors hover:bg-white/[0.018]">
                    {/* Sticky Left Project Cell */}
                    <div className="sticky left-0 z-30 flex h-full w-[156px] shrink-0 items-center justify-between border-r border-white/[0.07] bg-[#0A0B0E] px-2.5 transition-colors group-hover/row:bg-[#0E1015] sm:w-[356px] sm:px-3.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <button
                          onClick={() => toggleExpand(project.id)}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#6B7280] transition-colors hover:bg-white/[0.08] hover:text-[#F3F4F6]"
                          aria-label={isExpanded ? "Replier les jalons" : "Afficher les jalons"}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <StatusIcon status={project.status} size={14} />

                        <button
                          onClick={() => onSelectProject(project)}
                          className="min-w-0 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12px] font-medium text-[#F3F4F6] group-hover/row:text-white sm:text-[13px]">
                              {project.name}
                            </span>
                            {project.latestUpdate?.source === "ai" && (
                              <span
                                title={`Dernière MAJ IA par ${project.latestUpdate.author}`}
                                className="hidden shrink-0 text-[#5E6AD2] sm:inline-flex"
                              >
                                <Sparkles className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <div className="hidden items-center gap-2 text-[11px] text-[#6B7280] sm:flex">
                            <span className="font-mono text-[10px]">
                              {formatShortDateFr(start)} → {formatShortDateFr(target)}
                            </span>
                          </div>
                        </button>
                      </div>

                      <div className="ml-1.5 flex shrink-0 items-center gap-2">
                        <div className="hidden w-4 justify-center sm:flex">
                          <PriorityIcon priority={project.priority} />
                        </div>
                        <HealthBadge health={project.health} compact />
                        <span className="hidden w-8 text-right font-mono text-[11px] tabular-nums text-[#9CA3AF] sm:inline-block">
                          {project.progress}%
                        </span>
                      </div>
                    </div>

                    {/* Timeline Bar Canvas */}
                    <div
                      className="relative h-full shrink-0"
                      style={{ width: `${range.totalWidth}px` }}
                    >
                      <div
                        className={`group/bar absolute top-[9px] h-[32px] rounded-[6px] border bg-[#15181F] transition-colors select-none ${
                          isDragging
                            ? "z-30 border-[#5E6AD2] bg-[#1A1E28] cursor-grabbing"
                            : "z-10 border-white/[0.1] hover:border-white/[0.22] cursor-grab"
                        } ${isPulsing ? "ai-bar-pulse border-[#5E6AD2]" : ""}`}
                        style={{
                          left: `${barLeft}px`,
                          width: `${barWidth}px`,
                        }}
                        onMouseDown={(e) => {
                          if ((e.target as HTMLElement).dataset.handle) return;
                          if ((e.target as HTMLElement).dataset.milestone) return;
                          e.preventDefault();
                          setDrag({
                            projectId: project.id,
                            mode: "move",
                            startClientX: e.clientX,
                            origStart: project.startDate,
                            origTarget: project.targetDate,
                            deltaDays: 0,
                          });
                        }}
                        onDoubleClick={() => onSelectProject(project)}
                      >
                        {/* Colored Left Accent Strip */}
                        <div
                          className="absolute top-0 bottom-0 left-0 w-[3px] rounded-l-[5px]"
                          style={{ backgroundColor: project.color }}
                        />

                        {/* Inner Progress Fill */}
                        <div
                          className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-[5px] transition-all duration-200"
                          style={{
                            width: `${project.progress}%`,
                            backgroundColor: project.color,
                            opacity: 0.16,
                          }}
                        />

                        {/* Bar Label + Progress (completely unobstructed) */}
                        <div className="pointer-events-none relative flex h-full items-center justify-between gap-2 overflow-hidden px-2.5">
                          <span className="truncate text-[12px] font-medium text-[#E5E7EB]">
                            {project.name}
                          </span>
                          {barWidth > 125 && (
                            <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#9CA3AF]">
                              {project.progress}%
                            </span>
                          )}
                        </div>

                        {/* Left Resize Handle */}
                        <div
                          data-handle="left"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setDrag({
                              projectId: project.id,
                              mode: "resize-left",
                              startClientX: e.clientX,
                              origStart: project.startDate,
                              origTarget: project.targetDate,
                              deltaDays: 0,
                            });
                          }}
                          className="absolute top-0 bottom-0 -left-1 w-2.5 cursor-ew-resize opacity-0 transition-opacity group-hover/bar:opacity-100"
                        >
                          <div className="mx-auto mt-2 h-4 w-[2px] rounded-full bg-white/40" />
                        </div>

                        {/* Right Resize Handle */}
                        <div
                          data-handle="right"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setDrag({
                              projectId: project.id,
                              mode: "resize-right",
                              startClientX: e.clientX,
                              origStart: project.startDate,
                              origTarget: project.targetDate,
                              deltaDays: 0,
                            });
                          }}
                          className="absolute top-0 right-[-4px] bottom-0 w-2.5 cursor-ew-resize opacity-0 transition-opacity group-hover/bar:opacity-100"
                        >
                          <div className="mx-auto mt-2 h-4 w-[2px] rounded-full bg-white/40" />
                        </div>

                        {/* Live Floating Date Pill While Dragging */}
                        {isDragging && (
                          <div className="pointer-events-none absolute -top-7 left-1/2 z-50 -translate-x-1/2 rounded border border-[#5E6AD2]/50 bg-[#15181F] px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-[#F3F4F6] shadow-lg">
                            {formatShortDateFr(start)} → {formatShortDateFr(target)}
                          </div>
                        )}
                      </div>

                      {/* Milestone Diamonds pinned along the bottom rail of the bar (zero text collision) */}
                      {project.milestones.map((ms) => {
                        const msX = diffDays(range.startDate, ms.targetDate) * range.pxPerDay;
                        return (
                          <button
                            key={ms.id}
                            data-milestone="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              void onToggleMilestone(ms);
                            }}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setHoveredMilestone({
                                milestone: ms,
                                projectColor: project.color,
                                x: rect.left + rect.width / 2,
                                y: rect.top,
                              });
                            }}
                            onMouseLeave={() => setHoveredMilestone(null)}
                            className="absolute top-[41px] z-10 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0A0B0E] transition-transform duration-150 hover:z-20 hover:scale-125"
                            style={{ left: `${msX}px` }}
                            aria-label={`Jalon ${ms.title} (${ms.targetDate})`}
                          >
                            <MilestoneDiamond status={ms.status} color={project.color} size={10} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expanded Milestones Sub-Rows */}
                  {isExpanded && (
                    <div className="bg-[#0C0D11]">
                      {project.milestones.length === 0 ? (
                        <div className="flex h-9 items-center">
                          <div className="sticky left-0 z-30 flex h-full w-[156px] items-center border-r border-white/[0.07] bg-[#0C0D11] pl-8 text-[11px] text-[#6B7280] sm:w-[356px] sm:pl-10">
                            Aucun jalon défini
                          </div>
                        </div>
                      ) : (
                        project.milestones.map((ms) => {
                          const msX = diffDays(range.startDate, ms.targetDate) * range.pxPerDay;
                          return (
                            <div
                              key={`sub-${ms.id}`}
                              className="flex h-[36px] items-center border-t border-white/[0.03] hover:bg-white/[0.02]"
                            >
                              <div className="sticky left-0 z-30 flex h-full w-[156px] shrink-0 items-center justify-between border-r border-white/[0.07] bg-[#0C0D11] pr-2.5 pl-7 sm:w-[356px] sm:pr-3.5 sm:pl-10">
                                <button
                                  onClick={() => void onToggleMilestone(ms)}
                                  className="flex min-w-0 items-center gap-2 text-left"
                                >
                                  <MilestoneDiamond status={ms.status} color={project.color} size={10} />
                                  <span
                                    className={`truncate text-[12px] ${
                                      ms.status === "done"
                                        ? "text-[#8B949E] line-through decoration-[#525866]"
                                        : "text-[#D1D5DB]"
                                    }`}
                                  >
                                    {ms.title}
                                  </span>
                                </button>
                                <span className="ml-2 hidden shrink-0 font-mono text-[10px] tabular-nums text-[#6B7280] sm:inline">
                                  {formatShortDateFr(ms.targetDate)}
                                </span>
                              </div>
                              <div
                                className="relative h-full shrink-0"
                                style={{ width: `${range.totalWidth}px` }}
                              >
                                <div
                                  className="absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5"
                                  style={{ left: `${msX - 5}px` }}
                                >
                                  <MilestoneDiamond status={ms.status} color={project.color} size={10} />
                                  <span className="rounded border border-white/[0.06] bg-[#15181F] px-1.5 py-0.5 text-[10px] whitespace-nowrap text-[#9CA3AF]">
                                    {ms.title}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Milestone Tooltip */}
      {hoveredMilestone && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full pb-2"
          style={{ left: `${hoveredMilestone.x}px`, top: `${hoveredMilestone.y}px` }}
        >
          <div className="rounded-md border border-white/[0.12] bg-[#15181F] px-2.5 py-1.5 shadow-xl">
            <div className="flex items-center gap-1.5">
              <MilestoneDiamond
                status={hoveredMilestone.milestone.status}
                color={hoveredMilestone.projectColor}
                size={9}
              />
              <span className="text-[12px] font-medium text-[#F3F4F6]">
                {hoveredMilestone.milestone.title}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[#9CA3AF]">
              <span>{formatShortDateFr(hoveredMilestone.milestone.targetDate)}</span>
              <span>·</span>
              <span>
                {hoveredMilestone.milestone.status === "done"
                  ? "Terminé"
                  : hoveredMilestone.milestone.status === "in_progress"
                    ? "En cours"
                    : "À faire"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
