import crypto from "node:crypto";
import { getDb } from "./db";
import type {
  ActivityUpdate,
  HealthStatus,
  Milestone,
  MilestoneStatus,
  PriorityLevel,
  Project,
  ProjectStatus,
  RoadmapSnapshot,
} from "./types";

interface ProjectRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  health: HealthStatus;
  priority: PriorityLevel;
  color: string;
  lead: string;
  start_date: string;
  target_date: string;
  progress: number;
  auto_progress: number;
  tags_json: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface MilestoneRow {
  id: string;
  project_id: string;
  title: string;
  target_date: string;
  status: MilestoneStatus;
  description: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface UpdateRow {
  id: string;
  project_id: string;
  project_name?: string;
  project_slug?: string;
  project_color?: string;
  author: string;
  source: "human" | "ai";
  summary: string;
  details: string;
  health: HealthStatus | null;
  progress_delta: number | null;
  created_at: string;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48) || `projet-${crypto.randomBytes(3).toString("hex")}`;
}

function mapMilestone(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    targetDate: row.target_date,
    status: row.status,
    description: row.description,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapUpdate(row: UpdateRow): ActivityUpdate {
  return {
    id: row.id,
    projectId: row.project_id,
    projectName: row.project_name,
    projectSlug: row.project_slug,
    projectColor: row.project_color,
    author: row.author,
    source: row.source,
    summary: row.summary,
    details: row.details,
    health: row.health,
    progressDelta: row.progress_delta,
    createdAt: row.created_at,
  };
}

function safeParseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t) => typeof t === "string") : [];
  } catch {
    return [];
  }
}

export function getRoadmapSnapshot(): RoadmapSnapshot {
  const db = getDb();
  const projectRows = db
    .prepare("SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC")
    .all() as unknown as ProjectRow[];

  const milestoneRows = db
    .prepare("SELECT * FROM milestones ORDER BY target_date ASC, sort_order ASC")
    .all() as unknown as MilestoneRow[];

  const updateRows = db
    .prepare(`
      SELECT u.*, p.name as project_name, p.slug as project_slug, p.color as project_color
      FROM activity_updates u
      JOIN projects p ON p.id = u.project_id
      ORDER BY u.created_at DESC
      LIMIT 60
    `)
    .all() as unknown as UpdateRow[];

  const milestonesByProject = new Map<string, Milestone[]>();
  for (const row of milestoneRows) {
    const list = milestonesByProject.get(row.project_id) ?? [];
    list.push(mapMilestone(row));
    milestonesByProject.set(row.project_id, list);
  }

  const updates = updateRows.map(mapUpdate);
  const latestByProject = new Map<string, ActivityUpdate>();
  for (const u of updates) {
    if (!latestByProject.has(u.projectId)) {
      latestByProject.set(u.projectId, u);
    }
  }

  const projects: Project[] = projectRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    status: row.status,
    health: row.health,
    priority: row.priority,
    color: row.color,
    lead: row.lead,
    startDate: row.start_date,
    targetDate: row.target_date,
    progress: row.progress,
    autoProgress: Boolean(row.auto_progress),
    tags: safeParseTags(row.tags_json),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    milestones: milestonesByProject.get(row.id) ?? [],
    latestUpdate: latestByProject.get(row.id) ?? null,
  }));

  const activeProjects = projects.filter((p) => p.status !== "canceled");
  const avgProgress =
    activeProjects.length > 0
      ? Math.round(
          activeProjects.reduce((acc, p) => acc + p.progress, 0) / activeProjects.length
        )
      : 0;

  return {
    projects,
    updates,
    stats: {
      total: projects.length,
      inProgress: projects.filter((p) => p.status === "in_progress").length,
      done: projects.filter((p) => p.status === "done").length,
      atRisk: projects.filter(
        (p) => p.status !== "done" && (p.health === "at_risk" || p.health === "off_track")
      ).length,
      avgProgress,
      aiUpdatesCount: updates.filter((u) => u.source === "ai").length,
    },
    generatedAt: new Date().toISOString(),
  };
}

export function findProjectByIdentifier(identifier: string): ProjectRow | null {
  const db = getDb();
  const normalized = identifier.trim();
  const exact = db
    .prepare("SELECT * FROM projects WHERE id = ? OR slug = ? OR lower(name) = lower(?) LIMIT 1")
    .get(normalized, normalized, normalized) as unknown as ProjectRow | undefined;
  if (exact) return exact;

  const partial = db
    .prepare("SELECT * FROM projects WHERE lower(name) LIKE lower(?) OR lower(slug) LIKE lower(?) LIMIT 1")
    .get(`%${normalized}%`, `%${normalized}%`) as unknown as ProjectRow | undefined;
  return partial ?? null;
}

export function getProjectById(id: string): Project | null {
  const snap = getRoadmapSnapshot();
  return snap.projects.find((p) => p.id === id || p.slug === id) ?? null;
}

export interface CreateProjectInput {
  name: string;
  slug?: string;
  summary?: string;
  status?: ProjectStatus;
  health?: HealthStatus;
  priority?: PriorityLevel;
  color?: string;
  lead?: string;
  startDate: string;
  targetDate: string;
  progress?: number;
  tags?: string[];
  milestones?: Array<{ title: string; targetDate: string; status?: MilestoneStatus; description?: string }>;
}

export function createProject(input: CreateProjectInput): Project {
  const db = getDb();
  const now = new Date().toISOString();
  const id = `prj_${crypto.randomBytes(5).toString("hex")}`;
  let slug = input.slug ? slugify(input.slug) : slugify(input.name);

  const existingSlug = db.prepare("SELECT id FROM projects WHERE slug = ?").get(slug);
  if (existingSlug) {
    slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
  }

  const maxSort = db
    .prepare("SELECT COALESCE(MAX(sort_order), -1) as max_sort FROM projects")
    .get() as { max_sort: number };

  const progress = Math.max(0, Math.min(100, Math.round(input.progress ?? 0)));

  db.prepare(`
    INSERT INTO projects (
      id, slug, name, summary, status, health, priority, color, lead,
      start_date, target_date, progress, auto_progress, tags_json, sort_order,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    slug,
    input.name.trim(),
    (input.summary ?? "").trim(),
    input.status ?? "planned",
    input.health ?? "on_track",
    input.priority ?? "medium",
    input.color ?? "#5E6AD2",
    (input.lead ?? "Romain").trim(),
    input.startDate,
    input.targetDate,
    progress,
    0,
    JSON.stringify(input.tags ?? []),
    maxSort.max_sort + 1,
    now,
    now
  );

  if (input.milestones && input.milestones.length > 0) {
    const insertMs = db.prepare(`
      INSERT INTO milestones (
        id, project_id, title, target_date, status, description, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    input.milestones.forEach((m, idx) => {
      insertMs.run(
        `ms_${crypto.randomBytes(5).toString("hex")}`,
        id,
        m.title.trim(),
        m.targetDate,
        m.status ?? "todo",
        (m.description ?? "").trim(),
        idx,
        now,
        now
      );
    });
  }

  return getProjectById(id)!;
}

export interface UpdateProjectInput {
  name?: string;
  summary?: string;
  status?: ProjectStatus;
  health?: HealthStatus;
  priority?: PriorityLevel;
  color?: string;
  lead?: string;
  startDate?: string;
  targetDate?: string;
  progress?: number;
  autoProgress?: boolean;
  tags?: string[];
  sortOrder?: number;
}

export function updateProject(idOrSlug: string, patch: UpdateProjectInput): Project | null {
  const db = getDb();
  const existing = findProjectByIdentifier(idOrSlug);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextProgress =
    patch.progress !== undefined
      ? Math.max(0, Math.min(100, Math.round(patch.progress)))
      : existing.progress;

  db.prepare(`
    UPDATE projects SET
      name = ?,
      summary = ?,
      status = ?,
      health = ?,
      priority = ?,
      color = ?,
      lead = ?,
      start_date = ?,
      target_date = ?,
      progress = ?,
      auto_progress = ?,
      tags_json = ?,
      sort_order = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    patch.name !== undefined ? patch.name.trim() : existing.name,
    patch.summary !== undefined ? patch.summary.trim() : existing.summary,
    patch.status ?? existing.status,
    patch.health ?? existing.health,
    patch.priority ?? existing.priority,
    patch.color ?? existing.color,
    patch.lead !== undefined ? patch.lead.trim() : existing.lead,
    patch.startDate ?? existing.start_date,
    patch.targetDate ?? existing.target_date,
    nextProgress,
    patch.autoProgress !== undefined ? (patch.autoProgress ? 1 : 0) : existing.auto_progress,
    patch.tags !== undefined ? JSON.stringify(patch.tags) : existing.tags_json,
    patch.sortOrder !== undefined ? patch.sortOrder : existing.sort_order,
    now,
    existing.id
  );

  return getProjectById(existing.id);
}

export function deleteProject(idOrSlug: string): boolean {
  const db = getDb();
  const existing = findProjectByIdentifier(idOrSlug);
  if (!existing) return false;
  db.prepare("DELETE FROM projects WHERE id = ?").run(existing.id);
  return true;
}

export function syncAutoProgressIfEnabled(projectId: string) {
  const db = getDb();
  const project = db
    .prepare("SELECT auto_progress FROM projects WHERE id = ?")
    .get(projectId) as { auto_progress: number } | undefined;
  if (!project || !project.auto_progress) return;

  const milestones = db
    .prepare("SELECT status FROM milestones WHERE project_id = ?")
    .all(projectId) as Array<{ status: MilestoneStatus }>;
  if (milestones.length === 0) return;

  const score = milestones.reduce((acc, m) => {
    if (m.status === "done") return acc + 1;
    if (m.status === "in_progress") return acc + 0.5;
    return acc;
  }, 0);
  const progress = Math.round((score / milestones.length) * 100);
  db.prepare("UPDATE projects SET progress = ?, updated_at = ? WHERE id = ?").run(
    progress,
    new Date().toISOString(),
    projectId
  );
}

export function createMilestone(
  projectIdOrSlug: string,
  input: { title: string; targetDate: string; status?: MilestoneStatus; description?: string }
): Milestone | null {
  const db = getDb();
  const project = findProjectByIdentifier(projectIdOrSlug);
  if (!project) return null;

  const now = new Date().toISOString();
  const id = `ms_${crypto.randomBytes(5).toString("hex")}`;
  const maxSort = db
    .prepare("SELECT COALESCE(MAX(sort_order), -1) as max_sort FROM milestones WHERE project_id = ?")
    .get(project.id) as { max_sort: number };

  db.prepare(`
    INSERT INTO milestones (
      id, project_id, title, target_date, status, description, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    project.id,
    input.title.trim(),
    input.targetDate,
    input.status ?? "todo",
    (input.description ?? "").trim(),
    maxSort.max_sort + 1,
    now,
    now
  );

  syncAutoProgressIfEnabled(project.id);
  const row = db.prepare("SELECT * FROM milestones WHERE id = ?").get(id) as unknown as MilestoneRow;
  return mapMilestone(row);
}

export function updateMilestone(
  milestoneId: string,
  patch: { title?: string; targetDate?: string; status?: MilestoneStatus; description?: string }
): Milestone | null {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM milestones WHERE id = ?")
    .get(milestoneId) as unknown as MilestoneRow | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE milestones SET
      title = ?,
      target_date = ?,
      status = ?,
      description = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    patch.title !== undefined ? patch.title.trim() : existing.title,
    patch.targetDate ?? existing.target_date,
    patch.status ?? existing.status,
    patch.description !== undefined ? patch.description.trim() : existing.description,
    now,
    milestoneId
  );

  syncAutoProgressIfEnabled(existing.project_id);
  const row = db
    .prepare("SELECT * FROM milestones WHERE id = ?")
    .get(milestoneId) as unknown as MilestoneRow;
  return mapMilestone(row);
}

export function deleteMilestone(milestoneId: string): boolean {
  const db = getDb();
  const existing = db
    .prepare("SELECT project_id FROM milestones WHERE id = ?")
    .get(milestoneId) as { project_id: string } | undefined;
  if (!existing) return false;
  db.prepare("DELETE FROM milestones WHERE id = ?").run(milestoneId);
  syncAutoProgressIfEnabled(existing.project_id);
  return true;
}

export function logActivityUpdate(input: {
  projectId: string;
  author: string;
  source: "human" | "ai";
  summary: string;
  details?: string;
  health?: HealthStatus | null;
  progressDelta?: number | null;
}): ActivityUpdate {
  const db = getDb();
  const id = `upd_${crypto.randomBytes(5).toString("hex")}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO activity_updates (
      id, project_id, author, source, summary, details, health, progress_delta, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.projectId,
    input.author.trim() || "Agent IA",
    input.source,
    input.summary.trim(),
    (input.details ?? "").trim(),
    input.health ?? null,
    input.progressDelta ?? null,
    now
  );

  const row = db
    .prepare(`
      SELECT u.*, p.name as project_name, p.slug as project_slug, p.color as project_color
      FROM activity_updates u
      JOIN projects p ON p.id = u.project_id
      WHERE u.id = ?
    `)
    .get(id) as unknown as UpdateRow;

  return mapUpdate(row);
}

export interface AiUpdatePayload {
  project: string; // id, slug, or name
  author?: string; // e.g. "Claude Code", "Antigravity", "Cursor"
  summary?: string;
  details?: string;
  status?: ProjectStatus;
  health?: HealthStatus;
  progress?: number;
  startDate?: string;
  targetDate?: string;
  milestone?: {
    title: string;
    status?: MilestoneStatus;
    targetDate?: string;
    description?: string;
  };
}

export function applyAiAgentUpdate(payload: AiUpdatePayload): {
  project: Project;
  update: ActivityUpdate;
  milestoneUpdated: Milestone | null;
} | null {
  const db = getDb();
  const existing = findProjectByIdentifier(payload.project);
  if (!existing) return null;

  const previousProgress = existing.progress;
  const projectPatch: UpdateProjectInput = {};
  if (payload.status) projectPatch.status = payload.status;
  if (payload.health) projectPatch.health = payload.health;
  if (typeof payload.progress === "number") projectPatch.progress = payload.progress;
  if (payload.startDate) projectPatch.startDate = payload.startDate;
  if (payload.targetDate) projectPatch.targetDate = payload.targetDate;

  if (Object.keys(projectPatch).length > 0) {
    updateProject(existing.id, projectPatch);
  }

  let milestoneUpdated: Milestone | null = null;
  if (payload.milestone && payload.milestone.title) {
    const msRow = db
      .prepare("SELECT * FROM milestones WHERE project_id = ? AND lower(title) = lower(?) LIMIT 1")
      .get(existing.id, payload.milestone.title.trim()) as unknown as MilestoneRow | undefined;

    if (msRow) {
      milestoneUpdated = updateMilestone(msRow.id, {
        status: payload.milestone.status ?? msRow.status,
        targetDate: payload.milestone.targetDate ?? msRow.target_date,
        description: payload.milestone.description ?? msRow.description,
      });
    } else {
      milestoneUpdated = createMilestone(existing.id, {
        title: payload.milestone.title,
        targetDate: payload.milestone.targetDate ?? existing.target_date,
        status: payload.milestone.status ?? "in_progress",
        description: payload.milestone.description ?? "",
      });
    }
  }

  const refreshed = getProjectById(existing.id)!;
  const progressDelta = refreshed.progress - previousProgress;
  const autoSummary =
    payload.summary?.trim() ||
    (milestoneUpdated
      ? `Jalon "${milestoneUpdated.title}" passé à ${milestoneUpdated.status}`
      : `Mise à jour projet (${refreshed.progress}%)`);

  const update = logActivityUpdate({
    projectId: existing.id,
    author: payload.author?.trim() || "Agent IA",
    source: "ai",
    summary: autoSummary,
    details: payload.details ?? "",
    health: payload.health ?? refreshed.health,
    progressDelta: progressDelta !== 0 ? progressDelta : null,
  });

  return { project: refreshed, update, milestoneUpdated };
}
