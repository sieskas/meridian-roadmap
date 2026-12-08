# Meridian — Design System (`DESIGN.md`)

## Direction
Linear-inspired local project roadmap & AI-updatable timeline. Architectural dark mode built on a disciplined monochromatic surface ladder, razor-thin `1px` borders, tight typographic hierarchy, and restrained semantic accents. Zero drop-shadow bloat, zero decorative gradients, zero nested-card clutter.

## Surface Ladder & Tokens
- **Canvas (`--bg-canvas`)**: `#0A0B0E` (near-black cool carbon; never pure `#000000`)
- **Surface 1 (`--bg-surface-1`)**: `#0F1115` (sidebar rail, sticky headers)
- **Surface 2 (`--bg-surface-2`)**: `#15181F` (timeline bars, modals, drawers)
- **Surface 3 (`--bg-surface-3`)**: `#1C202A` (hover/active states, inputs)
- **Hairline Border (`--border-subtle`)**: `rgba(255, 255, 255, 0.07)`
- **Strong Border (`--border-strong`)**: `rgba(255, 255, 255, 0.14)`
- **Text Primary**: `#F3F4F6`
- **Text Secondary**: `#9CA3AF`
- **Text Muted**: `#6B7280`
- **Primary Accent**: `#5E6AD2` (Linear indigo-violet — reserved for active focus, primary CTA, AI pulse)
- **Semantic Statuses (desaturated)**:
  - Done / On Track: `#3FB950`
  - In Progress: `#D29922`
  - At Risk: `#DB6D28`
  - Off Track / Today Marker: `#E5534B`

## Typography
- **UI Sans**: `Geist` (tight tracking `-0.02em` on headings, crisp 13px dense workspace default)
- **Data / Dates / API / IDs**: `Geist Mono` (`tabular-nums` for dates, percentages, and timeline headers)

## Motion & Micro-interactions
- `150ms–200ms cubic-bezier(0.16, 1, 0.3, 1)` (`ease-out`) on drawers, modals, hover highlights, and bar transitions.
- Zero linear robotic motion. Respects `prefers-reduced-motion`.

## Human Signature Details
1. **Direct Timeline Manipulation**: Drag project bars horizontally to shift dates or drag start/end handles to resize duration, with live date tooltip feedback.
2. **Live AI Pulse**: Incoming updates via `POST /api/ai/update` trigger a subtle 1px indigo pulse on the updated project bar and appear live in the activity strip.
