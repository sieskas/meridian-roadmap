"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { HealthStatus, PriorityLevel, ProjectStatus } from "@/lib/types";
import { addDays, getTodayIso } from "@/lib/date-utils";
import { PROJECT_COLORS } from "./StatusIcons";

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function NewProjectModal({
  open,
  onClose,
  onCreated,
}: NewProjectModalProps) {
  const today = getTodayIso();
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planned");
  const [health, setHealth] = useState<HealthStatus>("on_track");
  const [priority, setPriority] = useState<PriorityLevel>("medium");
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [startDate, setStartDate] = useState(today);
  const [targetDate, setTargetDate] = useState(addDays(today, 35));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Le nom du projet est obligatoire.");
      return;
    }
    if (targetDate < startDate) {
      setError("La date cible doit être postérieure à la date de début.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          summary: summary.trim(),
          status,
          health,
          priority,
          color,
          startDate,
          targetDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de créer le projet.");
        return;
      }
      setName("");
      setSummary("");
      await onCreated();
      onClose();
    } catch {
      setError("Erreur réseau lors de la création.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Nouveau projet"
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[480px] overflow-hidden rounded-xl border border-white/[0.12] bg-[#15181F] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-[#F3F4F6]">
            Nouveau projet
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#E5534B]/40 bg-[#E5534B]/10 px-3 py-2 text-[12px] text-[#F87171]"
            >
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] text-[#9CA3AF]">Nom du projet</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Migration API v2"
              className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-3 py-2 text-[13px] text-[#F3F4F6] outline-none placeholder:text-[#525866] focus:border-[#5E6AD2]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#9CA3AF]">Résumé</label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
              placeholder="Objectif principal et livrables attendus…"
              className="w-full resize-none rounded-md border border-white/[0.08] bg-[#0F1115] px-3 py-2 text-[12px] text-[#F3F4F6] outline-none placeholder:text-[#525866] focus:border-[#5E6AD2]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[11px] text-[#9CA3AF]">Statut</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                <option value="backlog">Backlog</option>
                <option value="planned">Planifié</option>
                <option value="in_progress">En cours</option>
                <option value="paused">En pause</option>
                <option value="done">Terminé</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9CA3AF]">Santé</label>
              <select
                value={health}
                onChange={(e) => setHealth(e.target.value as HealthStatus)}
                className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                <option value="on_track">En bonne voie</option>
                <option value="at_risk">À risque</option>
                <option value="off_track">Hors piste</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9CA3AF]">Priorité</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-2 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              >
                <option value="urgent">Urgente</option>
                <option value="high">Haute</option>
                <option value="medium">Moyenne</option>
                <option value="low">Basse</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] text-[#9CA3AF]">Date de début</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-2.5 py-1.5 font-mono text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9CA3AF]">Date cible</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-md border border-white/[0.08] bg-[#0F1115] px-2.5 py-1.5 font-mono text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] text-[#9CA3AF]">Couleur sur la frise</label>
            <div className="flex items-center gap-2">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    color === c
                      ? "scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#15181F]"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Couleur ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] bg-[#0F1115] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3 py-1.5 text-[12px] text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-[#5E6AD2] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#6C77E0] disabled:opacity-50"
          >
            {submitting ? "Création…" : "Créer le projet"}
          </button>
        </div>
      </form>
    </div>
  );
}
