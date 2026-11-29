import { EURORACK_STANDARDS } from './components.ts';
import type { ModuleSpec } from './module.ts';

export interface RackPlacement {
  moduleId: string;
  /** 'rack' = mounted on Row 1/2 rails; 'desk' = unscrewed & laying flat on the workbench */
  location: 'rack' | 'desk';
  /** 0 = Upper Row 1, 1 = Lower Row 2 (used when location === 'rack') */
  row: 0 | 1;
  /** Leftmost HP index (0 .. rowHp - module.hp) */
  startHp: number;
  /** World X/Z coordinates on the studio workbench when location === 'desk' */
  deskX?: number;
  deskZ?: number;
  /** Locked modules (e.g. built-in Arturia 5HP PSU) cannot be dragged unless unlocked */
  locked?: boolean;
}

export interface RackGap {
  row: 0 | 1;
  startHp: number;
  widthHp: number;
  widthMm: number;
}

export interface DropEvaluation {
  row: 0 | 1;
  startHp: number;
  endHp: number;
  inBounds: boolean;
  collidingModuleIds: string[];
  depthLimitMm: number;
  depthExceeded: boolean;
  canDrop: boolean;
}

export interface ForgivingInsertResult {
  canDrop: boolean;
  row: 0 | 1;
  startHp: number;
  endHp: number;
  /** Full resolved placements (with neighbors smoothly nudged aside if needed!) */
  placements: RackPlacement[];
  nudgedIds: string[];
  depthLimitMm: number;
  depthExceeded: boolean;
  reason?: string;
}

export const RACKBRUTE_ROW_HP = 88;
export const RACKBRUTE_ROW_DEPTH_LIMITS: [number, number] = [56, 75];

/**
 * Packs a module list into initial Row 1 / Row 2 HP placements (matching RackBrute 6U 2x88 HP).
 * Built-in Arturia power supply is locked at Row 1 HP 0 by default.
 */
export function createInitialRackPlacements(
  modules: ModuleSpec[],
  rowHp = RACKBRUTE_ROW_HP,
): RackPlacement[] {
  const placements: RackPlacement[] = [];
  let r0Cursor = 0;
  let r1Cursor = 0;

  for (const mod of modules) {
    if (r0Cursor + mod.hp <= rowHp) {
      placements.push({
        moduleId: mod.id,
        location: 'rack',
        row: 0,
        startHp: r0Cursor,
        locked: mod.id === 'arturia-rackbrute-6u-power',
      });
      r0Cursor += mod.hp;
    } else if (r1Cursor + mod.hp <= rowHp) {
      placements.push({
        moduleId: mod.id,
        location: 'rack',
        row: 1,
        startHp: r1Cursor,
        locked: false,
      });
      r1Cursor += mod.hp;
    } else {
      placements.push({
        moduleId: mod.id,
        location: 'desk',
        row: 1,
        startHp: 0,
        deskX: 0,
        deskZ: 145,
        locked: false,
      });
    }
  }

  return placements;
}

/**
 * Computes all contiguous empty HP gaps on a given row (both between modules and trailing free space).
 */
export function computeRowGaps(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
  row: 0 | 1,
  rowHp = RACKBRUTE_ROW_HP,
): RackGap[] {
  const rowItems = placements
    .filter((p) => p.location === 'rack' && p.row === row)
    .map((p) => {
      const mod = modulesById.get(p.moduleId);
      return mod ? { start: p.startHp, end: p.startHp + mod.hp } : null;
    })
    .filter((x): x is { start: number; end: number } => x !== null)
    .sort((a, b) => a.start - b.start);

  const gaps: RackGap[] = [];
  let cursor = 0;

  for (const item of rowItems) {
    if (item.start > cursor) {
      const widthHp = item.start - cursor;
      gaps.push({
        row,
        startHp: cursor,
        widthHp,
        widthMm: widthHp * EURORACK_STANDARDS.HP_MM,
      });
    }
    cursor = Math.max(cursor, item.end);
  }

  if (cursor < rowHp) {
    const widthHp = rowHp - cursor;
    gaps.push({
      row,
      startHp: cursor,
      widthHp,
      widthMm: widthHp * EURORACK_STANDARDS.HP_MM,
    });
  }

  return gaps;
}

/**
 * Strict non-overlapping slot evaluation (used for 1-HP nudges and empty-slot checks).
 */
export function evaluateDropPlacement(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
  movingModuleId: string,
  targetRow: 0 | 1,
  rawStartHp: number,
  rowHp = RACKBRUTE_ROW_HP,
  rowDepthLimits: [number, number] = RACKBRUTE_ROW_DEPTH_LIMITS,
): DropEvaluation {
  const movingMod = modulesById.get(movingModuleId);
  const hp = movingMod?.hp ?? 0;
  const clampedStart = Math.max(0, Math.min(rowHp - hp, Math.round(rawStartHp)));
  const endHp = clampedStart + hp;
  const inBounds = clampedStart >= 0 && endHp <= rowHp;

  const collidingModuleIds: string[] = [];
  for (const p of placements) {
    if (p.location !== 'rack' || p.moduleId === movingModuleId || p.row !== targetRow) continue;
    const other = modulesById.get(p.moduleId);
    if (!other) continue;
    const oStart = p.startHp;
    const oEnd = p.startHp + other.hp;
    if (clampedStart < oEnd && endHp > oStart) {
      collidingModuleIds.push(p.moduleId);
    }
  }

  const depthLimitMm = rowDepthLimits[targetRow];
  const depthExceeded = (movingMod?.depthMm ?? 0) > depthLimitMm;

  return {
    row: targetRow,
    startHp: clampedStart,
    endHp,
    inBounds,
    collidingModuleIds,
    depthLimitMm,
    depthExceeded,
    canDrop: inBounds && collidingModuleIds.length === 0,
  };
}

/**
 * Forgiving rail-insert resolver:
 * 1. If the exact requested (targetRow, rawStartHp) is empty, snaps cleanly there (preserving all existing gaps).
 * 2. If it overlaps unlocked neighbors on targetRow, smoothly nudges neighbors left/right inside the nearest
 *    unlocked rail span that fits (respecting locked modules like the 5HP PSU!), snapping the dragged module
 *    as close as physically possible to the user's cursor!
 * 3. Only returns canDrop=false if targetRow genuinely lacks enough total free HP to hold the module.
 */
export function resolveForgivingInsert(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
  movingModuleId: string,
  targetRow: 0 | 1,
  rawStartHp: number,
  rowHp = RACKBRUTE_ROW_HP,
  rowDepthLimits: [number, number] = RACKBRUTE_ROW_DEPTH_LIMITS,
): ForgivingInsertResult {
  const movingMod = modulesById.get(movingModuleId);
  const hp = movingMod?.hp ?? 0;
  const depthLimitMm = rowDepthLimits[targetRow];
  const depthExceeded = (movingMod?.depthMm ?? 0) > depthLimitMm;
  const clampedStart = Math.max(0, Math.min(rowHp - hp, Math.round(rawStartHp)));

  // Fast path: exact slot is already free (preserve all existing gaps untouched!)
  const direct = evaluateDropPlacement(
    placements,
    modulesById,
    movingModuleId,
    targetRow,
    clampedStart,
    rowHp,
    rowDepthLimits,
  );
  if (direct.canDrop) {
    const nextPlacements = placements.map((p) =>
      p.moduleId === movingModuleId
        ? { ...p, location: 'rack' as const, row: targetRow, startHp: direct.startHp }
        : p,
    );
    return {
      canDrop: true,
      row: targetRow,
      startHp: direct.startHp,
      endHp: direct.endHp,
      placements: nextPlacements,
      nudgedIds: [],
      depthLimitMm,
      depthExceeded,
    };
  }

  // Otherwise, partition targetRow into unlocked spans separated by locked modules (e.g. 5HP PSU at 0..5)
  const othersOnRow = placements
    .filter((p) => p.location === 'rack' && p.row === targetRow && p.moduleId !== movingModuleId)
    .sort((a, b) => a.startHp - b.startHp);

  const lockedItems = othersOnRow
    .filter((p) => p.locked)
    .map((p) => ({ start: p.startHp, end: p.startHp + (modulesById.get(p.moduleId)?.hp ?? 0) }));

  const spans: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const lk of lockedItems) {
    if (lk.start > cursor) spans.push({ start: cursor, end: lk.start });
    cursor = Math.max(cursor, lk.end);
  }
  if (cursor < rowHp) spans.push({ start: cursor, end: rowHp });

  const desiredCenter = rawStartHp + hp / 2;

  // Find candidate spans that have enough total room for existing unlocked modules + movingMod
  let bestCandidate: {
    spanStart: number;
    spanEnd: number;
    itemsInSpan: RackPlacement[];
    dist: number;
  } | null = null;

  for (const sp of spans) {
    const itemsInSpan = othersOnRow.filter(
      (p) => !p.locked && p.startHp >= sp.start && p.startHp + (modulesById.get(p.moduleId)?.hp ?? 0) <= sp.end,
    );
    const usedHp = itemsInSpan.reduce((s, p) => s + (modulesById.get(p.moduleId)?.hp ?? 0), 0);
    if (usedHp + hp <= sp.end - sp.start) {
      const clampedCenter = Math.max(sp.start + hp / 2, Math.min(sp.end - hp / 2, desiredCenter));
      const dist = Math.abs(clampedCenter - desiredCenter);
      if (!bestCandidate || dist < bestCandidate.dist) {
        bestCandidate = { spanStart: sp.start, spanEnd: sp.end, itemsInSpan, dist };
      }
    }
  }

  if (!bestCandidate) {
    const rowUsed = othersOnRow.reduce((s, p) => s + (modulesById.get(p.moduleId)?.hp ?? 0), 0);
    return {
      canDrop: false,
      row: targetRow,
      startHp: clampedStart,
      endHp: clampedStart + hp,
      placements,
      nudgedIds: [],
      depthLimitMm,
      depthExceeded,
      reason: `Row ${targetRow + 1} needs ${rowUsed + hp - rowHp} more HP — drop on Desk or other row`,
    };
  }

  const { spanStart, spanEnd, itemsInSpan } = bestCandidate;

  // Split unlocked modules in this span into left-of-drop vs right-of-drop by center HP
  const leftGroup: RackPlacement[] = [];
  const rightGroup: RackPlacement[] = [];
  for (const item of itemsInSpan) {
    const ihp = modulesById.get(item.moduleId)?.hp ?? 0;
    const center = item.startHp + ihp / 2;
    if (center < desiredCenter) {
      leftGroup.push(item);
    } else {
      rightGroup.push(item);
    }
  }

  const leftTotalHp = leftGroup.reduce((s, p) => s + (modulesById.get(p.moduleId)?.hp ?? 0), 0);
  const rightTotalHp = rightGroup.reduce((s, p) => s + (modulesById.get(p.moduleId)?.hp ?? 0), 0);

  // Closest valid startHp for the dragged module inside the span
  const minStart = spanStart + leftTotalHp;
  const maxStart = spanEnd - rightTotalHp - hp;
  const finalStart = Math.max(minStart, Math.min(maxStart, Math.round(rawStartHp)));
  const finalEnd = finalStart + hp;

  // Push leftGroup ONLY as far left as needed to clear finalStart (from right-to-left)
  const updatedStarts = new Map<string, number>();
  let leftWall = finalStart;
  for (let i = leftGroup.length - 1; i >= 0; i--) {
    const item = leftGroup[i];
    const ihp = modulesById.get(item.moduleId)?.hp ?? 0;
    const nextStart = Math.min(item.startHp, leftWall - ihp);
    updatedStarts.set(item.moduleId, nextStart);
    leftWall = nextStart;
  }

  // Push rightGroup ONLY as far right as needed to clear finalEnd (from left-to-right)
  let rightWall = finalEnd;
  for (let i = 0; i < rightGroup.length; i++) {
    const item = rightGroup[i];
    const ihp = modulesById.get(item.moduleId)?.hp ?? 0;
    const nextStart = Math.max(item.startHp, rightWall);
    updatedStarts.set(item.moduleId, nextStart);
    rightWall = nextStart + ihp;
  }

  const nudgedIds: string[] = [];
  const nextPlacements = placements.map((p) => {
    if (p.moduleId === movingModuleId) {
      return { ...p, location: 'rack' as const, row: targetRow, startHp: finalStart };
    }
    const newStart = updatedStarts.get(p.moduleId);
    if (newStart !== undefined && newStart !== p.startHp) {
      nudgedIds.push(p.moduleId);
      return { ...p, startHp: newStart };
    }
    return p;
  });

  return {
    canDrop: true,
    row: targetRow,
    startHp: finalStart,
    endHp: finalEnd,
    placements: nextPlacements,
    nudgedIds,
    depthLimitMm,
    depthExceeded,
  };
}

/**
 * Finds the nearest valid non-overlapping HP slot on `targetRow` to `preferredStartHp`, or null if no gap fits.
 */
export function findNearestOpenSlot(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
  movingModuleId: string,
  targetRow: 0 | 1,
  preferredStartHp: number,
  rowHp = RACKBRUTE_ROW_HP,
): number | null {
  const movingMod = modulesById.get(movingModuleId);
  if (!movingMod) return null;
  const hp = movingMod.hp;
  let bestHp: number | null = null;
  let bestDist = Infinity;

  for (let start = 0; start <= rowHp - hp; start++) {
    const check = evaluateDropPlacement(placements, modulesById, movingModuleId, targetRow, start, rowHp);
    if (check.canDrop) {
      const dist = Math.abs(start - preferredStartHp);
      if (dist < bestDist) {
        bestDist = dist;
        bestHp = start;
      }
    }
  }
  return bestHp;
}

/**
 * Computes a clean non-overlapping resting position on the studio workbench mat in front of the RackBrute
 * when pulling a module out via the sidebar button (or default desk placement).
 */
export function findOpenDeskSpot(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
  movingModuleId: string,
  preferredX = 0,
  preferredZ = 148,
): { deskX: number; deskZ: number } {
  const mod = modulesById.get(movingModuleId);
  const wMm = (mod?.hp ?? 10) * EURORACK_STANDARDS.HP_MM;
  const others = placements.filter((p) => p.location === 'desk' && p.moduleId !== movingModuleId);

  const isFree = (cx: number, cz: number) => {
    for (const o of others) {
      const om = modulesById.get(o.moduleId);
      const ow = (om?.hp ?? 10) * EURORACK_STANDARDS.HP_MM;
      const ox = o.deskX ?? 0;
      const oz = o.deskZ ?? 148;
      if (Math.abs(cx - ox) < (wMm + ow) / 2 + 12 && Math.abs(cz - oz) < 134) {
        return false;
      }
    }
    return true;
  };

  const clampedX = Math.max(-230, Math.min(230, preferredX));
  const clampedZ = Math.max(98, Math.min(220, preferredZ));
  if (isFree(clampedX, clampedZ)) return { deskX: clampedX, deskZ: clampedZ };

  // Scan neatly across front workbench mat
  for (let x = -210; x <= 210; x += 28) {
    if (isFree(x, 148)) return { deskX: x, deskZ: 148 };
  }
  return { deskX: clampedX, deskZ: clampedZ };
}

/**
 * Left-compacts all unlocked mounted modules cleanly on each row (leaving desk modules on the desk).
 */
export function compactRackPlacements(
  placements: RackPlacement[],
  modulesById: Map<string, ModuleSpec>,
): RackPlacement[] {
  const next: RackPlacement[] = [];
  for (const row of [0, 1] as const) {
    const rowItems = placements
      .filter((p) => p.location === 'rack' && p.row === row)
      .sort((a, b) => a.startHp - b.startHp);
    let cursor = 0;
    for (const item of rowItems) {
      const mod = modulesById.get(item.moduleId);
      if (!mod) continue;
      const startHp = item.locked ? item.startHp : cursor;
      next.push({ ...item, startHp });
      cursor = Math.max(cursor, startHp + mod.hp);
    }
  }
  // Keep desk modules right where the user laid them
  for (const item of placements) {
    if (item.location === 'desk') next.push(item);
  }
  return next;
}
