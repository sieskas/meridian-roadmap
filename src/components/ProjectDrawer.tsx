"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  Calendar,
  Check,
  Copy,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import type {
  ActivityUpdate,
  HealthStatus,
  Milestone,
  PriorityLevel,
  Project,
  ProjectStatus,
} from "@/lib/types";
import { formatRelativeTimeFr, formatShortDateFr } from "@/lib/date-utils";
import {
  HEALTH_META,
  MilestoneDiamond,
  PRIORITY_META,
  PROJECT_COLORS,
  STATUS_META,
} from "./StatusIcons";

interface ProjectDrawerProps {
  project: Project | null;
  updates: ActivityUpdate[];
  onClose: () => void;
  onPatchProject: (projectId: string, patch: Record<string, unknown>) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onAddMilestone: (projectId: string, title: string, targetDate: string) => Promise<void>;
  onToggleMilestone: (milestone: Milestone) => Promise<void>;
  onDeleteMilestone: (milestoneId: string) => Promise<void>;
}

export function ProjectDrawer({
  project,
  updates,
  onClose,
  onPatchProject,
  onDeleteProject,
  onAddMilestone,
  onToggleMilestone,
  onDeleteMilestone,
}: ProjectDrawerProps) {
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [startDate, setStartDate] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [progress, setProgress] = useState(0);
  const [newMsTitle, setNewMsTitle] = useState("");
  const [newMsDate, setNewMsDate] = useState("");
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!project) return;
    setName(project.name);
    setSummary(project.summary);
    setStartDate(project.startDate);
    setTargetDate(project.targetDate);
    setProgress(project.progress);
    setNewMsDate(project.targetDate);
    setConfirmDelete(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [project, onClose]);

  if (!project) return null;

  const projectUpdates = updates.filter((u) => u.projectId === project.id);

  const handleCopySlug = async () => {
    await navigator.clipboard.writeText(project.slug);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 1500);
  };

  const handleAddMs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsTitle.trim()) return;
    await onAddMilestone(project.id, newMsTitle.trim(), newMsDate || project.targetDate);
    setNewMsTitle("");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-white/[0.08] bg-[#0F1115] shadow-2xl">
        {/* Header */}
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: project.color }}
            />
            <button
              onClick={handleCopySlug}
              className="flex items-center gap-1.5 rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:bg-white/[0.1] hover:text-white"
              title="Copier le slug pour l'API IA"
            >
              {project.slug}
              {copiedSlug ? (
                <Check className="h-3 w-3 text-[#3FB950]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="rounded p-1.5 text-[#6B7280] transition-colors hover:bg-[#E5534B]/15 hover:text-[#E5534B]"
                title="Supprimer le projet"
                aria-label="Supprimer le projet"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={async () => {
                  await onDeleteProject(project.id);
                  onClose();
                }}
                className="rounded bg-[#E5534B] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#d1433b]"
              >
                Confirmer suppression
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded p-1.5 text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-white"
              aria-label="Fermer le panneau"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Title & Description */}
          <div className="space-y-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name.trim() && name.trim() !== project.name) {
                  void onPatchProject(project.id, { name: name.trim() });
                }
              }}
              className="w-full bg-transparent text-[17px] font-semibold tracking-[-0.02em] text-[#F3F4F6] outline-none focus:rounded focus:bg-white/[0.04] focus:px-1.5"
              aria-label="Nom du projet"
            />
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              onBlur={() => {
                if (summary.trim() !== project.summary) {
                  void onPatchProject(project.id, { summary: summary.trim() });
                }
              }}
              rows={2}
              placeholder="Ajouter une description courte du projet…"
              className="w-full resize-none rounded-md border border-transparent bg-transparent text-[13px] leading-relaxed text-[#9CA3AF] outline-none placeholder:text-[#525866] focus:border-white/[0.1] focus:bg-[#15181F] focus:p-2 focus:text-[#F3F4F6]"
            />
          </div>

          {/* Properties Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/[0.07] bg-[#15181F]/60 p-3.5">
            <div>
              <label className="mb-1 block text-[11px] text-[#6B7280]">Statut</label>
              <select
                value={project.status}
                onChange={(e) =>
                  void onPatchProject(project.id, {
                    status: e.target.value as ProjectStatus,
                  })
                }
                className="w-full rounded border border-white/[0.08] bg-[#15181F] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                {(Object.keys(STATUS_META) as ProjectStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#6B7280]">Santé</label>
              <select
                value={project.health}
                onChange={(e) =>
                  void onPatchProject(project.id, {
                    health: e.target.value as HealthStatus,
                  })
                }
                className="w-full rounded border border-white/[0.08] bg-[#15181F] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                {(Object.keys(HEALTH_META) as HealthStatus[]).map((h) => (
                  <option key={h} value={h}>
                    {HEALTH_META[h].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#6B7280]">Priorité</label>
              <select
                value={project.priority}
                onChange={(e) =>
                  void onPatchProject(project.id, {
                    priority: e.target.value as PriorityLevel,
                  })
                }
                className="w-full rounded border border-white/[0.08] bg-[#15181F] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                {(Object.keys(PRIORITY_META) as PriorityLevel[]).map((pr) => (
                  <option key={pr} value={pr}>
                    {PRIORITY_META[pr].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#6B7280]">Couleur</label>
              <div className="flex items-center gap-1.5 pt-1">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => void onPatchProject(project.id, { color: c })}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      project.color === c ? "scale-115 ring-2 ring-white/80 ring-offset-1 ring-offset-[#15181F]" : "opacity-70 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Couleur ${c}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] text-[#6B7280]">
                <Calendar className="h-3 w-3" /> Début
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  if (val && val <= targetDate) {
                    void onPatchProject(project.id, { startDate: val });
                  }
                }}
                className="w-full rounded border border-white/[0.08] bg-[#15181F] px-2 py-1 font-mono text-[11px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] text-[#6B7280]">
                <Calendar className="h-3 w-3" /> Cible
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetDate(val);
                  if (val && val >= startDate) {
                    void onPatchProject(project.id, { targetDate: val });
                  }
                }}
                className="w-full rounded border border-white/[0.08] bg-[#15181F] px-2 py-1 font-mono text-[11px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              />
            </div>
          </div>

          {/* Progress Slider */}
          <div className="space-y-2 rounded-lg border border-white/[0.07] bg-[#15181F]/60 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#E5E7EB]">
                Progression
              </span>
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#F3F4F6]">
                {progress}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              onMouseUp={() => void onPatchProject(project.id, { progress })}
              onTouchEnd={() => void onPatchProject(project.id, { progress })}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.1] accent-[#5E6AD2]"
            />
          </div>

          {/* Milestones */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold tracking-[0.02em] text-[#E5E7EB] uppercase">
                Jalons ({project.milestones.length})
              </h3>
              <span className="text-[11px] text-[#6B7280]">
                Cliquer pour avancer le statut
              </span>
            </div>

            <div className="space-y-1">
              {project.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="group flex items-center justify-between rounded-md border border-white/[0.06] bg-[#15181F]/50 px-2.5 py-2 hover:border-white/[0.12]"
                >
                  <button
                    onClick={() => void onToggleMilestone(ms)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <MilestoneDiamond status={ms.status} color={project.color} size={11} />
                    <span
                      className={`truncate text-[12px] ${
                        ms.status === "done"
                          ? "text-[#6B7280] line-through"
                          : "text-[#F3F4F6]"
                      }`}
                    >
                      {ms.title}
                    </span>
                  </button>
                  <div className="ml-2 flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] tabular-nums text-[#6B7280]">
                      {formatShortDateFr(ms.targetDate)}
                    </span>
                    <button
                      onClick={() => void onDeleteMilestone(ms.id)}
                      className="rounded p-1 text-[#6B7280] opacity-0 transition-opacity hover:bg-white/[0.06] hover:text-[#E5534B] group-hover:opacity-100"
                      aria-label={`Supprimer le jalon ${ms.title}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMs} className="flex gap-1.5 pt-1">
              <input
                value={newMsTitle}
                onChange={(e) => setNewMsTitle(e.target.value)}
                placeholder="Nouveau jalon…"
                className="min-w-0 flex-1 rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] outline-none placeholder:text-[#525866] focus:border-[#5E6AD2]"
              />
              <input
                type="date"
                value={newMsDate}
                onChange={(e) => setNewMsDate(e.target.value)}
                className="w-[122px] rounded-md border border-white/[0.08] bg-[#15181F] px-2 py-1.5 font-mono text-[11px] text-[#9CA3AF] outline-none focus:border-[#5E6AD2]"
              />
              <button
                type="submit"
                className="flex items-center justify-center rounded-md bg-white/[0.08] px-2.5 text-[#F3F4F6] transition-colors hover:bg-[#5E6AD2]"
                aria-label="Ajouter un jalon"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Activity History */}
          <div className="space-y-2.5">
            <h3 className="text-[12px] font-semibold tracking-[0.02em] text-[#E5E7EB] uppercase">
              Historique & Mises à jour IA ({projectUpdates.length})
            </h3>
            {projectUpdates.length === 0 ? (
              <p className="text-[12px] text-[#6B7280]">
                Aucune mise à jour enregistrée pour ce projet.
              </p>
            ) : (
              <div className="space-y-2">
                {projectUpdates.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-md border border-white/[0.06] bg-[#15181F]/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#E5E7EB]">
                        {u.source === "ai" ? (
                          <Bot className="h-3.5 w-3.5 text-[#5E6AD2]" />
                        ) : (
                          <User className="h-3.5 w-3.5 text-[#9CA3AF]" />
                        )}
                        {u.author}
                      </span>
                      <span className="font-mono text-[10px] text-[#6B7280]">
                        {formatRelativeTimeFr(u.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] text-[#F3F4F6]">{u.summary}</p>
                    {u.details && (
                      <p className="mt-1 text-[11px] leading-relaxed text-[#9CA3AF]">
                        {u.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
