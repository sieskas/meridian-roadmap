# Meridian — Local Roadmap & AI-Updatable Timeline

Logiciel local inspiré de **Linear** pour suivre la roadmap de plusieurs projets sur une frise chronologique interactive, avec une API HTTP locale conçue pour être appelée directement par vos agents IA (Claude Code, Antigravity / Gemini, Cursor, Codex, scripts).

## Fonctionnalités

- **Frise chronologique interactive** (style Linear dark mode) : drag & drop pour déplacer les dates, redimensionnement par les poignées gauche/droite, jalons cliquables sur le bord inférieur des barres, zoom `Semaines / Mois / Trimestres`, ligne `Aujourd'hui`.
- **Pulse IA en temps réel** : lorsqu'un agent appelle `POST /api/ai/update`, la barre concernée pulse en direct sur la frise avec une notification toast.
- **Tiroir inspecteur, Vue Liste groupée, Journal d'activité & Palette `Ctrl+K`** (`C` pour créer un projet).
- **Base de données SQLite intégrée** (`node:sqlite` natif Node 24) stockée dans `data/meridian.db` (exclue de Git).
- **Skill prêt à l'emploi pour vos agents IA** dans [`skills/meridian-roadmap/SKILL.md`](skills/meridian-roadmap/SKILL.md).

## Prérequis & Démarrage rapide

- **Node.js 22.5+ / 24+** (pour `node:sqlite`)

```bash
npm install
npm run dev
```

Ouvrir **http://localhost:3456**.

## API pour vos agents IA

- `GET http://localhost:3456/api/roadmap` — Lit tous les projets, jalons et mises à jour.
- `GET http://localhost:3456/api/ai/schema` — Liste les slugs disponibles et le schéma d'appel.
- `POST http://localhost:3456/api/ai/update` — Met à jour un projet (progression, statut, santé, dates, jalon) et enregistre un log IA.

Exemple :
```bash
curl -X POST http://localhost:3456/api/ai/update \
  -H "Content-Type: application/json" \
  -d '{
    "project": "portfolio-v3",
    "author": "Claude Code",
    "progress": 85,
    "health": "on_track",
    "summary": "Pipeline MDX terminé et testé",
    "milestone": { "title": "Pipeline MDX & RSS", "status": "done" }
  }'
```
