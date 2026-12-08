"use client";

import React, { useState } from "react";
import { Bot, User } from "lucide-react";
import type { ActivityUpdate } from "@/lib/types";
import { formatRelativeTimeFr } from "@/lib/date-utils";
import { HealthBadge } from "./StatusIcons";

interface ActivityFeedProps {
  updates: ActivityUpdate[];
  onJumpToProject: (projectId: string) => void;
}

export function ActivityFeed({ updates, onJumpToProject }: ActivityFeedProps) {
  const [filter, setFilter] = useState<"all" | "ai" | "human">("all");

  const filtered = updates.filter((u) => {
    if (filter === "all") return true;
    return u.source === filter;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#F3F4F6]">
              Journal d&apos;activité & Agents IA
            </h2>
            <p className="mt-0.5 text-[12px] text-[#9CA3AF]">
              Chronologie des mises à jour envoyées par vos agents IA et vos actions manuelles.
            </p>
          </div>
          <div className="inline-flex rounded-md border border-white/[0.07] bg-[#15181F] p-0.5 text-[12px]">
            {(
              [
                { id: "all", label: "Tout" },
                { id: "ai", label: "IA uniquement" },
                { id: "human", label: "Humain" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFilter(opt.id)}
                className={`rounded px-2.5 py-1 transition-colors ${
                  filter === opt.id
                    ? "bg-white/[0.1] font-medium text-[#F3F4F6]"
                    : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-[#6B7280]">
            Aucune activité enregistrée pour ce filtre.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((u) => (
              <div
                key={u.id}
                className="rounded-lg border border-white/[0.07] bg-[#0F1115] p-4 transition-colors hover:border-white/[0.12]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#E5E7EB]">
                      {u.source === "ai" ? (
                        <Bot className="h-3.5 w-3.5 text-[#5E6AD2]" />
                      ) : (
                        <User className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      )}
                      {u.author}
                    </span>
                    <button
                      onClick={() => onJumpToProject(u.projectId)}
                      className="flex items-center gap-1.5 text-[12px] font-medium text-[#9CA3AF] hover:text-white"
                    >
                      <span
                        className="h-2 w-2 rounded-[2px]"
                        style={{ backgroundColor: u.projectColor ?? "#5E6AD2" }}
                      />
                      {u.projectName ?? u.projectId}
                    </button>
                    {u.health && <HealthBadge health={u.health} />}
                    {typeof u.progressDelta === "number" && u.progressDelta !== 0 && (
                      <span
                        className={`font-mono text-[11px] ${
                          u.progressDelta > 0 ? "text-[#3FB950]" : "text-[#E5534B]"
                        }`}
                      >
                        {u.progressDelta > 0 ? `+${u.progressDelta}%` : `${u.progressDelta}%`}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#6B7280]">
                    {formatRelativeTimeFr(u.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-[13px] font-medium text-[#F3F4F6]">{u.summary}</p>
                {u.details && (
                  <p className="mt-1 text-[12px] leading-relaxed text-[#9CA3AF]">{u.details}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
