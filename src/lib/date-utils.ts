import type { ZoomLevel } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDate(d);
}

export function diffDays(startIso: string, endIso: string): number {
  const a = parseIsoDate(startIso).getTime();
  const b = parseIsoDate(endIso).getTime();
  return Math.round((b - a) / MS_PER_DAY);
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

export function formatShortDateFr(iso: string): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function formatRelativeTimeFr(isoTimestamp: string): string {
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

export function getPixelsPerDay(zoom: ZoomLevel): number {
  switch (zoom) {
    case "weeks":
      return 14;
    case "months":
      return 6.5;
    case "quarters":
      return 3.4;
  }
}

export interface TimelineRange {
  startDate: string;
  endDate: string;
  totalDays: number;
  totalWidth: number;
  pxPerDay: number;
}

export function computeTimelineRange(
  dates: string[],
  zoom: ZoomLevel
): TimelineRange {
  const today = getTodayIso();
  let minDate = addDays(today, -65);
  let maxDate = addDays(today, 145);

  for (const d of dates) {
    if (d && d < minDate) minDate = d;
    if (d && d > maxDate) maxDate = d;
  }

  // Align start to the 1st of the month before minDate
  const start = parseIsoDate(minDate);
  start.setDate(1);
  start.setMonth(start.getMonth() - 1);

  const end = parseIsoDate(maxDate);
  end.setMonth(end.getMonth() + 2);
  end.setDate(1);

  const startIso = formatIsoDate(start);
  const endIso = formatIsoDate(end);
  const totalDays = Math.max(60, diffDays(startIso, endIso));
  const pxPerDay = getPixelsPerDay(zoom);

  return {
    startDate: startIso,
    endDate: endIso,
    totalDays,
    totalWidth: Math.round(totalDays * pxPerDay),
    pxPerDay,
  };
}

export interface TimelineColumn {
  key: string;
  label: string;
  sublabel?: string;
  left: number;
  width: number;
  isCurrent: boolean;
}

export function buildTimelineColumns(
  range: TimelineRange,
  zoom: ZoomLevel
): { groups: TimelineColumn[]; ticks: TimelineColumn[] } {
  const today = getTodayIso();
  const groups: TimelineColumn[] = [];
  const ticks: TimelineColumn[] = [];

  if (zoom === "weeks") {
    // Top groups = Months, Bottom ticks = Weeks (Mondays)
    const cursor = parseIsoDate(range.startDate);
    const end = parseIsoDate(range.endDate);

    // Build months for top row
    const monthCursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1, 12);
    while (monthCursor < end) {
      const nextMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1, 12);
      const colStart = formatIsoDate(monthCursor);
      const colEnd = formatIsoDate(nextMonth < end ? nextMonth : end);
      const left = Math.max(0, diffDays(range.startDate, colStart) * range.pxPerDay);
      const right = diffDays(range.startDate, colEnd) * range.pxPerDay;
      groups.push({
        key: `m-${colStart}`,
        label: monthCursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
        left,
        width: Math.max(0, right - left),
        isCurrent: today >= colStart && today < colEnd,
      });
      monthCursor.setMonth(monthCursor.getMonth() + 1);
    }

    // Build weeks for bottom row
    const weekCursor = parseIsoDate(range.startDate);
    const dayOfWeek = weekCursor.getDay();
    const diffToMon = (dayOfWeek + 6) % 7;
    weekCursor.setDate(weekCursor.getDate() - diffToMon);

    while (weekCursor < end) {
      const colStart = formatIsoDate(weekCursor);
      const nextWeek = new Date(weekCursor);
      nextWeek.setDate(nextWeek.getDate() + 7);
      const colEnd = formatIsoDate(nextWeek);
      const left = diffDays(range.startDate, colStart) * range.pxPerDay;
      const width = 7 * range.pxPerDay;
      if (left + width > 0 && left < range.totalWidth) {
        ticks.push({
          key: `w-${colStart}`,
          label: `${weekCursor.getDate()} ${weekCursor.toLocaleDateString("fr-FR", { month: "short" })}`,
          left,
          width,
          isCurrent: today >= colStart && today < colEnd,
        });
      }
      weekCursor.setDate(weekCursor.getDate() + 7);
    }
  } else if (zoom === "months") {
    // Top groups = Quarters, Bottom ticks = Months
    const end = parseIsoDate(range.endDate);
    const monthCursor = parseIsoDate(range.startDate);
    monthCursor.setDate(1);

    const quarterMap = new Map<string, { label: string; left: number; right: number; isCurrent: boolean }>();

    while (monthCursor < end) {
      const nextMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1, 12);
      const colStart = formatIsoDate(monthCursor);
      const colEnd = formatIsoDate(nextMonth < end ? nextMonth : end);
      const left = diffDays(range.startDate, colStart) * range.pxPerDay;
      const right = diffDays(range.startDate, colEnd) * range.pxPerDay;
      const isCurrent = today >= colStart && today < colEnd;

      ticks.push({
        key: `m-${colStart}`,
        label: monthCursor.toLocaleDateString("fr-FR", { month: "short" }),
        sublabel: String(monthCursor.getFullYear()),
        left,
        width: Math.max(0, right - left),
        isCurrent,
      });

      const q = Math.floor(monthCursor.getMonth() / 3) + 1;
      const qKey = `${monthCursor.getFullYear()}-Q${q}`;
      const existingQ = quarterMap.get(qKey);
      if (!existingQ) {
        quarterMap.set(qKey, {
          label: `T${q} ${monthCursor.getFullYear()}`,
          left,
          right,
          isCurrent,
        });
      } else {
        existingQ.right = right;
        existingQ.isCurrent = existingQ.isCurrent || isCurrent;
      }

      monthCursor.setMonth(monthCursor.getMonth() + 1);
    }

    for (const [key, q] of quarterMap.entries()) {
      groups.push({
        key,
        label: q.label,
        left: q.left,
        width: Math.max(0, q.right - q.left),
        isCurrent: q.isCurrent,
      });
    }
  } else {
    // Quarters zoom: Top = Years, Bottom = Quarters
    const end = parseIsoDate(range.endDate);
    const start = parseIsoDate(range.startDate);
    const startQMonth = Math.floor(start.getMonth() / 3) * 3;
    const qCursor = new Date(start.getFullYear(), startQMonth, 1, 12);

    const yearMap = new Map<number, { left: number; right: number; isCurrent: boolean }>();

    while (qCursor < end) {
      const nextQ = new Date(qCursor.getFullYear(), qCursor.getMonth() + 3, 1, 12);
      const colStart = formatIsoDate(qCursor);
      const colEnd = formatIsoDate(nextQ < end ? nextQ : end);
      const left = Math.max(0, diffDays(range.startDate, colStart) * range.pxPerDay);
      const right = Math.min(range.totalWidth, diffDays(range.startDate, colEnd) * range.pxPerDay);
      const isCurrent = today >= colStart && today < colEnd;
      const qNum = Math.floor(qCursor.getMonth() / 3) + 1;

      if (right > left) {
        ticks.push({
          key: `q-${qCursor.getFullYear()}-${qNum}`,
          label: `T${qNum}`,
          sublabel: `${qCursor.toLocaleDateString("fr-FR", { month: "short" })}–${new Date(qCursor.getFullYear(), qCursor.getMonth() + 2, 1).toLocaleDateString("fr-FR", { month: "short" })}`,
          left,
          width: right - left,
          isCurrent,
        });

        const y = qCursor.getFullYear();
        const existingY = yearMap.get(y);
        if (!existingY) {
          yearMap.set(y, { left, right, isCurrent });
        } else {
          existingY.right = right;
          existingY.isCurrent = existingY.isCurrent || isCurrent;
        }
      }

      qCursor.setMonth(qCursor.getMonth() + 3);
    }

    for (const [year, y] of yearMap.entries()) {
      groups.push({
        key: `y-${year}`,
        label: String(year),
        left: y.left,
        width: Math.max(0, y.right - y.left),
        isCurrent: y.isCurrent,
      });
    }
  }

  return { groups, ticks };
}
