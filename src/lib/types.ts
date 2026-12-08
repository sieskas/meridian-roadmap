export type ProjectStatus =
  | "backlog"
  | "planned"
  | "in_progress"
  | "paused"
  | "done"
  | "canceled";

export type HealthStatus = "on_track" | "at_risk" | "off_track";

export type PriorityLevel = "urgent" | "high" | "medium" | "low";

export type MilestoneStatus = "todo" | "in_progress" | "done";

export type ZoomLevel = "weeks" | "months" | "quarters";

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  status: MilestoneStatus;
  description: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityUpdate {
  id: string;
  projectId: string;
  projectName?: string;
  projectSlug?: string;
  projectColor?: string;
  author: string;
  source: "human" | "ai";
  summary: string;
  details: string;
  health: HealthStatus | null;
  progressDelta: number | null;
  createdAt: string;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  health: HealthStatus;
  priority: PriorityLevel;
  color: string;
  lead: string;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  progress: number; // 0..100
  autoProgress: boolean;
  tags: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  milestones: Milestone[];
  latestUpdate?: ActivityUpdate | null;
}

export interface RoadmapSnapshot {
  projects: Project[];
  updates: ActivityUpdate[];
  stats: {
    total: number;
    inProgress: number;
    done: number;
    atRisk: number;
    avgProgress: number;
    aiUpdatesCount: number;
  };
  generatedAt: string;
}
