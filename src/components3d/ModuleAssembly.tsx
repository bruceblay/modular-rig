import { Suspense, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Line, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { EURORACK_STANDARDS } from '../schema/components.ts';
import type { ModuleSpec, PanelFinish } from '../schema/module.ts';
import { BrickMesh } from './BrickMesh.tsx';
import { resolveMaterialProps, useRenderMode } from './materials.ts';

export interface ModuleAssemblyProps {
  module: ModuleSpec;
  position?: [number, number, number];
  xrayMode?: boolean;
  showScrews?: boolean;
  screwType?: 'screw_knurlie' | 'screw_m3';
  useReferenceTexture?: boolean;
  /** Whether knobs/faders/buttons on this module accept direct pointer interaction (disabled during Arrange drag mode) */
  bricksInteractive?: boolean;
  /** Optional perimeter selection/drag outline color hex */
  highlightColor?: string | null;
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

function getPanelPalette(finish: PanelFinish) {
  switch (finish) {
    case 'black_anodized':
      return {
        bg: '#16181e',
        ink: '#e5e9f0',
        subInk: '#8b95a5',
        accent: '#38bdf8',
        metalness: 0.62,
        roughness: 0.36,
      };
    case 'white_powder':
      return {
        bg: '#eef1f5',
        ink: '#151820',
        subInk: '#4b5563',
        accent: '#ea580c',
        metalness: 0.08,
        roughness: 0.45,
      };
    case 'pcb_black_gold':
      return {
        bg: '#121316',
        ink: '#e5c068',
        subInk: '#b09148',
        accent: '#e5c068',
        metalness: 0.35,
        roughness: 0.28,
      };
    case 'aluminum':
    default:
      return {
        bg: '#cfd4dc',
        ink: '#14171f',
        subInk: '#475569',
        accent: '#0284c7',
        metalness: 0.78,
        roughness: 0.3,
      };
  }
}

/**
 * Generates a crisp procedural front-panel silkscreen texture directly from a ModuleSpec.
 */
function createProceduralPanelTexture(
  mod: ModuleSpec,
  widthMm: number,
  heightMm: number,
): THREE.CanvasTexture {
  const pxPerMm = 10;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(128, Math.round(widthMm * pxPerMm));
  canvas.height = Math.round(heightMm * pxPerMm);
  const ctx = canvas.getContext('2d');
  const pal = getPanelPalette(mod.panelFinish);

  if (ctx) {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (mod.panelFinish === 'aluminum' || mod.panelFinish === 'black_anodized') {
      ctx.fillStyle =
        mod.panelFinish === 'aluminum' ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.02)';
      for (let y = 0; y < canvas.height; y += 3) {
        ctx.fillRect(0, y, canvas.width, 1);
      }
    }

    ctx.strokeStyle = pal.subInk;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 68, canvas.width - 20, canvas.height - 136);
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.font = '700 26px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.fillText(mod.name.toUpperCase(), canvas.width / 2, 108);

    ctx.fillStyle = pal.subInk;
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(mod.manufacturer.toUpperCase(), canvas.width / 2, canvas.height - 78);

    for (const ctrl of mod.controls) {
      const cx = ctrl.xMm * pxPerMm;
      const cy = ctrl.yMm * pxPerMm;
      const isJack = ctrl.part.startsWith('jack_');
      const isOutput =
        ctrl.role === 'audio_out' || ctrl.role === 'cv_out' || ctrl.role === 'gate_out';

      if (isJack && isOutput) {
        ctx.fillStyle = pal.ink;
        ctx.beginPath();
        ctx.roundRect(cx - 56, cy - 58, 112, 134, 14);
        ctx.fill();
      }

      if (ctrl.label) {
        ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = isJack && isOutput ? pal.bg : pal.ink;
        const labelOffsetY = isJack
          ? 60
          : ctrl.part === 'fader_sifam' || ctrl.part === 'fader_roland'
            ? 235
            : 96;
        ctx.fillText(ctrl.label.toUpperCase(), cx, cy + labelOffsetY);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const enhancedFaceplateCache = new Map<string, THREE.CanvasTexture>();

/**
 * Enhances a loaded orthographic faceplate texture once per (url, finish):
 *  - Restores crisp silkscreen black-point, micro-contrast, and color ink saturation
 *    (eliminating the washed-out / faded look of studio-flashed silver panel photos)
 *  - Applies a subtle 3x3 unsharp-mask pass so fine panel legends & icons read razor-sharp
 *  - Enables max GPU anisotropic filtering (16x) for crispness at steep 3/4 angles
 */
function getEnhancedFaceplateTexture(
  srcTex: THREE.Texture,
  url: string,
  panelFinish: PanelFinish,
  maxAnisotropy: number,
): THREE.Texture {
  const key = `${url}::${panelFinish}`;
  const cached = enhancedFaceplateCache.get(key);
  if (cached) return cached;

  const img = srcTex.image as HTMLImageElement | ImageBitmap | undefined;
  if (!img || !('width' in img) || !img.width || !img.height) {
    return srcTex;
  }

  const isLightPanel = panelFinish === 'aluminum' || panelFinish === 'white_powder';
  const scale = img.height < 1400 ? Math.min(2.0, 1400 / img.height) : 1.0;
  const w = Math.max(64, Math.round(img.width * scale));
  const h = Math.max(256, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return srcTex;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = isLightPanel
    ? 'contrast(1.22) saturate(1.18) brightness(0.95)'
    : 'contrast(1.10) saturate(1.08) brightness(0.99)';
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
  ctx.filter = 'none';

  // Gentle 3x3 unsharp-mask pass (clamped cleanly) for crisp silkscreen typography
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src);
    const amount = isLightPanel ? 0.30 : 0.18;
    const stride = w * 4;

    for (let y = 1; y < h - 1; y++) {
      const row = y * stride;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x * 4;
        for (let c = 0; c < 3; c++) {
          const center = src[idx + c];
          const avg =
            (src[idx - 4 + c] +
              src[idx + 4 + c] +
              src[idx - stride + c] +
              src[idx + stride + c]) *
            0.25;
          const sharp = center + (center - avg) * amount;
          out[idx + c] = sharp < 0 ? 0 : sharp > 255 ? 255 : sharp;
        }
      }
    }
    imgData.data.set(out);
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore CORS-tainted canvas edge cases (local public assets are same-origin)
  }

  const enhanced = new THREE.CanvasTexture(canvas);
  enhanced.colorSpace = THREE.SRGBColorSpace;
  enhanced.anisotropy = Math.min(16, Math.max(8, maxAnisotropy));
  enhanced.minFilter = THREE.LinearMipmapLinearFilter;
  enhanced.magFilter = THREE.LinearFilter;
  enhanced.generateMipmaps = true;
  enhanced.needsUpdate = true;

  enhancedFaceplateCache.set(key, enhanced);
  return enhanced;
}

/**
 * Renders the single faceplate BoxGeometry with the real orthographic reference photo
 * mapped DIRECTLY onto the +Z front face (material-4) — zero overlapping planes, zero Z-fighting!
 */
function TexturedFaceplateBox({
  url,
  widthMm,
  heightMm,
  panelThickness,
  panelFinish,
  pal,
  xrayMode,
}: {
  url: string;
  widthMm: number;
  heightMm: number;
  panelThickness: number;
  panelFinish: PanelFinish;
  pal: ReturnType<typeof getPanelPalette>;
  xrayMode: boolean;
}) {
  const { gl } = useThree();
  const rawTex = useTexture(url);
  const maxAniso = gl.capabilities.getMaxAnisotropy();

  const tex = useMemo(
    () => getEnhancedFaceplateTexture(rawTex, url, panelFinish, maxAniso),
    [rawTex, url, panelFinish, maxAniso],
  );

  const isLightPanel = panelFinish === 'aluminum' || panelFinish === 'white_powder';

  return (
    <mesh position={[0, 0, -panelThickness / 2]} castShadow receiveShadow>
      <boxGeometry args={[widthMm, heightMm, panelThickness]} />
      <meshStandardMaterial
        attach="material-0"
        color={pal.bg}
        metalness={pal.metalness}
        roughness={pal.roughness}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
      <meshStandardMaterial
        attach="material-1"
        color={pal.bg}
        metalness={pal.metalness}
        roughness={pal.roughness}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
      <meshStandardMaterial
        attach="material-2"
        color={pal.bg}
        metalness={pal.metalness}
        roughness={pal.roughness}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
      <meshStandardMaterial
        attach="material-3"
        color={pal.bg}
        metalness={pal.metalness}
        roughness={pal.roughness}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
      {/* Front +Z face: low envMap glare + satin roughness keeps silkscreen ink rich & razor-sharp */}
      <meshStandardMaterial
        attach="material-4"
        map={tex}
        color={isLightPanel ? '#e5e9ef' : '#f4f6f9'}
        metalness={isLightPanel ? 0.1 : 0.06}
        roughness={isLightPanel ? 0.64 : 0.56}
        envMapIntensity={0.24}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
      <meshStandardMaterial
        attach="material-5"
        color={pal.bg}
        metalness={pal.metalness}
        roughness={pal.roughness}
        transparent={xrayMode}
        opacity={xrayMode ? 0.38 : 1}
      />
    </mesh>
  );
}

/**
 * Procedurally assembles a complete 3D Eurorack module solely from a ModuleSpec JSON
 * + the shared Lego-brick hardware library.
 */
export function ModuleAssembly({
  module: mod,
  position = [0, 0, 0],
  xrayMode = false,
  showScrews = true,
  screwType = 'screw_knurlie',
  useReferenceTexture = false,
  bricksInteractive = true,
  highlightColor = null,
}: ModuleAssemblyProps) {
  const mode = useRenderMode();
  const widthMm = mod.hp * EURORACK_STANDARDS.HP_MM - EURORACK_STANDARDS.PANEL_WIDTH_TOLERANCE_MM;
  const heightMm = getPanelHeightMm(mod.unitHeight);
  const panelThickness = EURORACK_STANDARDS.DEFAULT_PANEL_THICKNESS_MM;
  const pal = getPanelPalette(mod.panelFinish);

  const panelTexture = useMemo(
    () => createProceduralPanelTexture(mod, widthMm, heightMm),
    [mod, widthMm, heightMm],
  );
  useEffect(() => () => panelTexture.dispose(), [panelTexture]);

  // Mounting screw positions (respecting 2_left e.g. ALM 8HP, 2_center e.g. Arturia 5HP PSU, or 4_corners)
  const screwCoords = useMemo(() => {
    const topY = heightMm / 2 - EURORACK_STANDARDS.MOUNTING_HOLE_Y_OFFSET_MM;
    const botY = -heightMm / 2 + EURORACK_STANDARDS.MOUNTING_HOLE_Y_OFFSET_MM;
    if (mod.mountingSlots === '2_center') {
      return [
        [0, topY],
        [0, botY],
      ] as Array<[number, number]>;
    }
    if (mod.mountingSlots === '6_buchla_52hp') {
      // Exact Buchla 296t 6-slot screw positions: far-left, filter-bank divider, far-right
      const x0 = -widthMm / 2 + 11.2;
      const x1 = -widthMm / 2 + 191.5;
      const x2 = widthMm / 2 - 11.2;
      return [
        [x0, topY],
        [x0, botY],
        [x1, topY],
        [x1, botY],
        [x2, topY],
        [x2, botY],
      ] as Array<[number, number]>;
    }
    const leftX = -widthMm / 2 + EURORACK_STANDARDS.MOUNTING_HOLE_X_OFFSET_MM;
    const pts: Array<[number, number]> = [
      [leftX, topY],
      [leftX, botY],
    ];
    const wantsRight = mod.mountingSlots ? mod.mountingSlots === '4_corners' : mod.hp >= 6;
    if (wantsRight) {
      const rightX = widthMm / 2 - EURORACK_STANDARDS.MOUNTING_HOLE_X_OFFSET_MM;
      pts.push([rightX, topY], [rightX, botY]);
    }
    return pts;
  }, [mod.hp, mod.mountingSlots, widthMm, heightMm]);

  const pcbWidth = Math.max(8, widthMm - 4);
  const pcbHeight = Math.max(20, heightMm - 22);
  const pcbDepth = Math.max(10, mod.depthMm - panelThickness);

  const useRefFace = mode === 'realistic' && useReferenceTexture && Boolean(mod.panelImageUrl);

  return (
    <group position={position}>
      {/* Single-mesh faceplate (front face sits cleanly at z = 0, zero Z-fighting!) */}
      {useRefFace && mod.panelImageUrl ? (
        <Suspense fallback={null}>
          <TexturedFaceplateBox
            url={mod.panelImageUrl}
            widthMm={widthMm}
            heightMm={heightMm}
            panelThickness={panelThickness}
            panelFinish={mod.panelFinish}
            pal={pal}
            xrayMode={xrayMode}
          />
        </Suspense>
      ) : (
        <mesh position={[0, 0, -panelThickness / 2]} castShadow receiveShadow>
          <boxGeometry args={[widthMm, heightMm, panelThickness]} />
          {mode === 'realistic' ? (
            <meshStandardMaterial
              map={panelTexture}
              metalness={pal.metalness}
              roughness={pal.roughness}
              transparent={xrayMode}
              opacity={xrayMode ? 0.38 : 1}
            />
          ) : (
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: pal.bg,
                metalness: pal.metalness,
                roughness: pal.roughness,
              })}
            />
          )}
        </mesh>
      )}

      {/* Rear PCB assembly + depth clearance volume (extends into -Z). Near-black so gaps beside modules read as the dark case interior. */}
      <mesh position={[0, 0, -panelThickness - pcbDepth / 2]} castShadow>
        <boxGeometry args={[pcbWidth, pcbHeight, pcbDepth]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, {
            color: xrayMode ? '#0ea5e9' : '#121315',
            metalness: 0.2,
            roughness: 0.6,
            transparent: xrayMode,
            opacity: xrayMode ? 0.35 : 1,
          })}
        />
      </mesh>

      {/* Rear 10/16-pin shrouded Eurorack power header */}
      <group position={[0, -pcbHeight * 0.25, -panelThickness - pcbDepth - 4]}>
        <mesh>
          <boxGeometry args={[9, mod.power.headerPins === 16 ? 24 : 16, 8]} />
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#111318', roughness: 0.7 })}
          />
        </mesh>
        <mesh position={[0, -(mod.power.headerPins === 16 ? 10 : 6), -4.1]}>
          <boxGeometry args={[9.2, 2.2, 0.5]} />
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#ef4444', roughness: 0.4 })}
          />
        </mesh>
      </group>

      {/* Mounting screws */}
      {showScrews &&
        screwCoords.map(([sx, sy], i) => (
          <BrickMesh
            key={`screw-${i}`}
            type={mod.screwTypeOverride ?? screwType}
            position={[sx, sy, 0]}
            params={{
              finish:
                mod.screwFinish ??
                (mod.panelFinish === 'black_anodized' || mod.panelFinish === 'pcb_black_gold'
                  ? 'black'
                  : 'silver'),
            }}
          />
        ))}

      {/* All placed Lego bricks converted from manifest top-left (xMm, yMm) to centered 3D space */}
      {mod.controls.map((ctrl) => {
        const localX = -widthMm / 2 + ctrl.xMm;
        const localY = heightMm / 2 - ctrl.yMm;
        return (
          <BrickMesh
            key={ctrl.id}
            type={ctrl.part}
            position={[localX, localY, 0]}
            params={ctrl.params}
            interactive={bricksInteractive}
            label={ctrl.label || ctrl.id.toUpperCase()}
            moduleName={mod.name}
          />
        );
      })}

      {/* Optional crisp perimeter frame when hovered / selected / dragged in Arrange mode */}
      {highlightColor && (
        <Line
          points={[
            [-widthMm / 2 + 0.3, -heightMm / 2 + 0.3, 0.85],
            [widthMm / 2 - 0.3, -heightMm / 2 + 0.3, 0.85],
            [widthMm / 2 - 0.3, heightMm / 2 - 0.3, 0.85],
            [-widthMm / 2 + 0.3, heightMm / 2 - 0.3, 0.85],
            [-widthMm / 2 + 0.3, -heightMm / 2 + 0.3, 0.85],
          ]}
          color={highlightColor}
          lineWidth={2.2}
        />
      )}
    </group>
  );
}
