import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { EURORACK_STANDARDS } from '../schema/components.ts';
import type { ModuleSpec } from '../schema/module.ts';
import {
  computeRowGaps,
  RACKBRUTE_ROW_DEPTH_LIMITS,
  RACKBRUTE_ROW_HP,
  resolveForgivingInsert,
  type ForgivingInsertResult,
  type RackGap,
  type RackPlacement,
} from '../schema/rackLayout.ts';
import {
  checkJackOccupancy,
  computeJackStacks,
  evaluateMountedCables,
  getJackMeta,
  isSameJack,
  validatePatchConnection,
  type CableKind,
  type JackRef,
  type PatchCable,
  type PatchValidationResult,
  type PatchWarningBanner,
} from '../schema/patchCables.ts';
import { EurorackRail } from './EurorackRail.tsx';
import { useHardwareInteraction } from './interaction.ts';
import { ModuleAssembly } from './ModuleAssembly.tsx';
import { PatchCableSystem } from './PatchCableSystem.tsx';
import { resolveMaterialProps, useRenderMode } from './materials.ts';

const CASE_GLB_URL = '/models/cases/arturia_rackbrute_6u.glb?v=2';
const WOOD_TEX_URL = '/reference-images/cases/arturia-rackbrute-6u/woodgrain.jpg';
const WOOD_BUMP_URL = '/reference-images/cases/arturia-rackbrute-6u/woodgrain-bump.jpg';
const BACK_TEX_URL = '/reference-images/cases/arturia-rackbrute-6u/back-panel.png';

useGLTF.preload(CASE_GLB_URL);

export interface ArturiaRackBrute6UProps {
  /** All modules in the user's RackBrute 6U + workbench pool */
  modules: ModuleSpec[];
  /** Explicit HP slot placements (on Row 1/2 rails or laying flat on the studio desk) */
  placements: RackPlacement[];
  /** World Y coordinate of the studio desk surface */
  deskFloorY: number;
  /** Authentic 14° studio desktop tilt resting on Link Y-legs & foam carry handle */
  tilted?: boolean;
  xrayMode?: boolean;
  showScrews?: boolean;
  useReferenceTexture?: boolean;
  showDepthLimits?: boolean;
  /** When true, clicking & dragging any unlocked module moves it across rails or out onto the desk */
  arrangeMode?: boolean;
  /** When true, clicking or dragging between jacks patches 3D cables & Tiptop Stackcables */
  patchMode?: boolean;
  /** Active patch cables in the rack */
  patchCables?: PatchCable[];
  /** Cable type to plug in ('standard' or 'stackcable') */
  activeCableKind?: CableKind;
  /** Active patch cable color hex */
  activeCableColor?: string;
  /** Patch cable opacity (0..1, allowing dim/transparent view while turning knobs) */
  cableOpacity?: number;
  /** Show live translucent in-rail open HP space rulers for every gap between/after modules */
  showGaps?: boolean;
  selectedModuleId?: string;
  onSelectModule?: (moduleId: string) => void;
  /** Commits an updated placements snapshot (supporting multi-module forgiving nudges and desk drops) */
  onCommitPlacements?: (nextPlacements: RackPlacement[]) => void;
  /** Adds a validated patch cable */
  onAddPatchCable?: (
    from: JackRef,
    to: JackRef,
    validation: PatchValidationResult,
    override?: { kind: CableKind; color: string },
  ) => void;
  /** Unplugs an existing patch cable */
  onRemovePatchCable?: (cableId: string) => void;
  /** Surfaces an educational warning/error banner when attempting an irrational patch */
  onPatchWarning?: (banner: PatchWarningBanner) => void;
}

const ROW_HP = RACKBRUTE_ROW_HP;
const HP_MM = EURORACK_STANDARDS.HP_MM;
const INNER_WIDTH_MM = ROW_HP * HP_MM; // 447.04 mm
const ROW1_CENTER_Y = 68.5;
const ROW2_CENTER_Y = -68.5;
const RAIL_Y_OFFSET =
  EURORACK_STANDARDS.HEIGHT_3U_MM / 2 - EURORACK_STANDARDS.MOUNTING_HOLE_Y_OFFSET_MM; // 61.25 mm

function hpSlotToCenterX(startHp: number, widthHp: number): number {
  return -INNER_WIDTH_MM / 2 + (startHp + widthHp / 2) * HP_MM;
}

function rowToCenterY(row: 0 | 1): number {
  return row === 0 ? ROW1_CENTER_Y : ROW2_CENTER_Y;
}

/** Transforms a local point (lx, ly, lz) inside the tilted RackBrute case group to world coordinates */
function caseLocalToWorld(
  lx: number,
  ly: number,
  lz: number,
  caseYOffset: number,
  tiltRad: number,
): [number, number, number] {
  const c = Math.cos(tiltRad);
  const s = Math.sin(tiltRad);
  return [lx, caseYOffset + ly * c - lz * s, ly * s + lz * c];
}

function RackBruteShell({ xrayMode }: { xrayMode: boolean }) {
  const mode = useRenderMode();
  const { nodes } = useGLTF(CASE_GLB_URL);
  const [woodTex, woodBump, backTex] = useTexture([WOOD_TEX_URL, WOOD_BUMP_URL, BACK_TEX_URL]);

  useEffect(() => {
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = 8;
    woodTex.needsUpdate = true;

    woodBump.wrapS = THREE.RepeatWrapping;
    woodBump.wrapT = THREE.RepeatWrapping;
    woodBump.anisotropy = 8;
    woodBump.needsUpdate = true;

    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = 8;
    backTex.needsUpdate = true;
  }, [woodTex, woodBump, backTex]);

  const chassis = nodes.chassis_shell as THREE.Mesh | undefined;
  const bumpers = nodes.rear_bumpers as THREE.Mesh | undefined;
  const wood = nodes.wood_cheeks as THREE.Mesh | undefined;
  const bolts = nodes.wood_bolts as THREE.Mesh | undefined;
  const spacers = nodes.red_spacers as THREE.Mesh | undefined;
  const busPcb = nodes.bus_pcb as THREE.Mesh | undefined;
  const busHeaders = nodes.bus_headers as THREE.Mesh | undefined;
  const linkAlum = nodes.link_aluminum as THREE.Mesh | undefined;
  const linkRubber = nodes.link_rubber as THREE.Mesh | undefined;
  const linkAmber = nodes.link_amber as THREE.Mesh | undefined;

  return (
    <group>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {chassis && (
          <mesh geometry={chassis.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#2f3e4d',
                metalness: 0.4,
                roughness: 0.48,
                transparent: xrayMode,
                opacity: xrayMode ? 0.25 : 1,
              })}
            />
          </mesh>
        )}
        {bumpers && (
          <mesh geometry={bumpers.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#17191e',
                metalness: 0.04,
                roughness: 0.68,
              })}
            />
          </mesh>
        )}
        {wood && (
          <mesh geometry={wood.geometry} castShadow receiveShadow>
            {mode === 'realistic' ? (
              <meshStandardMaterial
                map={woodTex}
                bumpMap={woodBump}
                bumpScale={0.45}
                metalness={0.02}
                roughness={0.52}
                transparent={xrayMode}
                opacity={xrayMode ? 0.32 : 1}
              />
            ) : (
              <meshStandardMaterial
                {...resolveMaterialProps(mode, { color: '#7d5028', roughness: 0.52 })}
              />
            )}
          </mesh>
        )}
        {bolts && (
          <mesh geometry={bolts.geometry} castShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#161920',
                metalness: 0.72,
                roughness: 0.36,
              })}
            />
          </mesh>
        )}
        {spacers && (
          <mesh geometry={spacers.geometry}>
            {mode === 'realistic' ? (
              <meshPhysicalMaterial
                color="#df2914"
                emissive="#5c0a04"
                emissiveIntensity={0.22}
                roughness={0.1}
                metalness={0.02}
                clearcoat={1.0}
                clearcoatRoughness={0.08}
                ior={1.49}
                reflectivity={0.9}
                transparent
                opacity={0.6}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                {...resolveMaterialProps(mode, { color: '#df2914', roughness: 0.25 })}
              />
            )}
          </mesh>
        )}
        {busPcb && (
          <mesh
            geometry={busPcb.geometry}
            position={busPcb.position}
            rotation={busPcb.rotation}
            scale={busPcb.scale}
            receiveShadow
          >
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#157239',
                metalness: 0.14,
                roughness: 0.4,
              })}
            />
          </mesh>
        )}
        {busHeaders && (
          <mesh geometry={busHeaders.geometry} castShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#121418',
                metalness: 0.08,
                roughness: 0.65,
              })}
            />
          </mesh>
        )}
        {linkAlum && (
          <mesh geometry={linkAlum.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#cfd5de',
                metalness: 0.84,
                roughness: 0.28,
              })}
            />
          </mesh>
        )}
        {linkRubber && (
          <mesh geometry={linkRubber.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#14161a',
                metalness: 0.02,
                roughness: 0.9,
              })}
            />
          </mesh>
        )}
        {linkAmber && (
          <mesh geometry={linkAmber.geometry} castShadow>
            {mode === 'realistic' ? (
              <meshPhysicalMaterial
                color="#eb3f12"
                emissive="#6a1504"
                emissiveIntensity={0.25}
                roughness={0.08}
                metalness={0.02}
                clearcoat={1.0}
                clearcoatRoughness={0.06}
                ior={1.49}
                reflectivity={0.95}
                transparent
                opacity={0.56}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                {...resolveMaterialProps(mode, { color: '#eb3f12', roughness: 0.22 })}
              />
            )}
          </mesh>
        )}
      </group>

      {!xrayMode && (
        <mesh position={[0, -5, -78.22]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[INNER_WIDTH_MM + 3.2, 224]} />
          {mode === 'realistic' ? (
            <meshStandardMaterial map={backTex} metalness={0.32} roughness={0.48} />
          ) : (
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#435567', roughness: 0.5 })}
            />
          )}
        </mesh>
      )}
    </group>
  );
}

/**
 * Architectural in-rail open HP space ruler overlay showing exact free space
 * between modules or at the open end of a row.
 */
function GapOverlay({ gap }: { gap: RackGap }) {
  const cx = hpSlotToCenterX(gap.startHp, gap.widthHp);
  const cy = rowToCenterY(gap.row);
  const w = Math.max(2, gap.widthHp * HP_MM - 1.2);
  const h = EURORACK_STANDARDS.HEIGHT_3U_MM - 5.0;
  const hw = w / 2;
  const hh = h / 2;
  const z = -0.9;
  const isNarrow = gap.widthHp <= 4;

  return (
    <group position={[cx, cy, 0]}>
      <mesh position={[0, 0, z]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#00ff66" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <Line
        points={[
          [-hw, -hh, z + 0.3],
          [hw, -hh, z + 0.3],
          [hw, hh, z + 0.3],
          [-hw, hh, z + 0.3],
          [-hw, -hh, z + 0.3],
        ]}
        color="#00ff66"
        lineWidth={1.1}
        transparent
        opacity={0.55}
      />
      {gap.widthHp >= 3 && (
        <Line
          points={[
            [-hw + 1.5, 0, z + 0.45],
            [hw - 1.5, 0, z + 0.45],
          ]}
          color="#00ff66"
          lineWidth={1.1}
          transparent
          opacity={0.75}
        />
      )}
      <Html position={[0, 0, z + 1.0]} center style={{ pointerEvents: 'none' }}>
        <div className={`gap-badge ${isNarrow ? 'gap-badge--narrow' : ''}`}>
          <span className="gap-badge-hp">{gap.widthHp} HP</span>
          {!isNarrow && <span className="gap-badge-mm">{gap.widthMm.toFixed(0)}mm</span>}
        </div>
      </Html>
    </group>
  );
}

/**
 * Sleek dark anti-static synth workbench mat sitting on the studio desk in front of the RackBrute,
 * where unscrewed modules lay flat like physical hardware while rearranging the rack.
 */
function DeskStagingMat({
  deskFloorY,
  hasDeskModules,
  isHoveringDeskDrop,
}: {
  deskFloorY: number;
  hasDeskModules: boolean;
  isHoveringDeskDrop: boolean;
}) {
  const matW = 510;
  const matD = 158;
  const matZ = 152;
  const borderCol = isHoveringDeskDrop ? '#00ff66' : '#38bdf8';

  return (
    <group position={[0, deskFloorY + 0.2, matZ]}>
      {/* Matte dark anti-static rubber staging pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[matW, matD]} />
        <meshStandardMaterial
          color={isHoveringDeskDrop ? '#0d1c19' : '#0f131a'}
          roughness={0.86}
          metalness={0.08}
          transparent
          opacity={0.82}
        />
      </mesh>
      {/* Crisp architectural perimeter frame */}
      <Line
        points={[
          [-matW / 2, 0.25, -matD / 2],
          [matW / 2, 0.25, -matD / 2],
          [matW / 2, 0.25, matD / 2],
          [-matW / 2, 0.25, matD / 2],
          [-matW / 2, 0.25, -matD / 2],
        ]}
        color={borderCol}
        lineWidth={isHoveringDeskDrop ? 2.2 : 1.2}
        transparent
        opacity={isHoveringDeskDrop ? 0.92 : 0.45}
      />
      {!hasDeskModules && (
        <Html position={[0, 1.5, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="desk-mat-label">
            STUDIO DESK · DRAG ANY MODULE HERE TO STAGE OUTSIDE RACK
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Smoothly animated world-space 3D module slot that transitions seamlessly between:
 * - Mounted upright on the tilted RackBrute rails (with screws)
 * - Lifted forward off the rails while dragging
 * - Laying physically flat on the studio workbench table (-90°, unscrewed, knobs pointing up!)
 */
function WorldAnimatedModuleSlot({
  mod,
  targetPos,
  targetRotX,
  xrayMode,
  showScrews,
  useReferenceTexture,
  arrangeMode,
  patchMode: _patchMode,
  isLocked,
  highlightColor,
  onArrangePointerDown,
  onArrangeHover,
}: {
  mod: ModuleSpec;
  targetPos: [number, number, number];
  targetRotX: number;
  xrayMode: boolean;
  showScrews: boolean;
  useReferenceTexture: boolean;
  arrangeMode: boolean;
  patchMode: boolean;
  isLocked: boolean;
  highlightColor: string | null;
  onArrangePointerDown: (e: ThreeEvent<PointerEvent>, mod: ModuleSpec) => void;
  onArrangeHover: (modId: string | null) => void;
}) {
  const slotGroupRef = useRef<THREE.Group | null>(null);
  const initializedRef = useRef(false);

  useFrame((_, delta) => {
    const g = slotGroupRef.current;
    if (!g) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      g.position.set(targetPos[0], targetPos[1], targetPos[2]);
      g.rotation.set(targetRotX, 0, 0);
      return;
    }
    const dt = Math.min(delta, 0.05);
    g.position.x = THREE.MathUtils.damp(g.position.x, targetPos[0], 20, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, targetPos[1], 20, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, targetPos[2], 20, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetRotX, 16, dt);
  });

  return (
    <group
      ref={slotGroupRef}
      position={targetPos}
      rotation={[targetRotX, 0, 0]}
      onPointerDown={(e) => {
        if (!arrangeMode) return;
        onArrangePointerDown(e, mod);
      }}
      onPointerOver={(e) => {
        if (!arrangeMode) return;
        e.stopPropagation();
        onArrangeHover(mod.id);
        document.body.style.cursor = isLocked ? 'not-allowed' : 'grab';
      }}
      onPointerOut={(e) => {
        if (!arrangeMode) return;
        e.stopPropagation();
        onArrangeHover(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <ModuleAssembly
        module={mod}
        position={[0, 0, 0]}
        xrayMode={xrayMode}
        showScrews={showScrews}
        useReferenceTexture={useReferenceTexture}
        bricksInteractive={!arrangeMode}
        highlightColor={highlightColor}
      />
    </group>
  );
}

type ActiveDragState =
  | {
      target: 'rack';
      moduleId: string;
      mod: ModuleSpec;
      liveLocalX: number;
      liveLocalY: number;
      rackResult: ForgivingInsertResult;
    }
  | {
      target: 'desk';
      moduleId: string;
      mod: ModuleSpec;
      deskX: number;
      deskZ: number;
      nextPlacements: RackPlacement[];
    };

/** Clamps a world desk drop coordinate neatly onto the reachable workbench outside the RackBrute footprint */
function clampToWorkbench(rawX: number, rawZ: number, modWidthMm: number): { deskX: number; deskZ: number } {
  const halfW = modWidthMm / 2;
  let deskX = Math.max(-390 + halfW, Math.min(390 - halfW, rawX));
  let deskZ = Math.max(-40, Math.min(235, rawZ));

  // Keep out of the RackBrute's own wooden chassis footprint (|x| < 252 and z < 92)
  const inCaseX = Math.abs(deskX) < 252 + halfW;
  if (inCaseX && deskZ < 96) {
    // Push cleanly onto the front workbench mat OR out past the nearest wooden cheek
    const distToFront = 96 - deskZ;
    const distToSide = 262 + halfW - Math.abs(deskX);
    if (distToSide < distToFront && Math.abs(deskX) > 150) {
      deskX = (deskX >= 0 ? 1 : -1) * (262 + halfW);
    } else {
      deskZ = Math.max(108, Math.min(220, deskZ < 108 ? 148 : deskZ));
    }
  }
  return { deskX, deskZ };
}

/**
 * Full 1:1 mm 3D Arturia RackBrute 6U (Classic Fake Woodgrain + Near-Black Charcoal Aluminum) Case
 * with forgiving snap-to-insert neighbor sliding, physical desk staging outside the rack,
 * and live open-gap HP space rulers.
 */
export function ArturiaRackBrute6U({
  modules,
  placements,
  deskFloorY,
  tilted = true,
  xrayMode = false,
  showScrews = true,
  useReferenceTexture = true,
  showDepthLimits = false,
  arrangeMode = false,
  patchMode = false,
  patchCables = [],
  activeCableKind = 'standard',
  activeCableColor = '#d93829',
  cableOpacity = 1,
  showGaps = false,
  selectedModuleId,
  onSelectModule,
  onCommitPlacements,
  onAddPatchCable,
  onRemovePatchCable,
  onPatchWarning,
}: ArturiaRackBrute6UProps) {
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const caseGroupRef = useRef<THREE.Group | null>(null);
  const { camera, gl } = useThree();
  const { setCameraLocked, setActiveControl } = useHardwareInteraction();

  const [hoveredModId, setHoveredModId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);

  // Patch mode interactive state (supports BOTH click-to-click AND drag-and-drop!)
  const [pendingSource, setPendingSource] = useState<JackRef | null>(null);
  const [pendingCableOverride, setPendingCableOverride] = useState<{
    kind: CableKind;
    color: string;
  } | null>(null);
  const [hoveredJack, setHoveredJack] = useState<JackRef | null>(null);
  const [cursorWorldPos, setCursorWorldPos] = useState<THREE.Vector3>(
    () => new THREE.Vector3(0, 0, 32),
  );
  const pendingSourceRef = useRef<JackRef | null>(null);
  pendingSourceRef.current = pendingSource;
  const pendingOverrideRef = useRef<{ kind: CableKind; color: string } | null>(null);
  pendingOverrideRef.current = pendingCableOverride;
  const hoveredJackRef = useRef<JackRef | null>(null);
  hoveredJackRef.current = hoveredJack;
  const patchDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const patchDragActiveRef = useRef(false);

  const modulesById = useMemo(() => {
    const m = new Map<string, ModuleSpec>();
    for (const mod of modules) m.set(mod.id, mod);
    return m;
  }, [modules]);

  const placementsRef = useRef(placements);
  placementsRef.current = placements;

  // Authentic 14° studio tilt (front rubber wheels & rear foam handle both rest level at y = -203.25 mm!)
  const tiltRad = tilted ? THREE.MathUtils.degToRad(-14) : 0;
  const caseYOffset = tilted ? 24 : 0;

  // Live preview placements: while dragging over a row, neighbors smoothly slide aside in real time!
  const effectivePlacements = useMemo(() => {
    if (dragState?.target === 'rack' && dragState.rackResult.canDrop) {
      return dragState.rackResult.placements;
    }
    if (dragState?.target === 'desk') {
      return dragState.nextPlacements;
    }
    return placements;
  }, [dragState, placements]);

  const hasDeskModules = useMemo(
    () => effectivePlacements.some((p) => p.location === 'desk'),
    [effectivePlacements],
  );

  // Compute all open gaps on Row 1 & Row 2 using the live preview placements!
  const allGaps = useMemo(() => {
    if (!showGaps) return [];
    const r0 = computeRowGaps(effectivePlacements, modulesById, 0, ROW_HP);
    const r1 = computeRowGaps(effectivePlacements, modulesById, 1, ROW_HP);
    return [...r0, ...r1];
  }, [showGaps, effectivePlacements, modulesById]);

  useEffect(() => {
    if (!arrangeMode) {
      setHoveredModId(null);
      setDragState(null);
      document.body.style.cursor = 'auto';
    }
  }, [arrangeMode]);

  useEffect(() => {
    if (!patchMode) {
      setPendingSource(null);
      setPendingCableOverride(null);
      setHoveredJack(null);
      patchDragActiveRef.current = false;
      setCameraLocked(false);
      document.body.style.cursor = 'auto';
    }
  }, [patchMode, setCameraLocked]);

  const makeRaycaster = useCallback(
    (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      return raycaster;
    },
    [camera, gl],
  );

  const raycastToCaseLocal = useCallback(
    (clientX: number, clientY: number): THREE.Vector3 | null => {
      const grp = caseGroupRef.current;
      if (!grp) return null;
      grp.updateWorldMatrix(true, false);

      const raycaster = makeRaycaster(clientX, clientY);
      const worldOrigin = new THREE.Vector3(0, 0, 0).applyMatrix4(grp.matrixWorld);
      const worldNormal = new THREE.Vector3(0, 0, 1)
        .transformDirection(grp.matrixWorld)
        .normalize();
      const mountPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(worldNormal, worldOrigin);
      const hitWorld = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(mountPlane, hitWorld)) return null;

      return hitWorld.applyMatrix4(grp.matrixWorld.clone().invert());
    },
    [makeRaycaster],
  );

  const raycastToDeskWorld = useCallback(
    (clientX: number, clientY: number, surfaceY: number): THREE.Vector3 | null => {
      const root = rootGroupRef.current;
      const raycaster = makeRaycaster(clientX, clientY);
      if (root) {
        root.updateWorldMatrix(true, false);
        const worldPoint = new THREE.Vector3(0, surfaceY, 0).applyMatrix4(root.matrixWorld);
        const worldNormal = new THREE.Vector3(0, 1, 0)
          .transformDirection(root.matrixWorld)
          .normalize();
        const deskPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(worldNormal, worldPoint);
        const hit = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(deskPlane, hit)) return null;
        return root.worldToLocal(hit);
      }
      const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -surfaceY);
      const hit = new THREE.Vector3();
      return raycaster.ray.intersectPlane(deskPlane, hit) ? hit : null;
    },
    [makeRaycaster],
  );

  const handleArrangePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>, mod: ModuleSpec) => {
      if (!arrangeMode || e.button !== 0) return;
      e.stopPropagation();
      onSelectModule?.(mod.id);

      const basePlacements = placementsRef.current;
      const curPlacement = basePlacements.find((p) => p.moduleId === mod.id);
      if (!curPlacement) return;

      if (curPlacement.locked) {
        setActiveControl({
          label: `${mod.name} (LOCKED)`,
          moduleName: 'ARRANGE',
          brickType: 'screw_m3',
          category: 'hardware',
          value: 0,
          formattedValue: 'Unlock in inspector to move',
          state: 'active',
        });
        setTimeout(() => setActiveControl(null), 1600);
        return;
      }

      const modWidthMm = mod.hp * HP_MM;
      const deskSurfaceY = deskFloorY + mod.depthMm;

      // Compute grab offset in rack space if starting on rack (0 if starting from desk)
      let grabOffsetX = 0;
      if (curPlacement.location === 'rack') {
        const startLocal = raycastToCaseLocal(e.clientX, e.clientY);
        if (startLocal) {
          grabOffsetX = startLocal.x - hpSlotToCenterX(curPlacement.startHp, mod.hp);
        }
      }

      setCameraLocked(true);
      document.body.style.cursor = 'grabbing';

      let latestDrag: ActiveDragState | null = null;

      const evaluatePointer = (clientX: number, clientY: number): ActiveDragState | null => {
        const caseHit = raycastToCaseLocal(clientX, clientY);
        const insideRack =
          caseHit !== null &&
          Math.abs(caseHit.x) <= INNER_WIDTH_MM / 2 + 24 &&
          caseHit.y >= -146 &&
          caseHit.y <= 146;

        if (insideRack && caseHit) {
          const targetCenterX = caseHit.x - grabOffsetX;
          const targetRow: 0 | 1 = caseHit.y >= 0 ? 0 : 1;
          const rawStartHp = (targetCenterX + INNER_WIDTH_MM / 2) / HP_MM - mod.hp / 2;

          const rackResult = resolveForgivingInsert(
            basePlacements,
            modulesById,
            mod.id,
            targetRow,
            rawStartHp,
            ROW_HP,
            RACKBRUTE_ROW_DEPTH_LIMITS,
          );

          const clampedLocalX = Math.max(
            -INNER_WIDTH_MM / 2 + modWidthMm / 2,
            Math.min(INNER_WIDTH_MM / 2 - modWidthMm / 2, targetCenterX),
          );

          const statusText = !rackResult.canDrop
            ? rackResult.reason ?? 'ROW FULL · DRAG TO DESK OR OTHER ROW'
            : rackResult.depthExceeded
              ? `ROW ${rackResult.row + 1} · HP ${rackResult.startHp + 1}–${rackResult.endHp} · DEPTH ${mod.depthMm}mm > ${rackResult.depthLimitMm}mm!`
              : rackResult.nudgedIds.length > 0
                ? `ROW ${rackResult.row + 1} · HP ${rackResult.startHp + 1}–${rackResult.endHp} (auto-shifted ${rackResult.nudgedIds.length})`
                : `ROW ${rackResult.row + 1} · HP ${rackResult.startHp + 1}–${rackResult.endHp}`;

          setActiveControl({
            label: `${mod.name} (${mod.hp} HP)`,
            moduleName: 'ARRANGE',
            brickType: 'screw_knurlie',
            category: 'hardware',
            value: 0,
            formattedValue: statusText,
            state: 'active',
          });

          return {
            target: 'rack',
            moduleId: mod.id,
            mod,
            liveLocalX: clampedLocalX,
            liveLocalY: rowToCenterY(targetRow),
            rackResult,
          };
        }

        // Pointer is outside the RackBrute rails -> Stage flat on the Studio Desk!
        const deskHit = raycastToDeskWorld(clientX, clientY, deskSurfaceY);
        const rawDeskX = deskHit ? deskHit.x : caseHit ? caseHit.x : curPlacement.deskX ?? 0;
        const rawDeskZ = deskHit ? deskHit.z : 152;
        const { deskX, deskZ } = clampToWorkbench(rawDeskX, rawDeskZ, modWidthMm);

        const nextPlacements = basePlacements.map((p) =>
          p.moduleId === mod.id
            ? { ...p, location: 'desk' as const, deskX, deskZ }
            : p,
        );

        setActiveControl({
          label: `${mod.name} (${mod.hp} HP)`,
          moduleName: 'STUDIO DESK',
          brickType: 'screw_knurlie',
          category: 'hardware',
          value: 0,
          formattedValue: 'Release to set flat on workbench (unscrewed)',
          state: 'active',
        });

        return {
          target: 'desk',
          moduleId: mod.id,
          mod,
          deskX,
          deskZ,
          nextPlacements,
        };
      };

      // Initialize drag preview immediately on grab
      latestDrag = evaluatePointer(e.clientX, e.clientY);
      if (latestDrag) setDragState(latestDrag);

      const onMove = (ev: PointerEvent) => {
        const next = evaluatePointer(ev.clientX, ev.clientY);
        if (next) {
          latestDrag = next;
          setDragState(next);
        }
      };

      const onUp = () => {
        if (latestDrag) {
          if (latestDrag.target === 'rack' && latestDrag.rackResult.canDrop) {
            onCommitPlacements?.(latestDrag.rackResult.placements);
          } else if (latestDrag.target === 'desk') {
            onCommitPlacements?.(latestDrag.nextPlacements);
          }
        }
        setDragState(null);
        setCameraLocked(false);
        setActiveControl(null);
        document.body.style.cursor = 'auto';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [
      arrangeMode,
      deskFloorY,
      modulesById,
      onSelectModule,
      onCommitPlacements,
      raycastToCaseLocal,
      raycastToDeskWorld,
      setCameraLocked,
      setActiveControl,
    ],
  );

  const raycastToPatchPlaneWorld = useCallback(
    (clientX: number, clientY: number): THREE.Vector3 | null => {
      const grp = caseGroupRef.current;
      if (!grp) return null;
      grp.updateWorldMatrix(true, false);
      const raycaster = makeRaycaster(clientX, clientY);
      const worldOrigin = new THREE.Vector3(0, 0, 26).applyMatrix4(grp.matrixWorld);
      const worldNormal = new THREE.Vector3(0, 0, 1)
        .transformDirection(grp.matrixWorld)
        .normalize();
      const patchPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(worldNormal, worldOrigin);
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(patchPlane, hit)) return null;
      const root = rootGroupRef.current;
      return root ? root.worldToLocal(hit) : hit;
    },
    [makeRaycaster],
  );

  const attemptCompletePatch = useCallback(
    (from: JackRef, to: JackRef) => {
      const override = pendingOverrideRef.current;
      const effectiveKind = override?.kind ?? activeCableKind;

      if (isSameJack(from, to)) {
        setPendingSource(null);
        setPendingCableOverride(null);
        setActiveControl(null);
        return;
      }
      const res = validatePatchConnection(
        patchCables,
        modulesById,
        from,
        to,
        effectiveKind,
      );
      const metaA = getJackMeta(modulesById, from);
      const metaB = getJackMeta(modulesById, to);

      if (!res.canPhysicallyPlug) {
        // Physically incompatible connector (1/4", 15V DC, occupied closed jack):
        // Warn clearly, and keep holding the cable end in hand instead of deleting it!
        onPatchWarning?.({
          id: `warn-${Date.now()}`,
          severity: res.severity === 'error' ? 'error' : 'warning',
          headline: res.headline,
          detail: res.detail,
          fromLabel: metaA ? `${metaA.fullName} (${metaA.roleTag})` : from.controlId,
          toLabel: metaB ? `${metaB.fullName} (${metaB.roleTag})` : to.controlId,
        });
        patchDragActiveRef.current = false;
        setCameraLocked(false);
        return;
      }

      // Real-life behavior: if the 3.5 mm plug physically fits, plug it in!
      // Electrically invalid patches (Out<->Out, In<->In) still stay plugged in and surface a clear warning.
      onAddPatchCable?.(from, to, res, override ?? undefined);

      if (!res.valid) {
        onPatchWarning?.({
          id: `warn-${Date.now()}`,
          severity: res.severity === 'error' ? 'error' : 'warning',
          headline: res.headline,
          detail: res.detail,
          fromLabel: metaA ? `${metaA.fullName} (${metaA.roleTag})` : from.controlId,
          toLabel: metaB ? `${metaB.fullName} (${metaB.roleTag})` : to.controlId,
        });
      } else if (res.severity === 'info' || res.isPassiveMult) {
        onPatchWarning?.({
          id: `info-${Date.now()}`,
          severity: 'info',
          headline: res.headline,
          detail: res.detail,
          fromLabel: metaA ? `${metaA.fullName} (${metaA.roleTag})` : from.controlId,
          toLabel: metaB ? `${metaB.fullName} (${metaB.roleTag})` : to.controlId,
        });
      }
      setPendingSource(null);
      setPendingCableOverride(null);
      setActiveControl(null);
    },
    [
      patchCables,
      modulesById,
      activeCableKind,
      onAddPatchCable,
      onPatchWarning,
      setActiveControl,
      setCameraLocked,
    ],
  );

  const handleJackPointerDown = useCallback(
    (ref: JackRef, e: ThreeEvent<PointerEvent>) => {
      if (!patchMode) return;
      const meta = getJackMeta(modulesById, ref);
      if (!meta) return;

      onSelectModule?.(ref.moduleId);

      // If already holding a cable (Click-to-Click mode), complete or cancel now!
      if (pendingSourceRef.current) {
        attemptCompletePatch(pendingSourceRef.current, ref);
        return;
      }

      // Guard immediate physical incompatibilities on starting jack
      if (meta.connectorSize === 'dc_barrel') {
        onPatchWarning?.({
          id: `warn-${Date.now()}`,
          severity: 'error',
          headline: 'Power Inlet (15V DC)',
          detail: `${meta.fullName} is the case DC power supply barrel jack — never patch a 3.5 mm signal cable into power.`,
          fromLabel: `${meta.fullName} (${meta.roleTag})`,
          toLabel: '3.5 mm Patch Cable',
        });
        return;
      }
      if (meta.connectorSize === 'quarter_inch' || meta.connectorSize === 'xlr_combo') {
        const isXlr = meta.connectorSize === 'xlr_combo';
        onPatchWarning?.({
          id: `warn-${Date.now()}`,
          severity: 'error',
          headline: isXlr ? 'Combo XLR / 1/4" Input' : 'Jack Size Mismatch (1/4" vs 3.5 mm)',
          detail: isXlr
            ? `${meta.fullName} is a Neutrik Combo XLR / 1/4" TRS preamp input for microphones or external instruments (not a 3.5 mm patch jack).`
            : `${meta.fullName} is a 1/4" (6.35 mm) jack. Standard 3.5 mm Eurorack patch cables won't fit without an adapter.`,
          fromLabel: `${meta.fullName} (${meta.roleTag})`,
          toLabel: '3.5 mm Patch Cable',
        });
        return;
      }

      const stacks = computeJackStacks(patchCables);
      const slots = stacks.get(meta.key) ?? [];
      const topSlot = slots.length > 0 ? slots[slots.length - 1] : null;
      const occ = checkJackOccupancy(stacks, ref, activeCableKind);

      // Clicking an occupied closed-back jack (or full stack) assumes the user is unplugging that patch point!
      // Quick click => immediately unplugs; press-and-drag => lifts the plug out to re-patch elsewhere!
      const isOccupiedClosedBack = Boolean(topSlot && topSlot.kind !== 'stackcable');
      if (topSlot && (isOccupiedClosedBack || !occ.canPlug)) {
        const topCable = patchCables.find((c) => c.id === topSlot.cableId);
        if (!topCable) return;

        const otherEnd = topSlot.end === 'from' ? topCable.to : topCable.from;
        const startX = e.clientX;
        const startY = e.clientY;
        let lifted = false;

        setCameraLocked(true);

        const onMove = (ev: PointerEvent) => {
          if (lifted) return;
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 8) {
            lifted = true;
            // Pull this plug out of the jack so the user can move it to another jack (or drop in air to unplug)
            onRemovePatchCable?.(topCable.id);
            const override = { kind: topCable.kind, color: topCable.color };
            setPendingCableOverride(override);
            setPendingSource(otherEnd);
            patchDragActiveRef.current = true;
            patchDownPosRef.current = { x: startX, y: startY };
            const hit = raycastToPatchPlaneWorld(ev.clientX, ev.clientY);
            if (hit) setCursorWorldPos(hit);

            const otherMeta = getJackMeta(modulesById, otherEnd);
            setActiveControl({
              label: `${otherMeta?.fullName ?? otherEnd.controlId} (${otherMeta?.roleTag ?? 'JACK'})`,
              moduleName: 'MOVE PLUG',
              brickType: 'jack_thonkiconn_slotted',
              category: 'jack',
              value: 0,
              formattedValue: 'Release on jack to re-patch · Release in air to unplug',
              state: 'active',
            });
          }
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          if (!lifted) {
            // Simple click on an occupied jack -> cleanly unplug that patch point!
            setCameraLocked(false);
            onRemovePatchCable?.(topCable.id);
            setActiveControl(null);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return;
      }

      // Start new cable (works seamlessly for BOTH press-drag-release AND click-then-click!)
      setCameraLocked(true);
      patchDragActiveRef.current = true;
      patchDownPosRef.current = { x: e.clientX, y: e.clientY };
      setPendingCableOverride(null);
      setPendingSource(ref);

      const hit = raycastToPatchPlaneWorld(e.clientX, e.clientY);
      if (hit) setCursorWorldPos(hit);

      setActiveControl({
        label: `${meta.fullName} (${meta.roleTag})`,
        moduleName: activeCableKind === 'stackcable' ? 'STACKCABLE' : 'PATCH',
        brickType: 'jack_thonkiconn_slotted',
        category: 'jack',
        value: 0,
        formattedValue: 'Click or release on target jack · Esc to cancel',
        state: 'active',
      });
    },
    [
      patchMode,
      modulesById,
      patchCables,
      activeCableKind,
      onSelectModule,
      onPatchWarning,
      onRemovePatchCable,
      attemptCompletePatch,
      setCameraLocked,
      raycastToPatchPlaneWorld,
      setActiveControl,
    ],
  );

  const handleJackPointerUp = useCallback(
    (ref: JackRef, e: ThreeEvent<PointerEvent>) => {
      if (!patchMode || !patchDragActiveRef.current || !pendingSourceRef.current) return;
      patchDragActiveRef.current = false;
      setCameraLocked(false);

      const down = patchDownPosRef.current;
      const movedPx = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 0;
      if (movedPx >= 8 && !isSameJack(pendingSourceRef.current, ref)) {
        attemptCompletePatch(pendingSourceRef.current, ref);
      }
    },
    [patchMode, setCameraLocked, attemptCompletePatch],
  );

  const handleJackHover = useCallback(
    (ref: JackRef | null) => {
      setHoveredJack(ref);
      if (!patchMode) return;

      if (!ref) {
        if (!pendingSourceRef.current) {
          setActiveControl(null);
        } else {
          const srcMeta = getJackMeta(modulesById, pendingSourceRef.current);
          if (srcMeta) {
            setActiveControl({
              label: `${srcMeta.fullName} (${srcMeta.roleTag})`,
              moduleName: activeCableKind === 'stackcable' ? 'STACKCABLE' : 'PATCH',
              brickType: 'jack_thonkiconn_slotted',
              category: 'jack',
              value: 0,
              formattedValue: 'Click or release on target jack · Esc to cancel',
              state: 'active',
            });
          }
        }
        return;
      }

      const meta = getJackMeta(modulesById, ref);
      if (!meta) return;

      if (pendingSourceRef.current && !isSameJack(pendingSourceRef.current, ref)) {
        const res = validatePatchConnection(
          patchCables,
          modulesById,
          pendingSourceRef.current,
          ref,
          activeCableKind,
        );
        const prefix = res.valid ? '✓ ' : '⚠ ';
        setActiveControl({
          label: `${meta.fullName} (${meta.roleTag})`,
          moduleName: res.valid ? 'CONNECT' : res.severity === 'error' ? 'CONFLICT' : 'WARNING',
          brickType: 'jack_thonkiconn_slotted',
          category: 'jack',
          value: 0,
          formattedValue: `${prefix}${res.headline}`,
          state: 'active',
        });
      } else {
        const stacks = computeJackStacks(patchCables);
        const slots = stacks.get(meta.key) ?? [];
        const hasOpenStack = slots.length > 0 && slots[slots.length - 1].kind === 'stackcable';
        const suffix =
          meta.connectorSize === 'quarter_inch'
            ? ' · 1/4" TRS'
            : meta.connectorSize === 'xlr_combo'
              ? ' · XLR / 1/4" COMBO'
              : meta.connectorSize === 'dc_barrel'
                ? ' · 15V DC'
                : hasOpenStack
                  ? ' · STACK SOCKET OPEN · Click to stack'
                  : slots.length > 0
                    ? ' · Click to unplug · Drag to move'
                    : ' · 3.5 mm';

        setActiveControl({
          label: meta.label,
          moduleName: meta.module.name,
          brickType: 'jack_thonkiconn_slotted',
          category: 'jack',
          value: 0,
          formattedValue: `${meta.roleTag}${suffix}`,
          state: 'hover',
        });
      }
    },
    [patchMode, modulesById, patchCables, activeCableKind, setActiveControl],
  );

  const handleHoverCableChange = useCallback(
    (cable: PatchCable | null) => {
      if (!patchMode || pendingSourceRef.current) return;
      if (!cable) {
        setActiveControl(null);
        return;
      }
      const metaA = getJackMeta(modulesById, cable.from);
      const metaB = getJackMeta(modulesById, cable.to);
      const issues = evaluateMountedCables(patchCables, modulesById);
      const issue = issues.get(cable.id);
      setActiveControl({
        label: `${metaA?.fullName ?? cable.from.controlId} ──▶ ${metaB?.fullName ?? cable.to.controlId}`,
        moduleName: issue
          ? `⚠ ${issue.shortTag}`
          : cable.kind === 'stackcable'
            ? 'STACKCABLE'
            : 'PATCH CABLE',
        brickType: 'jack_thonkiconn_slotted',
        category: 'jack',
        value: 0,
        formattedValue: issue ? `${issue.shortTag} · Click cable to unplug` : 'Click cable to unplug',
        state: 'hover',
      });
    },
    [patchMode, modulesById, patchCables, setActiveControl],
  );

  // Track live 3D cursor position + handle Escape / drag release while holding a pending patch cable
  useEffect(() => {
    if (!patchMode || !pendingSource) return;

    const onMove = (ev: PointerEvent) => {
      const hit = raycastToPatchPlaneWorld(ev.clientX, ev.clientY);
      if (hit) setCursorWorldPos(hit);
    };

    const onUp = (ev: PointerEvent) => {
      if (!patchDragActiveRef.current) return;
      patchDragActiveRef.current = false;
      setCameraLocked(false);

      const down = patchDownPosRef.current;
      const movedPx = down ? Math.hypot(ev.clientX - down.x, ev.clientY - down.y) : 0;
      // If user dragged and released in open air (not on a jack), cancel cleanly
      if (movedPx >= 8 && !hoveredJackRef.current) {
        setPendingSource(null);
        setPendingCableOverride(null);
        setActiveControl(null);
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        patchDragActiveRef.current = false;
        setCameraLocked(false);
        setPendingSource(null);
        setPendingCableOverride(null);
        setActiveControl(null);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [patchMode, pendingSource, raycastToPatchPlaneWorld, setCameraLocked, setActiveControl]);

  // Live world transform override while dragging a module in Arrange mode so attached cables flex in real time!
  const draggingCableOverride = useMemo(() => {
    if (!dragState) return null;
    if (dragState.target === 'rack') {
      return {
        moduleId: dragState.moduleId,
        worldPos: caseLocalToWorld(
          dragState.liveLocalX,
          dragState.liveLocalY,
          18.0,
          caseYOffset,
          tiltRad,
        ),
        rotX: tiltRad,
        onDesk: false,
      };
    }
    return {
      moduleId: dragState.moduleId,
      worldPos: [
        dragState.deskX,
        deskFloorY + dragState.mod.depthMm + 14.0,
        dragState.deskZ,
      ] as [number, number, number],
      rotX: -Math.PI / 2,
      onDesk: true,
    };
  }, [dragState, caseYOffset, tiltRad, deskFloorY]);

  // Drop-zone ghost color when hovering over rack rails
  const rackDropColor =
    dragState?.target === 'rack'
      ? !dragState.rackResult.canDrop
        ? '#ef4444'
        : dragState.rackResult.depthExceeded
          ? '#f59e0b'
          : '#00ff66'
      : '#00ff66';

  return (
    <group ref={rootGroupRef}>
      {/* Tilted Arturia RackBrute 6U Hardware Shell, Rails & In-Rail Overlays */}
      <group ref={caseGroupRef} rotation={[tiltRad, 0, 0]} position={[0, caseYOffset, 0]}>
        <Suspense fallback={null}>
          <RackBruteShell xrayMode={xrayMode} />
        </Suspense>

        {/* 4 Reusable Instanced 88 HP Eurorack Rails with real 3D drilled M3 holes (352 total holes!) */}
        <EurorackRail hp={ROW_HP} position={[0, ROW1_CENTER_Y + RAIL_Y_OFFSET, 0]} finish="slate" />
        <EurorackRail hp={ROW_HP} position={[0, ROW1_CENTER_Y - RAIL_Y_OFFSET, 0]} finish="slate" />
        <EurorackRail hp={ROW_HP} position={[0, ROW2_CENTER_Y + RAIL_Y_OFFSET, 0]} finish="slate" />
        <EurorackRail hp={ROW_HP} position={[0, ROW2_CENTER_Y - RAIL_Y_OFFSET, 0]} finish="slate" />

        {/* Live Open HP Space / Blank Gap Overlays inside the rails */}
        {allGaps.map((gap) => (
          <GapOverlay key={`gap-r${gap.row}-${gap.startHp}-${gap.widthHp}`} gap={gap} />
        ))}

        {/* Live 3D Snapped Drop-Zone Ghost Highlight while dragging over the rails */}
        {dragState?.target === 'rack' && (
          <group
            position={[
              hpSlotToCenterX(dragState.rackResult.startHp, dragState.mod.hp),
              rowToCenterY(dragState.rackResult.row),
              1.2,
            ]}
          >
            <mesh>
              <planeGeometry
                args={[
                  dragState.mod.hp * HP_MM - 0.8,
                  EURORACK_STANDARDS.HEIGHT_3U_MM - 2,
                ]}
              />
              <meshBasicMaterial color={rackDropColor} transparent opacity={0.22} depthWrite={false} />
            </mesh>
            <Line
              points={[
                [-(dragState.mod.hp * HP_MM - 0.8) / 2, -(EURORACK_STANDARDS.HEIGHT_3U_MM - 2) / 2, 0.3],
                [(dragState.mod.hp * HP_MM - 0.8) / 2, -(EURORACK_STANDARDS.HEIGHT_3U_MM - 2) / 2, 0.3],
                [(dragState.mod.hp * HP_MM - 0.8) / 2, (EURORACK_STANDARDS.HEIGHT_3U_MM - 2) / 2, 0.3],
                [-(dragState.mod.hp * HP_MM - 0.8) / 2, (EURORACK_STANDARDS.HEIGHT_3U_MM - 2) / 2, 0.3],
                [-(dragState.mod.hp * HP_MM - 0.8) / 2, -(EURORACK_STANDARDS.HEIGHT_3U_MM - 2) / 2, 0.3],
              ]}
              color={rackDropColor}
              lineWidth={2.5}
            />
          </group>
        )}

        {/* Optional RackBrute Dual-Depth Clearance Planes (56mm Upper Bus / 75mm Lower Floor) */}
        {showDepthLimits && (
          <group>
            <mesh position={[0, ROW1_CENTER_Y, -56]}>
              <planeGeometry args={[INNER_WIDTH_MM, EURORACK_STANDARDS.HEIGHT_3U_MM]} />
              <meshStandardMaterial
                color="#f59e0b"
                transparent
                opacity={0.18}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <Html
              position={[INNER_WIDTH_MM / 2 + 12, ROW1_CENTER_Y + 36, -56]}
              center
              distanceFactor={280}
            >
              <div className="caliper-tag caliper-tag--danger">Row 1 Bus Limit: 56 mm</div>
            </Html>
            <mesh position={[0, ROW2_CENTER_Y, -75]}>
              <planeGeometry args={[INNER_WIDTH_MM, EURORACK_STANDARDS.HEIGHT_3U_MM]} />
              <meshStandardMaterial
                color="#ef4444"
                transparent
                opacity={0.18}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <Html
              position={[INNER_WIDTH_MM / 2 + 12, ROW2_CENTER_Y - 36, -75]}
              center
              distanceFactor={280}
            >
              <div className="caliper-tag caliper-tag--danger">Row 2 Floor: 75 mm</div>
            </Html>
          </group>
        )}
      </group>

      {/* Studio Workbench Staging Mat (only shown while Arrange mode is enabled so walnut desk stays clean!) */}
      {arrangeMode && (
        <DeskStagingMat
          deskFloorY={deskFloorY}
          hasDeskModules={hasDeskModules}
          isHoveringDeskDrop={dragState?.target === 'desk'}
        />
      )}

      {/* Live Desk Drop Footprint Outline when hovering a module over the workbench */}
      {dragState?.target === 'desk' && (
        <group position={[dragState.deskX, deskFloorY + 0.6, dragState.deskZ]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry
              args={[dragState.mod.hp * HP_MM, EURORACK_STANDARDS.HEIGHT_3U_MM]}
            />
            <meshBasicMaterial color="#00ff66" transparent opacity={0.18} depthWrite={false} />
          </mesh>
          <Line
            points={[
              [-(dragState.mod.hp * HP_MM) / 2, 0.3, -EURORACK_STANDARDS.HEIGHT_3U_MM / 2],
              [(dragState.mod.hp * HP_MM) / 2, 0.3, -EURORACK_STANDARDS.HEIGHT_3U_MM / 2],
              [(dragState.mod.hp * HP_MM) / 2, 0.3, EURORACK_STANDARDS.HEIGHT_3U_MM / 2],
              [-(dragState.mod.hp * HP_MM) / 2, 0.3, EURORACK_STANDARDS.HEIGHT_3U_MM / 2],
              [-(dragState.mod.hp * HP_MM) / 2, 0.3, -EURORACK_STANDARDS.HEIGHT_3U_MM / 2],
            ]}
            color="#00ff66"
            lineWidth={2.2}
          />
        </group>
      )}

      {/* Unified World-Space Animated Modules (gliding smoothly between tilted rails AND laying flat on the desk!) */}
      {effectivePlacements.map((p) => {
        const mod = modulesById.get(p.moduleId);
        if (!mod) return null;

        const isBeingDragged = dragState?.moduleId === mod.id;
        let targetPos: [number, number, number];
        let targetRotX: number;
        let showModuleScrews = showScrews;

        if (isBeingDragged && dragState.target === 'rack') {
          targetPos = caseLocalToWorld(
            dragState.liveLocalX,
            dragState.liveLocalY,
            18.0,
            caseYOffset,
            tiltRad,
          );
          targetRotX = tiltRad;
          showModuleScrews = false; // Unscrewed while lifted in hand!
        } else if (isBeingDragged && dragState.target === 'desk') {
          targetPos = [dragState.deskX, deskFloorY + mod.depthMm + 14.0, dragState.deskZ];
          targetRotX = -Math.PI / 2;
          showModuleScrews = false;
        } else if (p.location === 'desk') {
          targetPos = [p.deskX ?? 0, deskFloorY + mod.depthMm, p.deskZ ?? 152];
          targetRotX = -Math.PI / 2;
          showModuleScrews = false; // Unscrewed while resting flat on desk!
        } else {
          targetPos = caseLocalToWorld(
            hpSlotToCenterX(p.startHp, mod.hp),
            rowToCenterY(p.row),
            0.0,
            caseYOffset,
            tiltRad,
          );
          targetRotX = tiltRad;
        }

        const isNudgedNeighbor =
          dragState?.target === 'rack' && dragState.rackResult.nudgedIds.includes(mod.id);
        const rowDepthExceeded =
          p.location === 'rack' && mod.depthMm > RACKBRUTE_ROW_DEPTH_LIMITS[p.row];

        let highlightColor: string | null = null;
        if (isBeingDragged) {
          highlightColor = dragState.target === 'desk' ? '#00ff66' : rackDropColor;
        } else if (isNudgedNeighbor) {
          highlightColor = '#38bdf8';
        } else if (arrangeMode && hoveredModId === mod.id) {
          highlightColor = p.locked ? '#94a3b8' : '#00ff66';
        } else if (arrangeMode && selectedModuleId === mod.id) {
          highlightColor = '#38bdf8';
        } else if (rowDepthExceeded) {
          highlightColor = '#f59e0b';
        }

        return (
          <WorldAnimatedModuleSlot
            key={mod.id}
            mod={mod}
            targetPos={targetPos}
            targetRotX={targetRotX}
            xrayMode={xrayMode}
            showScrews={showModuleScrews}
            useReferenceTexture={useReferenceTexture}
            arrangeMode={arrangeMode}
            patchMode={patchMode}
            isLocked={Boolean(p.locked)}
            highlightColor={highlightColor}
            onArrangePointerDown={handleArrangePointerDown}
            onArrangeHover={setHoveredModId}
          />
        );
      })}

      {/* 3D Weighted Patch Cables, Tiptop Stackcables & Interactive Jack Signal-Flow Overlays */}
      <PatchCableSystem
        modulesById={modulesById}
        placements={effectivePlacements}
        cables={patchCables}
        caseYOffset={caseYOffset}
        tiltRad={tiltRad}
        deskFloorY={deskFloorY}
        patchMode={patchMode}
        activeCableKind={pendingCableOverride?.kind ?? activeCableKind}
        activeCableColor={pendingCableOverride?.color ?? activeCableColor}
        cableOpacity={cableOpacity}
        draggingOverride={draggingCableOverride}
        pendingSource={pendingSource}
        hoveredJack={hoveredJack}
        cursorWorldPos={cursorWorldPos}
        onJackPointerDown={handleJackPointerDown}
        onJackPointerUp={handleJackPointerUp}
        onJackHover={handleJackHover}
        onHoverCableChange={handleHoverCableChange}
        onUnplugCable={(cableId) => onRemovePatchCable?.(cableId)}
      />
    </group>
  );
}
