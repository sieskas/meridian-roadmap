import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "meridian.db");

let dbInstance: DatabaseSync | null = null;

function formatOffsetDate(daysOffset: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

function formatOffsetIso(hoursOffset: number): string {
  const date = new Date(Date.now() + hoursOffset * 3600 * 1000);
  return date.toISOString();
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'planned',
      health TEXT NOT NULL DEFAULT 'on_track',
      priority TEXT NOT NULL DEFAULT 'medium',
      color TEXT NOT NULL DEFAULT '#5E6AD2',
      lead TEXT NOT NULL DEFAULT 'Romain',
      start_date TEXT NOT NULL,
      target_date TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      auto_progress INTEGER NOT NULL DEFAULT 1,
      tags_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      target_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'todo',
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_updates (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      author TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'human',
      summary TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      health TEXT,
      progress_delta INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
    CREATE INDEX IF NOT EXISTS idx_updates_project ON activity_updates(project_id);
    CREATE INDEX IF NOT EXISTS idx_updates_created ON activity_updates(created_at DESC);
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) as count FROM projects").get() as { count: number };
  if (row.count > 0) return;

  const now = new Date().toISOString();
  const insertProject = db.prepare(`
    INSERT INTO projects (
      id, slug, name, summary, status, health, priority, color, lead,
      start_date, target_date, progress, auto_progress, tags_json, sort_order,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMilestone = db.prepare(`
    INSERT INTO milestones (
      id, project_id, title, target_date, status, description, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertUpdate = db.prepare(`
    INSERT INTO activity_updates (
      id, project_id, author, source, summary, details, health, progress_delta, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedProjects = [
    {
      id: "prj_portfolio",
      slug: "portfolio-v3",
      name: "Refonte Portfolio & Blog",
      summary: "Nouveau site personnel Next.js, articles MDX, dark mode architectural et déploiement Dokploy.",
      status: "in_progress",
      health: "on_track",
      priority: "high",
      color: "#5E6AD2",
      lead: "Romain",
      startDate: formatOffsetDate(-32),
      targetDate: formatOffsetDate(19),
      progress: 75,
      tags: ["Web", "Next.js", "Perso"],
      milestones: [
        { id: "ms_p1", title: "Audit Perf & SEO", date: formatOffsetDate(-22), status: "done", desc: "Lighthouse 99/100 sur toutes les routes." },
        { id: "ms_p2", title: "Design System Dark", date: formatOffsetDate(-10), status: "done", desc: "Tokens typographiques et grilles asymétriques." },
        { id: "ms_p3", title: "Pipeline MDX & RSS", date: formatOffsetDate(6), status: "in_progress", desc: "Syntax highlighting et flux RSS automatique." },
        { id: "ms_p4", title: "Mise en prod VPS", date: formatOffsetDate(18), status: "todo", desc: "Cutover DNS et monitoring SSL." },
      ],
    },
    {
      id: "prj_facture",
      slug: "facture-flow",
      name: "SaaS Facturation Freelance",
      summary: "Édition de devis/factures conformes Factur-X, relances automatiques et tableau de trésorerie.",
      status: "in_progress",
      health: "at_risk",
      priority: "urgent",
      color: "#E09F3E",
      lead: "Romain",
      startDate: formatOffsetDate(-21),
      targetDate: formatOffsetDate(45),
      progress: 42,
      tags: ["SaaS", "Stripe", "Produit"],
      milestones: [
        { id: "ms_f1", title: "Auth & Multi-tenant", date: formatOffsetDate(-11), status: "done", desc: "Sessions sécurisées et isolation workspace." },
        { id: "ms_f2", title: "Export PDF Factur-X", date: formatOffsetDate(9), status: "in_progress", desc: "Validation XML EN16931 en cours." },
        { id: "ms_f3", title: "Stripe Billing & Webhooks", date: formatOffsetDate(26), status: "todo", desc: "Plans mensuels et portail client." },
        { id: "ms_f4", title: "Beta privée (20 users)", date: formatOffsetDate(44), status: "todo", desc: "Onboarding des premiers freelances." },
      ],
    },
    {
      id: "prj_radar",
      slug: "radar-ai",
      name: "Agent Veille Tech & IA",
      summary: "Pipeline automatisé qui résume HN, Arxiv et GitHub Trending chaque matin dans un digest structuré.",
      status: "in_progress",
      health: "off_track",
      priority: "high",
      color: "#E5534B",
      lead: "Romain",
      startDate: formatOffsetDate(-26),
      targetDate: formatOffsetDate(7),
      progress: 35,
      tags: ["IA", "Agents", "Automation"],
      milestones: [
        { id: "ms_r1", title: "Connecteurs RSS & HN", date: formatOffsetDate(-16), status: "done", desc: "Déduplication et scoring par pertinence." },
        { id: "ms_r2", title: "Synthèse LLM & Clustering", date: formatOffsetDate(-2), status: "in_progress", desc: "Rate-limit API à corriger sur le batch nocturne." },
        { id: "ms_r3", title: "Livraison Digest Matinal", date: formatOffsetDate(7), status: "todo", desc: "Envoi automatique 07h30." },
      ],
    },
    {
      id: "prj_nas",
      slug: "nas-media-ops",
      name: "Automatisation NAS & Plex",
      summary: "Scripts et skills pour le tri automatique seedbox, le filtre filler anime et la maintenance Plex.",
      status: "done",
      health: "on_track",
      priority: "medium",
      color: "#3FB950",
      lead: "Romain",
      startDate: formatOffsetDate(-52),
      targetDate: formatOffsetDate(-6),
      progress: 100,
      tags: ["Infra", "HomeLab"],
      milestones: [
        { id: "ms_n1", title: "Tri auto Seedbox", date: formatOffsetDate(-38), status: "done", desc: "Classement films/séries sans intervention." },
        { id: "ms_n2", title: "Filtre Fillers Anime", date: formatOffsetDate(-20), status: "done", desc: "Archivage réversible vers _a_trier." },
        { id: "ms_n3", title: "Refresh Plex API", date: formatOffsetDate(-6), status: "done", desc: "Scan ciblé par bibliothèque." },
      ],
    },
    {
      id: "prj_kinetik",
      slug: "kinetik-ios",
      name: "Kinetik — Suivi Sport iOS",
      summary: "Application mobile minimaliste de suivi d'entraînements avec progression de charges et sync Apple Health.",
      status: "planned",
      health: "on_track",
      priority: "medium",
      color: "#4B9CE2",
      lead: "Romain",
      startDate: formatOffsetDate(11),
      targetDate: formatOffsetDate(78),
      progress: 20,
      tags: ["Mobile", "iOS"],
      milestones: [
        { id: "ms_k1", title: "Maquettes Figma", date: formatOffsetDate(16), status: "done", desc: "Écrans séance, historique et graphiques." },
        { id: "ms_k2", title: "Prototype Local-First", date: formatOffsetDate(40), status: "todo", desc: "Saisie ultra-rapide hors-ligne." },
        { id: "ms_k3", title: "Build TestFlight", date: formatOffsetDate(75), status: "todo", desc: "Première version sur iPhone." },
      ],
    },
    {
      id: "prj_godot",
      slug: "echo-drift-godot",
      name: "Echo Drift — Prototype Godot 4",
      summary: "Prototype de jeu 3D stylisé sous Godot 4 avec pipeline Blender -> glTF et shaders cel-shading.",
      status: "backlog",
      health: "on_track",
      priority: "low",
      color: "#A371F7",
      lead: "Romain",
      startDate: formatOffsetDate(32),
      targetDate: formatOffsetDate(115),
      progress: 10,
      tags: ["Godot", "3D", "Jeu"],
      milestones: [
        { id: "ms_g1", title: "GDD & Core Loop", date: formatOffsetDate(38), status: "done", desc: "Spécification des déplacements et caméra." },
        { id: "ms_g2", title: "Greybox & Contrôleur", date: formatOffsetDate(68), status: "todo", desc: "Physique et feeling de glisse." },
        { id: "ms_g3", title: "Vertical Slice", date: formatOffsetDate(110), status: "todo", desc: "Un niveau complet jouable." },
      ],
    },
  ];

  seedProjects.forEach((p, idx) => {
    insertProject.run(
      p.id,
      p.slug,
      p.name,
      p.summary,
      p.status,
      p.health,
      p.priority,
      p.color,
      p.lead,
      p.startDate,
      p.targetDate,
      p.progress,
      0,
      JSON.stringify(p.tags),
      idx,
      now,
      now
    );

    p.milestones.forEach((m, mIdx) => {
      insertMilestone.run(
        m.id,
        p.id,
        m.title,
        m.date,
        m.status,
        m.desc,
        mIdx,
        now,
        now
      );
    });
  });

  const seedUpdates = [
    {
      id: "upd_1",
      projectId: "prj_portfolio",
      author: "Claude Code",
      source: "ai",
      summary: "Composants MDX et coloration syntaxique Shiki intégrés",
      details: "Tests de build verts, temps de rendu SSR sous 40ms. Progression portée à 75%.",
      health: "on_track",
      delta: 12,
      createdAt: formatOffsetIso(-2),
    },
    {
      id: "upd_2",
      projectId: "prj_facture",
      author: "Antigravity",
      source: "ai",
      summary: "Blocage détecté sur la validation XML Factur-X (profil Basic WL)",
      details: "Deux champs TVA intracommunautaire manquent dans le générateur PDF. Statut passé à 'À risque'.",
      health: "at_risk",
      delta: 4,
      createdAt: formatOffsetIso(-5),
    },
    {
      id: "upd_3",
      projectId: "prj_radar",
      author: "Cursor Agent",
      source: "ai",
      summary: "Échec du cron nocturne suite à un rate-limit sur le batch Arxiv",
      details: "Nécessite d'ajouter une file avec backoff exponentiel avant le jalon Digest Matinal.",
      health: "off_track",
      delta: 0,
      createdAt: formatOffsetIso(-14),
    },
    {
      id: "upd_4",
      projectId: "prj_nas",
      author: "Romain",
      source: "human",
      summary: "Pipeline NAS & Plex validé en production",
      details: "Tous les jalons sont terminés et les skills fonctionnent sans erreur.",
      health: "on_track",
      delta: 15,
      createdAt: formatOffsetIso(-48),
    },
  ];

  for (const u of seedUpdates) {
    insertUpdate.run(
      u.id,
      u.projectId,
      u.author,
      u.source,
      u.summary,
      u.details,
      u.health,
      u.delta,
      u.createdAt
    );
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  initSchema(db);
  dbInstance = db;
  return db;
}
