import { createContext, useContext } from 'react';
import * as THREE from 'three';

export type ArenaRenderMode = 'realistic' | 'clay' | 'wireframe';

export const RenderModeContext = createContext<ArenaRenderMode>('realistic');

export function useRenderMode(): ArenaRenderMode {
  return useContext(RenderModeContext);
}

export function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Auto-contrast rule for painted knob indicator stripes (e.g. Davies 1900h):
 * light-colored bodies get a dark/black stripe; dark bodies get a crisp white stripe.
 */
export function getAutoContrastIndicatorColor(bodyHex: string): string {
  return getHexLuminance(bodyHex) > 0.55 ? '#14161a' : '#f5f6f8';
}

export interface FinishMaterialProps {
  color: string;
  metalness: number;
  roughness: number;
}

export function getFinishMaterial(
  finish: 'silver' | 'black' | 'gold' | 'brass' = 'silver',
): FinishMaterialProps {
  switch (finish) {
    case 'black':
      return { color: '#262930', metalness: 0.72, roughness: 0.34 };
    case 'gold':
      return { color: '#d4af37', metalness: 0.9, roughness: 0.24 };
    case 'brass':
      return { color: '#c49a45', metalness: 0.88, roughness: 0.28 };
    case 'silver':
    default:
      return { color: '#d7dce4', metalness: 0.9, roughness: 0.22 };
  }
}

export function resolveMaterialProps(
  mode: ArenaRenderMode,
  realistic: {
    color: string;
    metalness?: number;
    roughness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  },
) {
  if (mode === 'wireframe') {
    return {
      color: '#00ff66',
      metalness: 0.1,
      roughness: 0.8,
      wireframe: true,
      emissive: '#000000',
      emissiveIntensity: 0,
      transparent: false,
      opacity: 1,
    };
  }
  if (mode === 'clay') {
    return {
      color: '#b8bec8',
      metalness: 0.05,
      roughness: 0.72,
      wireframe: false,
      emissive: '#000000',
      emissiveIntensity: 0,
      transparent: false,
      opacity: 1,
    };
  }
  return {
    color: realistic.color,
    metalness: realistic.metalness ?? 0.1,
    roughness: realistic.roughness ?? 0.5,
    wireframe: false,
    emissive: realistic.emissive ?? '#000000',
    emissiveIntensity: realistic.emissiveIntensity ?? 0,
    transparent: realistic.transparent ?? false,
    opacity: realistic.opacity ?? 1,
  };
}

const DOT_FONT_5X7: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['01110', '10001', '00001', '00110', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function drawDotMatrixText(
  ctx: CanvasRenderingContext2D,
  text: string,
  startX: number,
  startY: number,
  pitch: number,
  dotRadius: number,
  color: string,
) {
  ctx.fillStyle = color;
  let cursorX = startX;
  for (const ch of text.toUpperCase()) {
    const glyph = DOT_FONT_5X7[ch] ?? DOT_FONT_5X7[' '];
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < glyph[row].length; col++) {
        if (glyph[row][col] === '1') {
          ctx.beginPath();
          ctx.arc(cursorX + col * pitch, startY + row * pitch, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    cursorX += 6.2 * pitch;
  }
}

/**
 * Generates a high-contrast procedural canvas texture for an OLED display.
 */
export function createOledTexture(
  accentColor: string,
  label: string,
  screenStyle: 'waveform' | 'pamela_bpm' | 'sample_drum' = 'waveform',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  if (screenStyle === 'sample_drum') {
    canvas.width = 320;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#040608';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = accentColor;
      ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('SAMPLE', 10, 22);
      ctx.fillText('MODE', 124, 22);
      ctx.fillText('TUNE', 238, 22);
      ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(label || '56 AME', 10, 40);
      ctx.fillText('E-3', 246, 40);

      // Right arrow under MODE
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(126, 35);
      ctx.lineTo(164, 35);
      ctx.lineTo(156, 29);
      ctx.moveTo(164, 35);
      ctx.lineTo(156, 41);
      ctx.stroke();

      // Authentic drum transient sample waveform
      const midY = 92;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(12, midY);
      ctx.lineTo(308, midY);
      ctx.stroke();

      ctx.fillStyle = accentColor;
      for (let x = 22; x < 296; x += 3) {
        const t = (x - 22) / 274;
        const env =
          Math.exp(-t * 4.5) * 0.9 +
          Math.exp(-Math.pow((t - 0.25) * 10, 2)) * 0.55 +
          Math.exp(-Math.pow((t - 0.62) * 8, 2)) * 0.65;
        const jitter = Math.abs(Math.sin(x * 0.73) * Math.cos(x * 0.31));
        const amp = Math.max(2, env * (18 + jitter * 28));
        ctx.fillRect(x, midY - amp, 2, amp * 2);
      }

      // Vertical start cursor line
      ctx.fillRect(26, 54, 2, 74);

      ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('START', 14, 150);
      ctx.fillText('LOOP', 128, 150);
      ctx.fillText('END', 250, 150);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  if (screenStyle === 'pamela_bpm') {
    // True 3.3:1 aspect ratio matching Pamela's NEW Workout 25.2 x 7.7 mm red-filtered OLED window
    canvas.width = 330;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Deep glossy ruby-tinted dark acrylic filter window (matches alm017-macro.png + front panel)
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#160406');
      grad.addColorStop(0.5, '#1e0508');
      grad.addColorStop(1, '#110305');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle inner dark acrylic edge vignette
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.lineWidth = 6;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

      const bpmText = (label || '120').replace(/[^0-9]/g, '') || '120';
      // Soft red LED bloom behind dot matrix
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 8;
      // Top small dot-matrix "BPM:" label
      drawDotMatrixText(ctx, 'BPM:', 100, 14, 2.7, 1.15, accentColor);
      // Large crisp dot-matrix BPM readout ("120") centered cleanly below
      const bigPitch = 7.4;
      const totalW = bpmText.length * 6.2 * bigPitch - 1.2 * bigPitch;
      drawDotMatrixText(
        ctx,
        bpmText,
        (canvas.width - totalW) / 2 + 4,
        36,
        bigPitch,
        2.75,
        accentColor,
      );
      ctx.shadowBlur = 0;
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle scanline/pixel grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let y = 0; y < canvas.height; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // Top bar readout
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(label || 'OSC A  440Hz', 12, 24);

    // Divider
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(10, 34);
    ctx.lineTo(canvas.width - 10, 34);
    ctx.stroke();

    // Crisp vector waveform trace
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    const midY = 88;
    for (let x = 14; x <= canvas.width - 14; x += 2) {
      const norm = (x - 14) / (canvas.width - 28);
      const wave =
        Math.sin(norm * Math.PI * 6) * 26 + Math.sin(norm * Math.PI * 18) * 7;
      const y = midY - wave;
      if (x === 14) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Footer status
    ctx.globalAlpha = 0.7;
    ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('FOLD 62%   SYNC ON', 12, 132);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
