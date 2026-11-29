import { useEffect, useMemo, useState } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { EURORACK_STANDARDS } from '../schema/components.ts';
import type { ModuleSpec } from '../schema/module.ts';
import {
  computeJackStacks,
  getJackMeta,
  isJackControl,
  isSameJack,
  jackKey,
  validatePatchConnection,
  type CableKind,
  type JackMeta,
  type JackRef,
  type JackStackSlot,
  type PatchCable,
  type PatchValidationResult,
} from '../schema/patchCables.ts';
import { RACKBRUTE_ROW_HP, type RackPlacement } from '../schema/rackLayout.ts';
import { resolveMaterialProps, useRenderMode } from './materials.ts';

const HP_MM = EURORACK_STANDARDS.HP_MM;
const INNER_WIDTH_MM = RACKBRUTE_ROW_HP * HP_MM;
const ROW1_CENTER_Y = 68.5;
const ROW2_CENTER_Y = -68.5;

/** Axial offset (mm) added per stacked plug seated into a Tiptop Stackcable's rear pass-through socket */
export const STACKCABLE_STEP_MM = 16.4;

export interface JackWorldTransform {
  meta: JackMeta;
  /** World position of the panel jack surface (z = 0 in module local frame) */
  position: THREE.Vector3;
  /** World unit normal pointing straight out of the jack (+Z in module local frame) */
  normal: THREE.Vector3;
  /** World unit vector pointing "down" along the module face (-Y in module local frame) */
  downDir: THREE.Vector3;
  /** X-axis rotation matching the parent module (tiltRad when racked, -PI/2 on studio desk) */
  rotX: number;
  /** Whether the parent module is currently laying flat on the studio desk */
  onDesk: boolean;
}

function getPanelHeightMm(unitHeight: ModuleSpec['unitHeight']): number {
  switch (unitHeight) {
    case '1U_intellijel':
      return EURORACK_STANDARDS.HEIGHT_1U_INTELLIJEL_MM;
    case '1U_pulplogic':
      return EURORACK_STANDARDS.HEIGHT_1U_PULP_LOGIC_MM;
    case '3U':
    default:
      return EURORACK_STANDARDS.HEIGHT_3U_MM;
  }
}

function hpSlotToCenterX(startHp: number, widthHp: number): number {
  return -INNER_WIDTH_MM / 2 + (startHp + widthHp / 2) * HP_MM;
}

function rowToCenterY(row: 0 | 1): number {
  return row === 0 ? ROW1_CENTER_Y : ROW2_CENTER_Y;
}

/**
 * Computes exact 3D world-space positions & orientations for every jack across all modules
 * in the Arturia RackBrute 6U (including modules currently laying flat on the Studio Desk!).
 */
export function computeAllJackWorldTransforms(
  modulesById: Map<string, ModuleSpec>,
  placements: RackPlacement[],
  caseYOffset: number,
  tiltRad: number,
  deskFloorY: number,
  draggingOverride?: {
    moduleId: string;
    worldPos: [number, number, number];
    rotX: number;
    onDesk: boolean;
  } | null,
): Map<string, JackWorldTransform> {
  const result = new Map<string, JackWorldTransform>();

  for (const p of placements) {
    const mod = modulesById.get(p.moduleId);
    if (!mod) continue;

    const widthMm = mod.hp * HP_MM - EURORACK_STANDARDS.PANEL_WIDTH_TOLERANCE_MM;
    const heightMm = getPanelHeightMm(mod.unitHeight);

    let modWorldX: number;
    let modWorldY: number;
    let modWorldZ: number;
    let rotX: number;
    let onDesk: boolean;

    if (draggingOverride && draggingOverride.moduleId === mod.id) {
      [modWorldX, modWorldY, modWorldZ] = draggingOverride.worldPos;
      rotX = draggingOverride.rotX;
      onDesk = draggingOverride.onDesk;
    } else if (p.location === 'desk') {
      modWorldX = p.deskX ?? 0;
      modWorldY = deskFloorY + mod.depthMm;
      modWorldZ = p.deskZ ?? 152;
      rotX = -Math.PI / 2;
      onDesk = true;
    } else {
      const cx = hpSlotToCenterX(p.startHp, mod.hp);
      const cy = rowToCenterY(p.row);
      const c = Math.cos(tiltRad);
      const s = Math.sin(tiltRad);
      modWorldX = cx;
      modWorldY = caseYOffset + cy * c;
      modWorldZ = cy * s;
      rotX = tiltRad;
      onDesk = false;
    }

    const cosR = Math.cos(rotX);
    const sinR = Math.sin(rotX);
    // Rotation around X by rotX maps:
    //   (0, 0, 1) -> (0, -sinR, cosR)
    //   (0, -1, 0) -> (0, -cosR, -sinR)
    const normal = new THREE.Vector3(0, -sinR, cosR).normalize();
    const downDir = new THREE.Vector3(0, -cosR, -sinR).normalize();

    for (const ctrl of mod.controls) {
      if (!isJackControl(ctrl)) continue;
      const ref: JackRef = { moduleId: mod.id, controlId: ctrl.id };
      const meta = getJackMeta(modulesById, ref);
      if (!meta) continue;

      const lx = -widthMm / 2 + ctrl.xMm;
      const ly = heightMm / 2 - ctrl.yMm;
      const wx = modWorldX + lx;
      const wy = modWorldY + ly * cosR;
      const wz = modWorldZ + ly * sinR;

      result.set(meta.key, {
        meta,
        position: new THREE.Vector3(wx, wy, wz),
        normal: normal.clone(),
        downDir: downDir.clone(),
        rotX,
        onDesk,
      });
    }
  }

  return result;
}

/**
 * Computes the world-space cable cord exit point and initial exit tangent vector
 * for a plug seated at `stackLevel` on a given jack transform.
 */
function getPlugCordExit(
  jackTf: JackWorldTransform,
  kind: CableKind,
  stackLevel: number,
): { exitPos: THREE.Vector3; exitDir: THREE.Vector3 } {
  const axialBase = stackLevel * STACKCABLE_STEP_MM;
  if (kind === 'stackcable') {
    const exitPos = jackTf.position
      .clone()
      .addScaledVector(jackTf.normal, axialBase + 14.0)
      .addScaledVector(jackTf.downDir, 9.0);
    const exitDir = jackTf.downDir
      .clone()
      .multiplyScalar(0.84)
      .addScaledVector(jackTf.normal, 0.54)
      .normalize();
    return { exitPos, exitDir };
  }

  // Tucked slightly inside the strain-relief boot tip for a seamless boot-to-cord transition
  const exitPos = jackTf.position.clone().addScaledVector(jackTf.normal, axialBase + 21.2);
  const exitDir = jackTf.normal.clone();
  return { exitPos, exitDir };
}

/** C∞ smooth maximum — cushions floor & panel clearance with zero hard corners or kinks */
function smoothMax(a: number, b: number, k: number): number {
  const diff = a - b;
  return 0.5 * (a + b + Math.sqrt(diff * diff + k * k));
}

const CABLE_RADIUS_MM = 1.68;
/** Minimum center-to-center distance between any two cables (2 * radius + 1.14mm buffer for Catmull-Rom curve!) */
const MIN_CABLE_SEPARATION_MM = CABLE_RADIUS_MM * 2 + 1.14;

/**
 * Samples a C∞-smooth, 100% static (zero-jiggle) draped Eurorack patch cable curve using
 * a gravity-weighted Quartic Bernstein Bezier (B0..B4) + smooth rack/desk clearance.
 */
function sampleWeightedCablePoints(
  exitA: THREE.Vector3,
  dirA: THREE.Vector3,
  exitB: THREE.Vector3,
  dirB: THREE.Vector3,
  caseYOffset: number,
  tiltRad: number,
  deskFloorY: number,
  slackFactor: number,
): THREE.Vector3[] {
  const dist = exitA.distanceTo(exitB);
  const dy = exitB.y - exitA.y;

  // Smooth tangent lead proportional to cable span (gentle exit out of the strain-relief boot)
  const bootLen = THREE.MathUtils.clamp(12 + dist * 0.11, 13, 34);

  const b0 = exitA.clone();
  const b4 = exitB.clone();
  const b1 = exitA.clone().addScaledVector(dirA, bootLen);
  const b3 = exitB.clone().addScaledVector(dirB, bootLen);

  // Gravity-weighted asymmetric belly shift: shifts smoothly toward the lower plug on diagonal runs!
  const effectiveSag = THREE.MathUtils.clamp(38 + dist * 0.34, 46, 175) * slackFactor;
  const bias = THREE.MathUtils.clamp(0.5 - dy / Math.max(180, effectiveSag * 3.8), 0.28, 0.72);

  // Compute the gravity belly control point B2 below the lower of the two plug leads
  const lowerLeadY = Math.min(b1.y, b3.y);
  const sagBelowLower =
    THREE.MathUtils.clamp(58 + dist * 0.38 - Math.abs(dy) * 0.22, 54, 215) * slackFactor;

  // Keep the hanging belly hugging naturally in front of the plugs & knobs
  const baseZ = Math.max(b1.z, b3.z);
  const forwardClear = THREE.MathUtils.clamp(6 + dist * 0.035, 6, 18);

  const b2 = new THREE.Vector3(
    THREE.MathUtils.lerp(b1.x, b3.x, bias),
    lowerLeadY - sagBelowLower,
    baseZ + forwardClear,
  );

  // Tilted RackBrute front panel plane basis for smooth knob-clearance cushioning
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const nY = -sinT;
  const nZ = cosT;
  const uY = cosT;
  const uZ = sinT;

  const samples = 64;
  const pts: THREE.Vector3[] = [];
  const floorMinY = deskFloorY + 2.4;

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    const u2 = u * u;
    const t2 = t * t;

    const w0 = u2 * u2;
    const w1 = 4 * u2 * u * t;
    const w2 = 6 * u2 * t2;
    const w3 = 4 * u * t2 * t;
    const w4 = t2 * t2;

    let x = w0 * b0.x + w1 * b1.x + w2 * b2.x + w3 * b3.x + w4 * b4.x;
    let y = w0 * b0.y + w1 * b1.y + w2 * b2.y + w3 * b3.y + w4 * b4.y;
    let z = w0 * b0.z + w1 * b1.z + w2 * b2.z + w3 * b3.z + w4 * b4.z;

    const env = Math.sin(Math.PI * t);
    const envSmooth = env * env;

    // 1. Soft-max clearance in front of the tilted RackBrute knobs (zero corners/kinks!)
    if (Math.abs(x) < 252) {
      const relY = y - caseYOffset;
      const localPanelY = relY * uY + z * uZ;
      if (localPanelY > -154 && localPanelY < 154) {
        const signedDist = relY * nY + z * nZ;
        const targetClear = 21.0 * env;
        const cushioned = smoothMax(signedDist, targetClear, 9.0);
        const push = (cushioned - signedDist) * envSmooth;
        if (push > 0.001) {
          y += nY * push;
          z += nZ * push;
        }
      }
    }

    // 2. Soft-max cushion against the studio desk mat
    const floorCushionedY = smoothMax(y, floorMinY, 10.0);
    const floorLift = (floorCushionedY - y) * envSmooth;
    if (floorLift > 0.001) {
      y += floorLift;
      z += Math.min(18, floorLift * 0.35);
    }

    pts.push(new THREE.Vector3(x, y, z));
  }

  return pts;
}

interface SegClosestResult {
  distSq: number;
  s: number; // parameter 0..1 on segment 1 (cable B)
  t: number; // parameter 0..1 on segment 2 (cable A)
  dx: number; // c1.x - c2.x
  dy: number; // c1.y - c2.y
  dz: number; // c1.z - c2.z
}

/**
 * Exact 3D segment-to-segment closest points (Christer Ericson, Real-Time Collision Detection).
 * Catches 100% of sharp X-crossings even when they occur dead-center between sample vertices!
 */
function closestSegmentToSegment(
  p1: THREE.Vector3,
  q1: THREE.Vector3,
  p2: THREE.Vector3,
  q2: THREE.Vector3,
  out: SegClosestResult,
): SegClosestResult {
  const d1x = q1.x - p1.x;
  const d1y = q1.y - p1.y;
  const d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x;
  const d2y = q2.y - p2.y;
  const d2z = q2.z - p2.z;
  const rx = p1.x - p2.x;
  const ry = p1.y - p2.y;
  const rz = p1.z - p2.z;

  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;

  let s = 0;
  let t = 0;
  const EPS = 1e-8;

  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    s = 0;
    t = THREE.MathUtils.clamp(f / e, 0, 1);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0;
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom > EPS ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = THREE.MathUtils.clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
      }
    }
  }

  const dx = p1.x + d1x * s - (p2.x + d2x * t);
  const dy = p1.y + d1y * s - (p2.y + d2y * t);
  const dz = p1.z + d1z * s - (p2.z + d2z * t);

  out.distSq = dx * dx + dy * dy + dz * dz;
  out.s = s;
  out.t = t;
  out.dx = dx;
  out.dy = dy;
  out.dz = dz;
  return out;
}

interface PlugCapsule {
  jackKey: string;
  base: THREE.Vector3;
  tip: THREE.Vector3;
  radius: number;
}

/**
 * Static, zero-jiggle exact segment-to-segment cable & plug-capsule crossing solver.
 * - Checks EVERY segment of cable B against EVERY segment of earlier cables (including near-plug exits!)
 * - Mobility-aware layering: normally newer cable B bridges in front of earlier cable A; if cable A's
 *   hanging belly passes across cable B's pinned plug exit, cable A smoothly lifts over cable B's boot!
 * - Also bridges smoothly over protruding plugs & stacked Stackcables on other jacks.
 */
function resolveCableCrossings(
  cablePoints: THREE.Vector3[][],
  cableJackKeys: Array<[string, string]>,
  plugCapsules: PlugCapsule[],
  tiltRad: number,
  minSepMm = MIN_CABLE_SEPARATION_MM,
): void {
  const count = cablePoints.length;
  if (count === 0) return;

  const nY = -Math.sin(tiltRad);
  const nZ = Math.cos(tiltRad);
  const pad = minSepMm + 3.0;
  const minSepSq = minSepMm * minSepMm;
  const segRes: SegClosestResult = { distSq: 0, s: 0, t: 0, dx: 0, dy: 0, dz: 0 };

  const wideHalf = 10;
  const wideGauss = new Float32Array(wideHalf + 1);
  for (let d = 0; d <= wideHalf; d++) {
    wideGauss[d] = Math.exp(-0.5 * (d / 4.2) * (d / 4.2));
  }

  const tightHalf = 6;
  const tightGauss = new Float32Array(tightHalf + 1);
  for (let d = 0; d <= tightHalf; d++) {
    tightGauss[d] = Math.exp(-0.5 * (d / 2.4) * (d / 2.4));
  }

  const computeBounds = (pts: THREE.Vector3[]) => {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    return { minX, maxX, minY, maxY, minZ, maxZ };
  };

  // Phase 1: Lift cables cleanly over protruding plugs & tall Stackcables on OTHER jacks first,
  // so subsequent cable-to-cable ordering sees their true post-plug clearance height!
  for (let pPass = 0; pPass < 2; pPass++) {
    const bounds = cablePoints.map(computeBounds);
    for (let b = 0; b < count; b++) {
      const ptsB = cablePoints[b];
      const lenB = ptsB.length;
      const bndB = bounds[b];
      const [ownJackA, ownJackB] = cableJackKeys[b];
      const lifts = new Float32Array(lenB);
      let anyLift = false;

      for (let pIdx = 0; pIdx < plugCapsules.length; pIdx++) {
        const cap = plugCapsules[pIdx];
        if (cap.jackKey === ownJackA || cap.jackKey === ownJackB) continue;
        const capClear = cap.radius + CABLE_RADIUS_MM + 0.9;
        const capClearSq = capClear * capClear;
        const cxMin = Math.min(cap.base.x, cap.tip.x) - capClear;
        const cxMax = Math.max(cap.base.x, cap.tip.x) + capClear;
        const cyMin = Math.min(cap.base.y, cap.tip.y) - capClear;
        const cyMax = Math.max(cap.base.y, cap.tip.y) + capClear;
        if (bndB.maxX < cxMin || bndB.minX > cxMax || bndB.maxY < cyMin || bndB.minY > cyMax) {
          continue;
        }

        for (let i = 1; i < lenB - 2; i++) {
          const pB0 = ptsB[i];
          const pB1 = ptsB[i + 1];
          if (
            Math.max(pB0.x, pB1.x) < cxMin ||
            Math.min(pB0.x, pB1.x) > cxMax ||
            Math.max(pB0.y, pB1.y) < cyMin ||
            Math.min(pB0.y, pB1.y) > cyMax
          ) {
            continue;
          }
          closestSegmentToSegment(pB0, pB1, cap.base, cap.tip, segRes);
          if (segRes.distSq >= capClearSq) continue;

          const projN = segRes.dy * nY + segRes.dz * nZ;
          const perpSq = Math.max(0, segRes.distSq - projN * projN);
          const targetProjN = Math.sqrt(Math.max(0, capClearSq - perpSq));
          const needed = targetProjN - projN + 0.35;
          if (needed > 0.005) {
            anyLift = true;
            const cIdx = Math.round(i + segRes.s);
            for (let dk = -wideHalf; dk <= wideHalf; dk++) {
              const k = cIdx + dk;
              if (k <= 0 || k >= lenB - 1) continue;
              const val = needed * wideGauss[Math.abs(dk)];
              if (val > lifts[k]) lifts[k] = val;
            }
          }
        }
      }

      if (anyLift) {
        for (let i = 1; i < lenB - 1; i++) {
          const lift = lifts[i];
          if (lift <= 0.001) continue;
          const distFromEnd = Math.min(i, lenB - 1 - i);
          const endFade = distFromEnd >= 3 ? 1.0 : distFromEnd / 3.0;
          const d = lift * endFade;
          ptsB[i].y += nY * d;
          ptsB[i].z += nZ * d;
        }
      }
    }
  }

  // Phase 2: Decide ONCE (zero flip-flopping!) which cable bridges OVER the other for every pair (a < b).
  // Default: newer cable B bridges OVER earlier cable A.
  // Exception: if the crossing occurs near cable B's pinned plug boot while cable A's free hanging belly
  // passes across it, lock A over B for all passes so A drapes smoothly over B's exit!
  const aOverB = new Uint8Array(count * count);
  {
    const initBounds = cablePoints.map(computeBounds);
    const detectPad = minSepMm + 4.0;
    const detectSq = detectPad * detectPad;
    for (let b = 1; b < count; b++) {
      const ptsB = cablePoints[b];
      const lenB = ptsB.length;
      const bndB = initBounds[b];
      for (let a = 0; a < b; a++) {
        const bndA = initBounds[a];
        if (
          bndA.maxX + detectPad < bndB.minX ||
          bndA.minX - detectPad > bndB.maxX ||
          bndA.maxY + detectPad < bndB.minY ||
          bndA.minY - detectPad > bndB.maxY ||
          bndA.maxZ + detectPad < bndB.minZ ||
          bndA.minZ - detectPad > bndB.maxZ
        ) {
          continue;
        }
        const ptsA = cablePoints[a];
        const lenA = ptsA.length;
        let bestDistSq = detectSq;
        let bestMobB = 1;
        let bestMobA = 1;
        for (let i = 0; i < lenB - 1; i++) {
          const pB0 = ptsB[i];
          const pB1 = ptsB[i + 1];
          const segBMinX = Math.min(pB0.x, pB1.x) - detectPad;
          const segBMaxX = Math.max(pB0.x, pB1.x) + detectPad;
          const segBMinY = Math.min(pB0.y, pB1.y) - detectPad;
          const segBMaxY = Math.max(pB0.y, pB1.y) + detectPad;
          if (
            segBMaxX < bndA.minX ||
            segBMinX > bndA.maxX ||
            segBMaxY < bndA.minY ||
            segBMinY > bndA.maxY
          ) {
            continue;
          }
          for (let j = 0; j < lenA - 1; j++) {
            const pA0 = ptsA[j];
            const pA1 = ptsA[j + 1];
            if (
              Math.max(pA0.x, pA1.x) < segBMinX ||
              Math.min(pA0.x, pA1.x) > segBMaxX ||
              Math.max(pA0.y, pA1.y) < segBMinY ||
              Math.min(pA0.y, pA1.y) > segBMaxY
            ) {
              continue;
            }
            closestSegmentToSegment(pB0, pB1, pA0, pA1, segRes);
            if (segRes.distSq < bestDistSq) {
              bestDistSq = segRes.distSq;
              const posB = i + segRes.s;
              const posA = j + segRes.t;
              bestMobB = Math.min(1, Math.min(posB, lenB - 1 - posB) / 10.0);
              bestMobA = Math.min(1, Math.min(posA, lenA - 1 - posA) / 10.0);
            }
          }
        }
        if (bestDistSq < detectSq && bestMobB < 0.9 && bestMobA > bestMobB + 0.05) {
          aOverB[a * count + b] = 1;
        }
      }
    }
  }

  // Phase 3: Exact monotonic cable-to-cable separation (6 passes: 3 wide smooth + 3 strict exact!)
  // - Interior-to-interior crossings bridge cleanly OVER along +panelNormal (plug-in layering order)
  // - Near-plug contacts (where one cable is pinned at its jack boot while another cable's belly passes
  //   beside/across it) gently deflect the free cable in 3D radially around the pinned boot instead of
  //   creating a steep Z-ramp!
  const totalPasses = 6;
  for (let pass = 0; pass < totalPasses; pass++) {
    const isExactPhase = pass >= 3;
    const kernel = isExactPhase ? tightGauss : wideGauss;
    const halfK = isExactPhase ? tightHalf : wideHalf;
    const bounds = cablePoints.map(computeBounds);
    const dispX = cablePoints.map((pts) => new Float32Array(pts.length));
    const dispY = cablePoints.map((pts) => new Float32Array(pts.length));
    const dispZ = cablePoints.map((pts) => new Float32Array(pts.length));
    const dispMagSq = cablePoints.map((pts) => new Float32Array(pts.length));
    const anyLiftFlags = new Uint8Array(count);

    const stampVec = (
      cableIdx: number,
      centerFloat: number,
      vx: number,
      vy: number,
      vz: number,
    ) => {
      const mSq = vx * vx + vy * vy + vz * vz;
      if (mSq <= 1e-5) return;
      const len = cablePoints[cableIdx].length;
      const dxArr = dispX[cableIdx];
      const dyArr = dispY[cableIdx];
      const dzArr = dispZ[cableIdx];
      const mArr = dispMagSq[cableIdx];
      anyLiftFlags[cableIdx] = 1;
      const cIdx = Math.round(centerFloat);
      for (let dk = -halfK; dk <= halfK; dk++) {
        const k = cIdx + dk;
        if (k <= 0 || k >= len - 1) continue;
        const w = kernel[Math.abs(dk)];
        const wSq = mSq * w * w;
        if (wSq > mArr[k]) {
          mArr[k] = wSq;
          dxArr[k] = vx * w;
          dyArr[k] = vy * w;
          dzArr[k] = vz * w;
        }
      }
    };

    for (let b = 1; b < count; b++) {
      const ptsB = cablePoints[b];
      const lenB = ptsB.length;
      const bndB = bounds[b];

      for (let a = 0; a < b; a++) {
        const bndA = bounds[a];
        if (
          bndA.maxX + pad < bndB.minX ||
          bndA.minX - pad > bndB.maxX ||
          bndA.maxY + pad < bndB.minY ||
          bndA.minY - pad > bndB.maxY ||
          bndA.maxZ + pad < bndB.minZ ||
          bndA.minZ - pad > bndB.maxZ
        ) {
          continue;
        }

        const ptsA = cablePoints[a];
        const lenA = ptsA.length;
        const aGoesOverB = aOverB[a * count + b] === 1;

        for (let i = 0; i < lenB - 1; i++) {
          const pB0 = ptsB[i];
          const pB1 = ptsB[i + 1];
          const segBMinX = Math.min(pB0.x, pB1.x) - pad;
          const segBMaxX = Math.max(pB0.x, pB1.x) + pad;
          const segBMinY = Math.min(pB0.y, pB1.y) - pad;
          const segBMaxY = Math.max(pB0.y, pB1.y) + pad;
          if (
            segBMaxX < bndA.minX ||
            segBMinX > bndA.maxX ||
            segBMaxY < bndA.minY ||
            segBMinY > bndA.maxY
          ) {
            continue;
          }

          for (let j = 0; j < lenA - 1; j++) {
            const pA0 = ptsA[j];
            const pA1 = ptsA[j + 1];
            if (
              Math.max(pA0.x, pA1.x) < segBMinX ||
              Math.min(pA0.x, pA1.x) > segBMaxX ||
              Math.max(pA0.y, pA1.y) < segBMinY ||
              Math.min(pA0.y, pA1.y) > segBMaxY
            ) {
              continue;
            }

            closestSegmentToSegment(pB0, pB1, pA0, pA1, segRes);
            if (segRes.distSq >= minSepSq) continue;

            const posB = i + segRes.s;
            const posA = j + segRes.t;
            const endDistB = Math.min(posB, lenB - 1 - posB);
            const endDistA = Math.min(posA, lenA - 1 - posA);
            const margin = isExactPhase ? 0.35 : 0.25;

            // Near a pinned plug boot: deflect the MORE mobile cable radially in 3D around the boot
            // (prevents steep Z-towers when a cable exits its plug right behind a crossing cord!)
            if (endDistB < 6.0 && endDistA > endDistB + 1.5) {
              const d = Math.sqrt(segRes.distSq);
              const push = minSepMm - d + margin;
              if (d > 1e-4) {
                stampVec(a, posA, (-segRes.dx / d) * push, (-segRes.dy / d) * push, (-segRes.dz / d) * push);
              } else {
                stampVec(a, posA, 0, nY * push, nZ * push);
              }
            } else if (endDistA < 6.0 && endDistB > endDistA + 1.5) {
              const d = Math.sqrt(segRes.distSq);
              const push = minSepMm - d + margin;
              if (d > 1e-4) {
                stampVec(b, posB, (segRes.dx / d) * push, (segRes.dy / d) * push, (segRes.dz / d) * push);
              } else {
                stampVec(b, posB, 0, nY * push, nZ * push);
              }
            } else if (aGoesOverB) {
              const projN = -segRes.dy * nY - segRes.dz * nZ;
              const perpSq = Math.max(0, segRes.distSq - projN * projN);
              const targetProjN = Math.sqrt(Math.max(0, minSepSq - perpSq));
              const needed = targetProjN - projN + margin;
              stampVec(a, posA, 0, nY * needed, nZ * needed);
            } else {
              const projN = segRes.dy * nY + segRes.dz * nZ;
              const perpSq = Math.max(0, segRes.distSq - projN * projN);
              const targetProjN = Math.sqrt(Math.max(0, minSepSq - perpSq));
              const needed = targetProjN - projN + margin;
              stampVec(b, posB, 0, nY * needed, nZ * needed);
            }
          }
        }
      }
    }

    // Apply accumulated displacements cleanly to every cable that needed separation
    for (let c = 0; c < count; c++) {
      if (!anyLiftFlags[c]) continue;
      const pts = cablePoints[c];
      const len = pts.length;
      const dxArr = dispX[c];
      const dyArr = dispY[c];
      const dzArr = dispZ[c];

      for (let i = 1; i < len - 1; i++) {
        const distFromEnd = Math.min(i, len - 1 - i);
        const endFade = distFromEnd >= 3 ? 1.0 : distFromEnd / 3.0;
        pts[i].x += dxArr[i] * endFade;
        pts[i].y += dyArr[i] * endFade;
        pts[i].z += dzArr[i] * endFade;
      }

      if (!isExactPhase) {
        const copyX = new Float32Array(len);
        const copyY = new Float32Array(len);
        const copyZ = new Float32Array(len);
        for (let i = 0; i < len; i++) {
          copyX[i] = pts[i].x;
          copyY[i] = pts[i].y;
          copyZ[i] = pts[i].z;
        }
        for (let i = 3; i < len - 3; i++) {
          pts[i].x = THREE.MathUtils.lerp(copyX[i], 0.5 * (copyX[i - 1] + copyX[i + 1]), 0.18);
          pts[i].y = THREE.MathUtils.lerp(copyY[i], 0.5 * (copyY[i - 1] + copyY[i + 1]), 0.18);
          pts[i].z = THREE.MathUtils.lerp(copyZ[i], 0.5 * (copyZ[i - 1] + copyZ[i + 1]), 0.18);
        }
      }
    }
  }
}

function buildWeightedCableCurve(
  exitA: THREE.Vector3,
  dirA: THREE.Vector3,
  exitB: THREE.Vector3,
  dirB: THREE.Vector3,
  caseYOffset: number,
  tiltRad: number,
  deskFloorY: number,
  slackFactor: number,
): THREE.CatmullRomCurve3 {
  const pts = sampleWeightedCablePoints(
    exitA,
    dirA,
    exitB,
    dirB,
    caseYOffset,
    tiltRad,
    deskFloorY,
    slackFactor,
  );
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

/**
 * Slimline 1:1 mm molded 3.5 mm Eurorack patch plug.
 * Local origin sits on the faceplate surface (z = 0), extending into +Z along the jack axis.
 */
function StandardPlugMesh({
  color,
  highlighted,
  opacity,
}: {
  color: string;
  highlighted: boolean;
  opacity: number;
}) {
  const mode = useRenderMode();
  const transparent = opacity < 0.99;

  const bodyColor = useMemo(() => {
    const c = new THREE.Color(color);
    if (highlighted) c.lerp(new THREE.Color('#ffffff'), 0.25);
    return `#${c.getHexString()}`;
  }, [color, highlighted]);

  const bootColor = useMemo(() => {
    const c = new THREE.Color(color);
    c.multiplyScalar(0.72);
    if (highlighted) c.lerp(new THREE.Color('#ffffff'), 0.18);
    return `#${c.getHexString()}`;
  }, [color, highlighted]);

  return (
    <group>
      {/* Chrome 3.5 mm sleeve collar seated cleanly inside the jack bore */}
      <mesh position={[0, 0, 2.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[2.15, 2.15, 2.2, 16]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: '#d8dee9',
            metalness: 0.9,
            roughness: 0.22,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Main molded PVC grip barrel (satin tapered slimline body) */}
      <mesh position={[0, 0, 9.1]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.55, 3.85, 11.2, 18]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: bodyColor,
            metalness: 0.05,
            roughness: 0.46,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* 3 subtle dark tactile grip rings around the molded plug body */}
      {[6.2, 8.2, 10.2].map((zPos) => (
        <mesh key={zPos} position={[0, 0, zPos]}>
          <torusGeometry args={[3.68, 0.28, 8, 20]} />
          <meshStandardMaterial
            {...resolveMaterialProps(mode, {
              color: '#14171c',
              metalness: 0.08,
              roughness: 0.72,
              transparent,
              opacity,
            })}
          />
        </mesh>
      ))}

      {/* Chamfered rear shoulder */}
      <mesh position={[0, 0, 15.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[2.55, 3.55, 1.8, 16]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: bootColor,
            metalness: 0.04,
            roughness: 0.54,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Flexible tapered strain-relief boot */}
      <mesh position={[0, 0, 19.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.82, 2.52, 5.8, 14]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: bootColor,
            metalness: 0.03,
            roughness: 0.58,
            transparent,
            opacity,
          })}
        />
      </mesh>
    </group>
  );
}

/**
 * Authentic Tiptop Audio-style Stackcable 3.5 mm plug!
 */
function StackcablePlugMesh({
  color,
  highlighted,
  opacity,
  hasPlugStackedOnBack,
}: {
  color: string;
  highlighted: boolean;
  opacity: number;
  hasPlugStackedOnBack: boolean;
}) {
  const mode = useRenderMode();
  const transparent = opacity < 0.99;

  const accentColor = useMemo(() => {
    const c = new THREE.Color(color);
    if (highlighted) c.lerp(new THREE.Color('#ffffff'), 0.25);
    return `#${c.getHexString()}`;
  }, [color, highlighted]);

  const housingColor = highlighted ? '#2d333f' : '#181b21';

  return (
    <group>
      {/* Seated chrome 3.5 mm base collar */}
      <mesh position={[0, 0, 2.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[2.2, 2.2, 2.2, 16]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: '#d8dee9',
            metalness: 0.9,
            roughness: 0.22,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Main matte-black Stackcable body housing */}
      <mesh position={[0, 0, 10.3]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.35, 4.45, 13.4, 20]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: housingColor,
            metalness: 0.08,
            roughness: 0.58,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Signature Tiptop-style bright color-coded identification collar */}
      <mesh position={[0, 0, 6.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[4.58, 4.58, 2.8, 20]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: accentColor,
            metalness: 0.06,
            roughness: 0.42,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Upper color accent ring framing the rear pass-through socket */}
      <mesh position={[0, 0, 16.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[4.48, 4.48, 1.3, 20]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: accentColor,
            metalness: 0.06,
            roughness: 0.42,
            transparent,
            opacity,
          })}
        />
      </mesh>

      {/* Integrated Rear 3.5 mm Female Pass-Through Jack (chrome dress nut + dark bore) */}
      <mesh position={[0, 0, 17.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[3.3, 3.5, 1.6, 20]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: '#d8dee9',
            metalness: 0.92,
            roughness: 0.2,
            transparent,
            opacity,
          })}
        />
      </mesh>
      {!hasPlugStackedOnBack && (
        <mesh position={[0, 0, 18.74]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.82, 1.82, 0.14, 16]} />
          <meshStandardMaterial
            {...resolveMaterialProps(mode, {
              color: '#050608',
              metalness: 0.1,
              roughness: 0.95,
              transparent,
              opacity,
            })}
          />
        </mesh>
      )}

      {/* Downward-angled side cable strain-relief shoulder */}
      <group position={[0, -5.6, 12.2]} rotation={[-0.6, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[2.55, 1.82, 8.2, 14]} />
          <meshStandardMaterial
            {...resolveMaterialProps(mode, {
              color: accentColor,
              metalness: 0.04,
              roughness: 0.5,
              transparent,
              opacity,
            })}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Renders a single complete 3D patch cable (both plugs + non-intersecting draped jacket) */
function SinglePatchCable3D({
  cable,
  curve,
  fromTf,
  toTf,
  fromStackLevel,
  toStackLevel,
  fromHasStackedOnBack,
  toHasStackedOnBack,
  opacity,
  patchMode,
  isHovered,
  onHoverChange,
  onUnplug,
}: {
  cable: PatchCable;
  curve: THREE.CatmullRomCurve3;
  fromTf: JackWorldTransform;
  toTf: JackWorldTransform;
  fromStackLevel: number;
  toStackLevel: number;
  fromHasStackedOnBack: boolean;
  toHasStackedOnBack: boolean;
  opacity: number;
  patchMode: boolean;
  isHovered: boolean;
  onHoverChange: (cableId: string | null) => void;
  onUnplug: (cableId: string) => void;
}) {
  const mode = useRenderMode();
  const transparent = opacity < 0.99;

  const fromPlugPos = useMemo(
    () => fromTf.position.clone().addScaledVector(fromTf.normal, fromStackLevel * STACKCABLE_STEP_MM),
    [fromTf, fromStackLevel],
  );
  const toPlugPos = useMemo(
    () => toTf.position.clone().addScaledVector(toTf.normal, toStackLevel * STACKCABLE_STEP_MM),
    [toTf, toStackLevel],
  );

  const tubeGeometry = useMemo(
    () => new THREE.TubeGeometry(curve, 72, CABLE_RADIUS_MM, 12, false),
    [curve],
  );

  useEffect(() => () => tubeGeometry.dispose(), [tubeGeometry]);

  const cordColor = useMemo(() => {
    const c = new THREE.Color(cable.color);
    if (isHovered) c.lerp(new THREE.Color('#ffffff'), 0.28);
    return `#${c.getHexString()}`;
  }, [cable.color, isHovered]);

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (!patchMode) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverChange(cable.id);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    if (!patchMode) return;
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!patchMode) return;
    e.stopPropagation();
    onUnplug(cable.id);
  };

  return (
    <group>
      {/* Smooth matte PVC patch cord */}
      <mesh
        geometry={tubeGeometry}
        castShadow={!transparent}
        receiveShadow
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: cordColor,
            metalness: 0.02,
            roughness: 0.72,
            transparent,
            opacity: isHovered ? Math.min(1, opacity + 0.35) : opacity,
          })}
        />
      </mesh>

      {/* Source End Plug */}
      <group
        position={[fromPlugPos.x, fromPlugPos.y, fromPlugPos.z]}
        rotation={[fromTf.rotX, 0, 0]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        {cable.kind === 'stackcable' ? (
          <StackcablePlugMesh
            color={cable.color}
            highlighted={isHovered}
            opacity={opacity}
            hasPlugStackedOnBack={fromHasStackedOnBack}
          />
        ) : (
          <StandardPlugMesh color={cable.color} highlighted={isHovered} opacity={opacity} />
        )}
      </group>

      {/* Destination End Plug */}
      <group
        position={[toPlugPos.x, toPlugPos.y, toPlugPos.z]}
        rotation={[toTf.rotX, 0, 0]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        {cable.kind === 'stackcable' ? (
          <StackcablePlugMesh
            color={cable.color}
            highlighted={isHovered}
            opacity={opacity}
            hasPlugStackedOnBack={toHasStackedOnBack}
          />
        ) : (
          <StandardPlugMesh color={cable.color} highlighted={isHovered} opacity={opacity} />
        )}
      </group>
    </group>
  );
}

/** Live dangling weighted preview cable while actively patching from a source jack */
function LiveDraggingCable3D({
  sourceTf,
  sourceStackLevel,
  hoveredTargetTf,
  hoveredTargetStackLevel,
  cursorWorldPos,
  kind,
  color,
  validation,
  caseYOffset,
  tiltRad,
  deskFloorY,
}: {
  sourceTf: JackWorldTransform;
  sourceStackLevel: number;
  hoveredTargetTf: JackWorldTransform | null;
  hoveredTargetStackLevel: number;
  cursorWorldPos: THREE.Vector3;
  kind: CableKind;
  color: string;
  validation: PatchValidationResult | null;
  caseYOffset: number;
  tiltRad: number;
  deskFloorY: number;
}) {
  const mode = useRenderMode();

  const sourcePlugPos = useMemo(
    () => sourceTf.position.clone().addScaledVector(sourceTf.normal, sourceStackLevel * STACKCABLE_STEP_MM),
    [sourceTf, sourceStackLevel],
  );

  const previewColor =
    validation && !validation.valid
      ? validation.severity === 'error'
        ? '#ef4444'
        : '#f59e0b'
      : color;

  const tubeGeometry = useMemo(() => {
    const exitA = getPlugCordExit(sourceTf, kind, sourceStackLevel);
    let exitBPos: THREE.Vector3;
    let exitBDir: THREE.Vector3;

    if (hoveredTargetTf) {
      const exitB = getPlugCordExit(hoveredTargetTf, kind, hoveredTargetStackLevel);
      exitBPos = exitB.exitPos;
      exitBDir = exitB.exitDir;
    } else {
      exitBPos = cursorWorldPos.clone();
      exitBDir = new THREE.Vector3(0, 0.2, 0.98).normalize();
    }

    const curve = buildWeightedCableCurve(
      exitA.exitPos,
      exitA.exitDir,
      exitBPos,
      exitBDir,
      caseYOffset,
      tiltRad,
      deskFloorY,
      0.96,
    );
    return new THREE.TubeGeometry(curve, 44, CABLE_RADIUS_MM, 12, false);
  }, [
    sourceTf,
    sourceStackLevel,
    hoveredTargetTf,
    hoveredTargetStackLevel,
    cursorWorldPos,
    kind,
    caseYOffset,
    tiltRad,
    deskFloorY,
  ]);

  useEffect(() => () => tubeGeometry.dispose(), [tubeGeometry]);

  const targetPlugPos = useMemo(() => {
    if (!hoveredTargetTf) return null;
    return hoveredTargetTf.position
      .clone()
      .addScaledVector(hoveredTargetTf.normal, hoveredTargetStackLevel * STACKCABLE_STEP_MM);
  }, [hoveredTargetTf, hoveredTargetStackLevel]);

  return (
    <group>
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: previewColor,
            metalness: 0.02,
            roughness: 0.68,
            transparent: true,
            opacity: 0.92,
          })}
        />
      </mesh>

      {/* Seated source end plug */}
      <group
        position={[sourcePlugPos.x, sourcePlugPos.y, sourcePlugPos.z]}
        rotation={[sourceTf.rotX, 0, 0]}
      >
        {kind === 'stackcable' ? (
          <StackcablePlugMesh
            color={previewColor}
            highlighted
            opacity={0.95}
            hasPlugStackedOnBack={false}
          />
        ) : (
          <StandardPlugMesh color={previewColor} highlighted opacity={0.95} />
        )}
      </group>

      {/* Snapped target preview plug when hovering a destination jack */}
      {hoveredTargetTf && targetPlugPos && (
        <group
          position={[targetPlugPos.x, targetPlugPos.y, targetPlugPos.z]}
          rotation={[hoveredTargetTf.rotX, 0, 0]}
        >
          {kind === 'stackcable' ? (
            <StackcablePlugMesh
              color={previewColor}
              highlighted
              opacity={0.8}
              hasPlugStackedOnBack={false}
            />
          ) : (
            <StandardPlugMesh color={previewColor} highlighted opacity={0.8} />
          )}
        </group>
      )}
    </group>
  );
}

export interface PatchCableSystemProps {
  modulesById: Map<string, ModuleSpec>;
  placements: RackPlacement[];
  cables: PatchCable[];
  caseYOffset: number;
  tiltRad: number;
  deskFloorY: number;
  patchMode: boolean;
  activeCableKind: CableKind;
  activeCableColor: string;
  cableOpacity: number;
  draggingOverride?: {
    moduleId: string;
    worldPos: [number, number, number];
    rotX: number;
    onDesk: boolean;
  } | null;
  pendingSource: JackRef | null;
  hoveredJack: JackRef | null;
  cursorWorldPos: THREE.Vector3;
  onJackPointerDown: (ref: JackRef, e: ThreeEvent<PointerEvent>) => void;
  onJackPointerUp: (ref: JackRef, e: ThreeEvent<PointerEvent>) => void;
  onJackHover: (ref: JackRef | null) => void;
  onHoverCableChange: (cable: PatchCable | null) => void;
  onUnplugCable: (cableId: string) => void;
}

export function PatchCableSystem({
  modulesById,
  placements,
  cables,
  caseYOffset,
  tiltRad,
  deskFloorY,
  patchMode,
  activeCableKind,
  activeCableColor,
  cableOpacity,
  draggingOverride,
  pendingSource,
  hoveredJack,
  cursorWorldPos,
  onJackPointerDown,
  onJackPointerUp,
  onJackHover,
  onHoverCableChange,
  onUnplugCable,
}: PatchCableSystemProps) {
  const [hoveredCableId, setHoveredCableId] = useState<string | null>(null);

  const jackTransforms = useMemo(
    () =>
      computeAllJackWorldTransforms(
        modulesById,
        placements,
        caseYOffset,
        tiltRad,
        deskFloorY,
        draggingOverride,
      ),
    [modulesById, placements, caseYOffset, tiltRad, deskFloorY, draggingOverride],
  );

  const jackStacks = useMemo(() => computeJackStacks(cables), [cables]);

  // Pre-resolve ALL mounted cable curves together so newer cables smoothly bridge OVER
  // earlier cables at every crossing — zero cable-to-cable pass-through and zero jiggle!
  const resolvedMountedCables = useMemo(() => {
    const findSlot = (ref: JackRef, cableId: string, end: 'from' | 'to') => {
      const slots = jackStacks.get(jackKey(ref)) ?? [];
      const idx = slots.findIndex((s) => s.cableId === cableId && s.end === end);
      return {
        level: idx >= 0 ? slots[idx].stackLevel : 0,
        hasStackedOnBack: idx >= 0 && idx < slots.length - 1,
      };
    };

    const entries: Array<{
      cable: PatchCable;
      fromTf: JackWorldTransform;
      toTf: JackWorldTransform;
      fromSlot: { level: number; hasStackedOnBack: boolean };
      toSlot: { level: number; hasStackedOnBack: boolean };
      pts: THREE.Vector3[];
    }> = [];

    for (const cable of cables) {
      const fromTf = jackTransforms.get(jackKey(cable.from));
      const toTf = jackTransforms.get(jackKey(cable.to));
      if (!fromTf || !toTf) continue;

      const fromSlot = findSlot(cable.from, cable.id, 'from');
      const toSlot = findSlot(cable.to, cable.id, 'to');
      const exitA = getPlugCordExit(fromTf, cable.kind, fromSlot.level);
      const exitB = getPlugCordExit(toTf, cable.kind, toSlot.level);

      const pts = sampleWeightedCablePoints(
        exitA.exitPos,
        exitA.exitDir,
        exitB.exitPos,
        exitB.exitDir,
        caseYOffset,
        tiltRad,
        deskFloorY,
        cable.slackFactor,
      );
      entries.push({ cable, fromTf, toTf, fromSlot, toSlot, pts });
    }

    // Build collision capsules for every occupied jack's mounted plug stack (including tall Stackcables!)
    const plugCapsules: PlugCapsule[] = [];
    for (const [k, slots] of jackStacks.entries()) {
      if (slots.length === 0) continue;
      const tf = jackTransforms.get(k);
      if (!tf) continue;
      const topSlot = slots[slots.length - 1];
      const tipAxial =
        topSlot.stackLevel * STACKCABLE_STEP_MM + (topSlot.kind === 'stackcable' ? 19.2 : 21.8);
      const maxRadius = slots.some((s) => s.kind === 'stackcable') ? 4.6 : 3.9;
      plugCapsules.push({
        jackKey: k,
        base: tf.position.clone().addScaledVector(tf.normal, 2.0),
        tip: tf.position.clone().addScaledVector(tf.normal, tipAxial),
        radius: maxRadius,
      });
    }

    // Separate every crossing cable & protruding plug cleanly along +panelNormal in plug-in order
    resolveCableCrossings(
      entries.map((e) => e.pts),
      entries.map((e) => [jackKey(e.cable.from), jackKey(e.cable.to)]),
      plugCapsules,
      tiltRad,
    );

    return entries.map((e) => ({
      cable: e.cable,
      fromTf: e.fromTf,
      toTf: e.toTf,
      fromSlot: e.fromSlot,
      toSlot: e.toSlot,
      curve: new THREE.CatmullRomCurve3(e.pts, false, 'centripetal', 0.5),
    }));
  }, [cables, jackTransforms, jackStacks, caseYOffset, tiltRad, deskFloorY]);

  const hoveredValidation = useMemo<PatchValidationResult | null>(() => {
    if (!pendingSource || !hoveredJack) return null;
    if (isSameJack(pendingSource, hoveredJack)) return null;
    return validatePatchConnection(cables, modulesById, pendingSource, hoveredJack, activeCableKind);
  }, [pendingSource, hoveredJack, cables, modulesById, activeCableKind]);

  const validTargetKeys = useMemo(() => {
    const valid = new Set<string>();
    if (!patchMode || !pendingSource) return valid;
    for (const [key, tf] of jackTransforms.entries()) {
      if (isSameJack(pendingSource, tf.meta.ref)) continue;
      const res = validatePatchConnection(
        cables,
        modulesById,
        pendingSource,
        tf.meta.ref,
        activeCableKind,
      );
      if (res.valid) valid.add(key);
    }
    return valid;
  }, [patchMode, pendingSource, jackTransforms, cables, modulesById, activeCableKind]);

  const handleCableHover = (cableId: string | null) => {
    setHoveredCableId(cableId);
    const found = cableId ? cables.find((c) => c.id === cableId) ?? null : null;
    onHoverCableChange(found);
  };

  const getPreviewStackLevel = (ref: JackRef): number => {
    const slots: JackStackSlot[] = jackStacks.get(jackKey(ref)) ?? [];
    if (slots.length === 0) return 0;
    const top = slots[slots.length - 1];
    if (top.kind === 'stackcable') return slots.length;
    if (activeCableKind === 'stackcable') return 0;
    return slots.length;
  };

  const pendingSourceTf = pendingSource ? jackTransforms.get(jackKey(pendingSource)) ?? null : null;
  const hoveredTargetTf =
    pendingSource && hoveredJack && !isSameJack(pendingSource, hoveredJack)
      ? jackTransforms.get(jackKey(hoveredJack)) ?? null
      : null;

  return (
    <group>
      {/* 1. All Mounted 3D Patch Cables & Tiptop Stackcables (crossing-resolved!) */}
      {cableOpacity > 0.02 &&
        resolvedMountedCables.map(({ cable, curve, fromTf, toTf, fromSlot, toSlot }) => (
          <SinglePatchCable3D
            key={cable.id}
            cable={cable}
            curve={curve}
            fromTf={fromTf}
            toTf={toTf}
            fromStackLevel={fromSlot.level}
            toStackLevel={toSlot.level}
            fromHasStackedOnBack={fromSlot.hasStackedOnBack}
            toHasStackedOnBack={toSlot.hasStackedOnBack}
            opacity={cableOpacity}
            patchMode={patchMode && !pendingSource}
            isHovered={hoveredCableId === cable.id}
            onHoverChange={handleCableHover}
            onUnplug={onUnplugCable}
          />
        ))}

      {/* 2. Live Weighted Preview Cable while Dragging / Click-Patching */}
      {patchMode && pendingSource && pendingSourceTf && (
        <LiveDraggingCable3D
          sourceTf={pendingSourceTf}
          sourceStackLevel={getPreviewStackLevel(pendingSource)}
          hoveredTargetTf={hoveredTargetTf}
          hoveredTargetStackLevel={hoveredJack ? getPreviewStackLevel(hoveredJack) : 0}
          cursorWorldPos={cursorWorldPos}
          kind={activeCableKind}
          color={activeCableColor}
          validation={hoveredValidation}
          caseYOffset={caseYOffset}
          tiltRad={tiltRad}
          deskFloorY={deskFloorY}
        />
      )}

      {/* 3. Interactive Jack Hit-Targets & Visual Signal-Flow Rings (active in Patch mode) */}
      {patchMode &&
        Array.from(jackTransforms.values()).map((tf) => {
          const slots = jackStacks.get(tf.meta.key) ?? [];
          const topSlot = slots.length > 0 ? slots[slots.length - 1] : null;
          const hasOpenStackSocket = topSlot?.kind === 'stackcable';

          const axialOffset = hasOpenStackSocket
            ? slots.length * STACKCABLE_STEP_MM + 2.6
            : slots.length > 0
              ? slots.length * STACKCABLE_STEP_MM + 3.8
              : 3.6;
          const hitPos = tf.position.clone().addScaledVector(tf.normal, axialOffset);

          const isSource = Boolean(pendingSource && isSameJack(pendingSource, tf.meta.ref));
          const isHovered = Boolean(hoveredJack && isSameJack(hoveredJack, tf.meta.ref));
          const isValidTarget = validTargetKeys.has(tf.meta.key);

          let ringColor: string | null = null;
          let ringOpacity = 0;
          let ringScale = 1.0;

          if (isSource) {
            ringColor = '#ffffff';
            ringOpacity = 0.95;
            ringScale = 1.15;
          } else if (isHovered && pendingSource) {
            if (hoveredValidation && !hoveredValidation.valid) {
              ringColor = hoveredValidation.severity === 'error' ? '#ef4444' : '#f59e0b';
              ringOpacity = 0.98;
              ringScale = 1.25;
            } else {
              ringColor = '#00ff66';
              ringOpacity = 0.98;
              ringScale = 1.22;
            }
          } else if (isHovered) {
            const isOccupiedClosed = slots.length > 0 && !hasOpenStackSocket;
            ringColor = isOccupiedClosed
              ? '#f97316'
              : tf.meta.connectorSize !== '3.5mm'
                ? '#f59e0b'
                : tf.meta.direction === 'output'
                  ? '#38bdf8'
                  : '#00ff66';
            ringOpacity = 0.95;
            ringScale = 1.16;
          } else if (pendingSource && isValidTarget) {
            ringColor = hasOpenStackSocket ? '#38bdf8' : '#00ff66';
            ringOpacity = 0.42;
            ringScale = 1.0;
          } else if (!pendingSource && hasOpenStackSocket) {
            ringColor = '#38bdf8';
            ringOpacity = 0.36;
            ringScale = 0.92;
          }

          return (
            <group
              key={tf.meta.key}
              position={[hitPos.x, hitPos.y, hitPos.z]}
              rotation={[tf.rotX, 0, 0]}
            >
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  const isOccupiedClosed = !pendingSource && slots.length > 0 && !hasOpenStackSocket;
                  document.body.style.cursor = isOccupiedClosed ? 'pointer' : 'crosshair';
                  onJackHover(tf.meta.ref);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'auto';
                  onJackHover(null);
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onJackPointerDown(tf.meta.ref, e);
                }}
                onPointerUp={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onJackPointerUp(tf.meta.ref, e);
                }}
              >
                <circleGeometry args={[5.4, 18]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>

              {ringColor && ringOpacity > 0 && (
                <mesh scale={[ringScale, ringScale, 1]}>
                  <ringGeometry args={[3.5, 4.9, 24]} />
                  <meshBasicMaterial
                    color={ringColor}
                    transparent
                    opacity={ringOpacity}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          );
        })}
    </group>
  );
}
