"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Crosshair,
  Menu,
  Plus,
  Sparkles,
} from "lucide-react";
import type {
  Milestone,
  Project,
  ProjectStatus,
  RoadmapSnapshot,
  ZoomLevel,
} from "@/lib/types";
import { ActiveView, Sidebar } from "./Sidebar";
import { TimelineView } from "./TimelineView";
import { ProjectListView } from "./ProjectListView";
import { ProjectDrawer } from "./ProjectDrawer";
import { AiApiPanel } from "./AiApiPanel";
import { ActivityFeed } from "./ActivityFeed";
import { CommandPalette } from "./CommandPalette";
import { NewProjectModal } from "./NewProjectModal";

interface MeridianAppProps {
  initialSnapshot: RoadmapSnapshot;
}

export function MeridianApp({ initialSnapshot }: MeridianAppProps) {
  const [snapshot, setSnapshot] = useState<RoadmapSnapshot>(initialSnapshot);
  const [activeView, setActiveView] = useState<ActiveView>("timeline");
  const [zoom, setZoom] = useState<ZoomLevel>("months");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollToTodaySignal, setScrollToTodaySignal] = useState(0);
  const [pulsingProjectIds, setPulsingProjectIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ title: string; subtitle?: string } | null>(null);

  const latestUpdateIdRef = useRef<string | null>(
    initialSnapshot.updates[0]?.id ?? null
  );

  const showToast = useCallback((title: string, subtitle?: string) => {
    setToast({ title, subtitle });
    setTimeout(() => {
      setToast((curr) => (curr?.title === title ? null : curr));
    }, 3600);
  }, []);

  const triggerPulse = useCallback((projectId: string) => {
    setPulsingProjectIds((prev) => new Set(prev).add(projectId));
    setTimeout(() => {
      setPulsingProjectIds((prev) => {
        const next = new Set(prev);
        next.delete(projectId);
        return next;
      });
    }, 3200);
  }, []);

  const fetchSnapshot = useCallback(
    async (detectExternalAi = false) => {
      try {
        const res = await fetch("/api/roadmap", { cache: "no-store" });
        if (!res.ok) return;
        const data: RoadmapSnapshot = await res.json();
        setSnapshot(data);

        const newest = data.updates[0];
        if (detectExternalAi && newest && newest.id !== latestUpdateIdRef.current) {
          latestUpdateIdRef.current = newest.id;
          if (newest.source === "ai") {
            triggerPulse(newest.projectId);
            showToast(
              `MAJ IA · ${newest.author}`,
              `${newest.projectName ?? ""}: ${newest.summary}`
            );
          }
        } else if (newest) {
          latestUpdateIdRef.current = newest.id;
        }
      } catch {
        // ignore transient polling errors
      }
    },
    [showToast, triggerPulse]
  );

  // Live polling every 4s so external AI curl calls update the timeline automatically
  useEffect(() => {
    const interval = setInterval(() => {
      void fetchSnapshot(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchSnapshot]);

  // Global keyboard shortcuts: Ctrl/Cmd+K for Command Palette, C for New Project
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setNewModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredProjects = useMemo(() => {
    if (statusFilter === "all") return snapshot.projects;
    return snapshot.projects.filter((p) => p.status === statusFilter);
  }, [snapshot.projects, statusFilter]);

  const selectedProject = useMemo(
    () => snapshot.projects.find((p) => p.id === selectedProjectId) ?? null,
    [snapshot.projects, selectedProjectId]
  );

  const handlePatchProject = useCallback(
    async (projectId: string, patch: Record<string, unknown>) => {
      await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await fetchSnapshot(false);
    },
    [fetchSnapshot]
  );

  const handleUpdateProjectDates = useCallback(
    async (projectId: string, startDate: string, targetDate: string) => {
      // Optimistic local update for snappy drag
      setSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, startDate, targetDate } : p
        ),
      }));
      await handlePatchProject(projectId, { startDate, targetDate });
      showToast("Dates mises à jour", `${startDate} → ${targetDate}`);
    },
    [handlePatchProject, showToast]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      await fetchSnapshot(false);
      showToast("Projet supprimé");
    },
    [fetchSnapshot, showToast]
  );

  const handleAddMilestone = useCallback(
    async (projectId: string, title: string, targetDate: string) => {
      await fetch(`/api/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, targetDate, status: "todo" }),
      });
      await fetchSnapshot(false);
    },
    [fetchSnapshot]
  );

  const handleToggleMilestone = useCallback(
    async (milestone: Milestone) => {
      const nextStatus =
        milestone.status === "todo"
          ? "in_progress"
          : milestone.status === "in_progress"
            ? "done"
            : "todo";
      await fetch(`/api/milestones/${milestone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await fetchSnapshot(false);
    },
    [fetchSnapshot]
  );

  const handleDeleteMilestone = useCallback(
    async (milestoneId: string) => {
      await fetch(`/api/milestones/${milestoneId}`, { method: "DELETE" });
      await fetchSnapshot(false);
    },
    [fetchSnapshot]
  );

  const handleAiSimulated = useCallback(
    async (projectId: string, summary: string) => {
      await fetchSnapshot(false);
      triggerPulse(projectId);
      setActiveView("timeline");
      showToast("Frise mise à jour par l'IA", summary);
    },
    [fetchSnapshot, triggerPulse, showToast]
  );

  const viewTitle: Record<ActiveView, string> = {
    timeline: "Roadmap",
    list: "Projets",
    activity: "Activité",
    api: "API & Agents IA",
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0A0B0E] text-[#F3F4F6]">
      <Sidebar
        activeView={activeView}
        onChangeView={setActiveView}
        projects={snapshot.projects}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        onSelectProject={(p) => setSelectedProjectId(p.id)}
        onOpenNewProject={() => setNewModalOpen(true)}
        onOpenCommandPalette={() => setCmdOpen(true)}
        aiUpdatesCount={snapshot.stats.aiUpdatesCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Linear Workspace Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0F1115] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded p-1.5 text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <h1 className="text-[14px] font-semibold tracking-[-0.02em] text-[#F3F4F6]">
              {viewTitle[activeView]}
            </h1>

            {/* Compact inline status telemetry (no bloated KPI cards) */}
            <div className="hidden items-center gap-2 border-l border-white/[0.07] pl-3 text-[11px] text-[#9CA3AF] md:flex">
              <span className="font-mono tabular-nums text-[#F3F4F6]">
                {snapshot.stats.inProgress}
              </span>
              <span>en cours</span>
              <span className="text-white/[0.15]">·</span>
              <span className="font-mono tabular-nums text-[#F3F4F6]">
                {snapshot.stats.avgProgress}%
              </span>
              <span>moy.</span>
              {snapshot.stats.atRisk > 0 && (
                <>
                  <span className="text-white/[0.15]">·</span>
                  <span className="font-mono tabular-nums text-[#DB6D28]">
                    {snapshot.stats.atRisk} à surveiller
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeView === "timeline" && (
              <>
                {/* Zoom Segmented Control */}
                <div className="hidden items-center rounded-md border border-white/[0.07] bg-[#15181F] p-0.5 text-[11px] sm:inline-flex">
                  {(
                    [
                      { id: "weeks", label: "Semaines" },
                      { id: "months", label: "Mois" },
                      { id: "quarters", label: "Trimestres" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setZoom(opt.id)}
                      className={`rounded px-2 py-1 transition-colors ${
                        zoom === opt.id
                          ? "bg-white/[0.1] font-medium text-[#F3F4F6]"
                          : "text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setScrollToTodaySignal((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1 text-[12px] text-[#D1D5DB] transition-colors hover:border-white/[0.16] hover:text-white"
                  title="Centrer la frise sur aujourd'hui"
                  aria-label="Centrer la frise sur aujourd'hui"
                >
                  <Crosshair className="h-3.5 w-3.5 text-[#E5534B]" />
                  <span className="hidden sm:inline">Aujourd&apos;hui</span>
                </button>
              </>
            )}

            {activeView !== "api" ? (
              <button
                onClick={() => setActiveView("api")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1 text-[12px] text-[#D1D5DB] transition-colors hover:border-white/[0.16] hover:text-white"
                aria-label="Ouvrir l'API Agents IA"
              >
                <Bot className="h-3.5 w-3.5 text-[#5E6AD2]" />
                <span className="hidden sm:inline">API IA</span>
              </button>
            ) : (
              <button
                onClick={() => setActiveView("timeline")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1 text-[12px] text-[#D1D5DB] transition-colors hover:border-white/[0.16] hover:text-white"
              >
                <span>← Frise</span>
              </button>
            )}

            <button
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5E6AD2] px-2.5 py-1 text-[12px] font-medium text-white transition-colors hover:bg-[#6C77E0]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Projet</span>
            </button>
          </div>
        </header>

        {/* Compact Mobile Toolbar (Zoom + Telemetry) */}
        {activeView === "timeline" && (
          <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#0C0E12] px-3 py-1.5 sm:hidden">
            <span className="font-mono text-[11px] text-[#9CA3AF]">
              <strong className="text-[#F3F4F6]">{snapshot.stats.inProgress}</strong> en cours ·{" "}
              <strong className="text-[#F3F4F6]">{snapshot.stats.avgProgress}%</strong>
            </span>
            <div className="inline-flex rounded border border-white/[0.08] bg-[#15181F] p-0.5 text-[10px]">
              {(
                [
                  { id: "weeks", label: "Sem." },
                  { id: "months", label: "Mois" },
                  { id: "quarters", label: "Trim." },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setZoom(opt.id)}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    zoom === opt.id
                      ? "bg-white/[0.12] font-medium text-[#F3F4F6]"
                      : "text-[#9CA3AF]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Workspace View */}
        {activeView === "timeline" && (
          <TimelineView
            projects={filteredProjects}
            zoom={zoom}
            pulsingProjectIds={pulsingProjectIds}
            scrollToTodaySignal={scrollToTodaySignal}
            onSelectProject={(p: Project) => setSelectedProjectId(p.id)}
            onUpdateProjectDates={handleUpdateProjectDates}
            onToggleMilestone={handleToggleMilestone}
          />
        )}

        {activeView === "list" && (
          <ProjectListView
            projects={filteredProjects}
            onSelectProject={(p) => setSelectedProjectId(p.id)}
          />
        )}

        {activeView === "activity" && (
          <ActivityFeed
            updates={snapshot.updates}
            onJumpToProject={(projectId) => setSelectedProjectId(projectId)}
          />
        )}

        {activeView === "api" && (
          <AiApiPanel
            projects={snapshot.projects}
            onAiSimulated={handleAiSimulated}
          />
        )}
      </main>

      {/* Slide-Over Project Inspector */}
      <ProjectDrawer
        project={selectedProject}
        updates={snapshot.updates}
        onClose={() => setSelectedProjectId(null)}
        onPatchProject={handlePatchProject}
        onDeleteProject={handleDeleteProject}
        onAddMilestone={handleAddMilestone}
        onToggleMilestone={handleToggleMilestone}
        onDeleteMilestone={handleDeleteMilestone}
      />

      {/* Command Palette */}
      <CommandPalette
        open={cmdOpen}
        projects={snapshot.projects}
        onClose={() => setCmdOpen(false)}
        onSelectProject={(p) => setSelectedProjectId(p.id)}
        onOpenNewProject={() => setNewModalOpen(true)}
        onChangeView={setActiveView}
        onChangeZoom={setZoom}
      />

      {/* New Project Modal */}
      <NewProjectModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreated={async () => {
          await fetchSnapshot(false);
          showToast("Nouveau projet ajouté à la frise");
        }}
      />

      {/* Subtle Bottom-Right Toast */}
      {toast && (
        <div className="fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-2.5 rounded-lg border border-[#5E6AD2]/35 bg-[#15181F] px-3.5 py-2.5 shadow-2xl">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5E6AD2]" />
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-[#F3F4F6]">{toast.title}</div>
            {toast.subtitle && (
              <div className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
                {toast.subtitle}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
