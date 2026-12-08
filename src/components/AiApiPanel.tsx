"use client";

import React, { useState } from "react";
import { Bot, Check, Copy, Play, Terminal } from "lucide-react";
import type { HealthStatus, Project } from "@/lib/types";

interface AiApiPanelProps {
  projects: Project[];
  onAiSimulated: (projectId: string, summary: string) => Promise<void>;
}

export function AiApiPanel({ projects, onAiSimulated }: AiApiPanelProps) {
  const [selectedSlug, setSelectedSlug] = useState(projects[0]?.slug ?? "portfolio-v3");
  const [agentName, setAgentName] = useState("Claude Code");
  const [progress, setProgress] = useState(82);
  const [health, setHealth] = useState<HealthStatus>("on_track");
  const [summary, setSummary] = useState("Tests E2E validés et déploiement staging prêt");
  const [sending, setSending] = useState(false);
  const [responseJson, setResponseJson] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [snippetTab, setSnippetTab] = useState<"curl" | "powershell">("curl");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3456";

  const samplePayload = {
    project: selectedSlug,
    author: agentName,
    progress,
    health,
    summary,
    details: "Mise à jour envoyée automatiquement par l'agent via POST /api/ai/update.",
  };

  const curlSnippet = `curl -X POST ${origin}/api/ai/update \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(samplePayload, null, 2)}'`;

  const psSnippet = `$body = @{
  project  = "${selectedSlug}"
  author   = "${agentName}"
  progress = ${progress}
  health   = "${health}"
  summary  = "${summary}"
} | ConvertTo-Json

Invoke-RestMethod -Method Post \`
  -Uri "${origin}/api/ai/update" \`
  -ContentType "application/json" \`
  -Body $body`;

  const agentPrompt = `## Suivi Roadmap Local (Meridian)
Tu peux lire et mettre à jour ma frise chronologique locale sur ${origin}.
- Lire l'état complet : GET ${origin}/api/roadmap
- Mettre à jour un projet / jalon : POST ${origin}/api/ai/update
  Body JSON : { "project": "<slug ou nom>", "author": "<ton nom>", "progress": 0-100, "health": "on_track|at_risk|off_track", "status": "backlog|planned|in_progress|done", "summary": "Résumé court", "milestone": { "title": "Nom du jalon", "status": "todo|in_progress|done" } }
- Slugs disponibles : ${projects.map((p) => p.slug).join(", ")}
À la fin d'une tâche importante, mets à jour le projet correspondant avec un résumé factuel.`;

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/ai/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(samplePayload),
      });
      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
      if (res.ok && data.project?.id) {
        await onAiSimulated(data.project.id, summary);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#F3F4F6]">
              API Locale & Intégration Agents IA
            </h2>
            <p className="mt-1 text-[13px] text-[#9CA3AF]">
              Vos agents (Claude Code, Antigravity, Cursor, scripts) peuvent lire et mettre à jour la frise en temps réel via HTTP local.
            </p>
          </div>
          <button
            onClick={() => copyText("prompt", agentPrompt)}
            className="inline-flex items-center gap-2 rounded-md bg-[#5E6AD2] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#6C77E0]"
          >
            {copiedKey === "prompt" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedKey === "prompt" ? "Prompt copié !" : "Copier le prompt système IA"}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Simulator */}
          <form
            onSubmit={handleSimulate}
            className="space-y-4 rounded-lg border border-white/[0.07] bg-[#0F1115] p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[13px] font-semibold text-[#F3F4F6]">
                <Bot className="h-4 w-4 text-[#5E6AD2]" />
                Tester un appel IA en direct
              </span>
              <span className="rounded bg-[#3FB950]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#3FB950]">
                POST /api/ai/update
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">Projet cible (slug)</label>
                <select
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="w-full rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[#9CA3AF]">Agent IA</label>
                  <input
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#9CA3AF]">Santé</label>
                  <select
                    value={health}
                    onChange={(e) => setHealth(e.target.value as HealthStatus)}
                    className="w-full rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
                  >
                    <option value="on_track">En bonne voie</option>
                    <option value="at_risk">À risque</option>
                    <option value="off_track">Hors piste</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[#9CA3AF]">Nouvelle progression</span>
                  <span className="font-mono text-[#F3F4F6]">{progress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.1] accent-[#5E6AD2]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-[#9CA3AF]">Résumé de l&apos;update</label>
                <input
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-md border border-white/[0.08] bg-[#15181F] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] outline-none focus:border-[#5E6AD2]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-white/[0.08] px-3 py-2 text-[12px] font-medium text-[#F3F4F6] transition-colors hover:bg-[#5E6AD2] hover:text-white disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {sending ? "Envoi en cours…" : "Exécuter l'appel IA maintenant"}
            </button>

            {responseJson && (
              <pre className="max-h-40 overflow-auto rounded-md border border-[#3FB950]/25 bg-[#0A0B0E] p-2.5 font-mono text-[10px] text-[#3FB950]">
                {responseJson}
              </pre>
            )}
          </form>

          {/* Snippets (Tabbed so Endpoints card fits cleanly above 900px fold) */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-lg border border-white/[0.07] bg-[#0F1115] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-md border border-white/[0.07] bg-[#15181F] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSnippetTab("curl")}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 transition-colors ${
                      snippetTab === "curl"
                        ? "bg-white/[0.1] font-medium text-[#F3F4F6]"
                        : "text-[#9CA3AF] hover:text-white"
                    }`}
                  >
                    <Terminal className="h-3 w-3" /> cURL / WSL
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnippetTab("powershell")}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 transition-colors ${
                      snippetTab === "powershell"
                        ? "bg-white/[0.1] font-medium text-[#F3F4F6]"
                        : "text-[#9CA3AF] hover:text-white"
                    }`}
                  >
                    <Terminal className="h-3 w-3" /> PowerShell
                  </button>
                </div>
                <button
                  onClick={() =>
                    copyText(snippetTab, snippetTab === "curl" ? curlSnippet : psSnippet)
                  }
                  className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white"
                >
                  {copiedKey === snippetTab ? (
                    <Check className="h-3 w-3 text-[#3FB950]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copier
                </button>
              </div>
              <pre className="overflow-x-auto rounded-md bg-[#0A0B0E] p-3.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words text-[#D1D5DB]">
                {snippetTab === "curl" ? curlSnippet : psSnippet}
              </pre>
            </div>

            <div className="rounded-lg border border-white/[0.07] bg-[#0F1115] p-4">
              <div className="mb-2 text-[12px] font-medium text-[#E5E7EB]">
                Endpoints disponibles
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center gap-2 text-[#9CA3AF]">
                  <span className="w-12 text-[#3FB950]">GET</span>
                  <span className="text-[#F3F4F6]">/api/roadmap</span>
                  <span className="font-sans text-[#6B7280]">— Snapshot complet</span>
                </div>
                <div className="flex items-center gap-2 text-[#9CA3AF]">
                  <span className="w-12 text-[#5E6AD2]">POST</span>
                  <span className="text-[#F3F4F6]">/api/ai/update</span>
                  <span className="font-sans text-[#6B7280]">— MAJ projet + jalon + log IA</span>
                </div>
                <div className="flex items-center gap-2 text-[#9CA3AF]">
                  <span className="w-12 text-[#3FB950]">GET</span>
                  <span className="text-[#F3F4F6]">/api/ai/schema</span>
                  <span className="font-sans text-[#6B7280]">— Découverte auto pour agents</span>
                </div>
                <div className="flex items-center gap-2 text-[#9CA3AF]">
                  <span className="w-12 text-[#D29922]">PATCH</span>
                  <span className="text-[#F3F4F6]">/api/projects/:id</span>
                  <span className="font-sans text-[#6B7280]">— Édition directe d&apos;un projet</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
