"use client";

import React from "react";
import type {
  HealthStatus,
  MilestoneStatus,
  PriorityLevel,
  ProjectStatus,
} from "@/lib/types";

export const STATUS_META: Record<
  ProjectStatus,
  { label: string; color: string; order: number }
> = {
  in_progress: { label: "En cours", color: "#D29922", order: 0 },
  planned: { label: "Planifié", color: "#8B949E", order: 1 },
  backlog: { label: "Backlog", color: "#6B7280", order: 2 },
  paused: { label: "En pause", color: "#7C8594", order: 3 },
  done: { label: "Terminé", color: "#3FB950", order: 4 },
  canceled: { label: "Annulé", color: "#525866", order: 5 },
};

export const HEALTH_META: Record<
  HealthStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  on_track: {
    label: "En bonne voie",
    color: "#3FB950",
    bg: "rgba(63, 185, 80, 0.1)",
    border: "rgba(63, 185, 80, 0.25)",
  },
  at_risk: {
    label: "À risque",
    color: "#DB6D28",
    bg: "rgba(219, 109, 40, 0.12)",
    border: "rgba(219, 109, 40, 0.28)",
  },
  off_track: {
    label: "Hors piste",
    color: "#E5534B",
    bg: "rgba(229, 83, 75, 0.12)",
    border: "rgba(229, 83, 75, 0.28)",
  },
};

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; color: string }
> = {
  urgent: { label: "Urgente", color: "#E5534B" },
  high: { label: "Haute", color: "#DB6D28" },
  medium: { label: "Moyenne", color: "#9CA3AF" },
  low: { label: "Basse", color: "#6B7280" },
};

export const PROJECT_COLORS = [
  "#5E6AD2",
  "#4B9CE2",
  "#3FB950",
  "#E09F3E",
  "#DB6D28",
  "#E5534B",
  "#A371F7",
  "#2EA8A8",
];

export function StatusIcon({
  status,
  size = 14,
}: {
  status: ProjectStatus;
  size?: number;
}) {
  switch (status) {
    case "backlog":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle
            cx="8"
            cy="8"
            r="6"
            stroke="#6B7280"
            strokeWidth="1.5"
            strokeDasharray="2.2 2.2"
          />
        </svg>
      );
    case "planned":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="#9CA3AF" strokeWidth="1.5" />
        </svg>
      );
    case "in_progress":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="#D29922" strokeWidth="1.5" />
          <path d="M8 2 A6 6 0 0 1 14 8 L8 8 Z" fill="#D29922" />
        </svg>
      );
    case "paused":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="#7C8594" strokeWidth="1.5" />
          <rect x="6" y="5.5" width="1.4" height="5" rx="0.5" fill="#7C8594" />
          <rect x="8.6" y="5.5" width="1.4" height="5" rx="0.5" fill="#7C8594" />
        </svg>
      );
    case "done":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" fill="#3FB950" fillOpacity="0.18" stroke="#3FB950" strokeWidth="1.3" />
          <path
            d="M5.2 8.2L7.1 10.1L10.9 6.2"
            stroke="#3FB950"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "canceled":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="#525866" strokeWidth="1.5" />
          <path d="M5.5 5.5L10.5 10.5" stroke="#525866" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function MilestoneDiamond({
  status,
  color = "#5E6AD2",
  size = 11,
}: {
  status: MilestoneStatus;
  color?: string;
  size?: number;
}) {
  const fill =
    status === "done"
      ? "#3FB950"
      : status === "in_progress"
        ? "#D29922"
        : "#15181F";
  const stroke =
    status === "done"
      ? "#3FB950"
      : status === "in_progress"
        ? "#D29922"
        : color;

  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <rect
        x="6"
        y="1"
        width="7"
        height="7"
        rx="1.2"
        transform="rotate(45 6 1)"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function PriorityIcon({ priority }: { priority: PriorityLevel }) {
  if (priority === "urgent") {
    return (
      <span
        className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#E5534B]/18 text-[10px] font-bold text-[#E5534B]"
        title="Priorité urgente"
      >
        !
      </span>
    );
  }
  const bars = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-label={`Priorité ${PRIORITY_META[priority].label}`}>
      <rect x="2" y="9" width="2.2" height="3" rx="0.6" fill={bars >= 1 ? "#9CA3AF" : "rgba(255,255,255,0.12)"} />
      <rect x="5.9" y="6" width="2.2" height="6" rx="0.6" fill={bars >= 2 ? "#9CA3AF" : "rgba(255,255,255,0.12)"} />
      <rect x="9.8" y="2.5" width="2.2" height="9.5" rx="0.6" fill={bars >= 3 ? "#DB6D28" : "rgba(255,255,255,0.12)"} />
    </svg>
  );
}

export function HealthBadge({
  health,
  compact = false,
}: {
  health: HealthStatus;
  compact?: boolean;
}) {
  const meta = HEALTH_META[health];
  if (compact) {
    return (
      <span
        className="inline-block h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: meta.color }}
        title={meta.label}
      />
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
      style={{
        color: meta.color,
        backgroundColor: meta.bg,
        border: `1px solid ${meta.border}`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}
