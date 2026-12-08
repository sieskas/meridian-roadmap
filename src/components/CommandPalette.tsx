"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bot, CalendarRange, Plus, Search } from "lucide-react";
import type { Project, ZoomLevel } from "@/lib/types";
import type { ActiveView } from "./Sidebar";
import { StatusIcon } from "./StatusIcons";

interface CommandPaletteProps {
  open: boolean;
  projects: Project[];
  onClose: () => void;
  onSelectProject: (p: Project) => void;
  onOpenNewProject: () => void;
  onChangeView: (v: ActiveView) => void;
  onChangeZoom: (z: ZoomLevel) => void;
}

export function CommandPalette({
  open,
  projects,
  onClose,
  onSelectProject,
  onOpenNewProject,
  onChangeView,
  onChangeZoom,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
    );
  }, [projects, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Palette de commandes"
        className="relative z-10 w-full max-w-[520px] overflow-hidden rounded-xl border border-white/[0.12] bg-[#15181F] shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-4 py-3">
          <Search className="h-4 w-4 text-[#6B7280]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Aller à un projet, une vue ou une action…"
            className="w-full bg-transparent text-[13px] text-[#F3F4F6] outline-none placeholder:text-[#6B7280]"
          />
          <kbd className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#6B7280]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          <div className="px-2 py-1 text-[10px] font-medium tracking-[0.04em] text-[#6B7280] uppercase">
            Actions rapides
          </div>
          <button
            onClick={() => {
              onClose();
              onOpenNewProject();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-[#E5E7EB] hover:bg-white/[0.06]"
          >
            <Plus className="h-3.5 w-3.5 text-[#5E6AD2]" />
            Créer un nouveau projet
          </button>
          <button
            onClick={() => {
              onChangeView("api");
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-[#E5E7EB] hover:bg-white/[0.06]"
          >
            <Bot className="h-3.5 w-3.5 text-[#5E6AD2]" />
            Ouvrir l&apos;API &amp; Simulateur Agents IA
          </button>
          <button
            onClick={() => {
              onChangeView("timeline");
              onChangeZoom("weeks");
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-[#E5E7EB] hover:bg-white/[0.06]"
          >
            <CalendarRange className="h-3.5 w-3.5 text-[#9CA3AF]" />
            Zoom Frise : Semaines
          </button>

          <div className="mt-2 px-2 py-1 text-[10px] font-medium tracking-[0.04em] text-[#6B7280] uppercase">
            Projets ({filteredProjects.length})
          </div>
          {filteredProjects.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                onSelectProject(p);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] text-[#E5E7EB] hover:bg-white/[0.06]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <StatusIcon status={p.status} size={13} />
                <span className="truncate">{p.name}</span>
              </span>
              <span className="font-mono text-[11px] text-[#6B7280]">
                {p.progress}%
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
