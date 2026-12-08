---
name: meridian-roadmap
description: >-
  Reads and updates the local Meridian roadmap (http://localhost:3456): inspect projects and
  milestones, create projects, update progress, status, health (on_track / at_risk / off_track),
  dates or milestones, and log AI activity updates directly on the live timeline.
---

# Meridian — Local Roadmap Skill for AI Agents

**Meridian** is a local Linear-inspired multi-project roadmap tracker with an interactive timeline and SQLite persistence (`data/meridian.db`).

- **Local URL:** `http://localhost:3456`
- **Live UI refresh:** polls every 4s and highlights updated project bars with an AI pulse + toast.

## 1. Check Server & List Project Slugs

Always read `/api/ai/schema` or `/api/roadmap` first to get exact project slugs and existing milestones.

```bash
curl -s http://localhost:3456/api/ai/schema
```

## 2. Update a Project, Milestone, or Post an AI Log (`POST /api/ai/update`)

```bash
curl -s -X POST http://localhost:3456/api/ai/update \
  -H "Content-Type: application/json" \
  -d '{
    "project": "my-project-slug",
    "author": "Claude Code",
    "progress": 75,
    "health": "on_track",
    "status": "in_progress",
    "summary": "Completed core API and tests",
    "milestone": { "title": "Core API", "status": "done" }
  }'
```

Supported fields:
- `project` *(required)*: `slug`, `id`, or project name
- `author`: agent name (e.g. `"Claude Code"`, `"Antigravity (Gemini)"`, `"Codex"`)
- `summary` / `details`: short factual update shown in the activity log & toast
- `progress`: `0`–`100`
- `status`: `backlog` | `planned` | `in_progress` | `paused` | `done` | `canceled`
- `health`: `on_track` | `at_risk` | `off_track`
- `startDate` / `targetDate`: `YYYY-MM-DD`
- `milestone`: `{ "title": "...", "status": "todo|in_progress|done", "targetDate": "YYYY-MM-DD" }` (upserts by title)

## 3. Other Endpoints

- `GET /api/roadmap` — Full snapshot (projects, milestones, recent updates, stats)
- `POST /api/projects` — Create a project
- `PATCH /api/projects/:id` / `DELETE /api/projects/:id` — Edit or delete a project
- `POST /api/projects/:id/milestones` — Add a milestone
- `PATCH /api/milestones/:id` / `DELETE /api/milestones/:id` — Update or delete a milestone
