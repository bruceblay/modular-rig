import type { BrickParams, BrickType } from './components.ts';

export type UnitHeight = '3U' | '1U_intellijel' | '1U_pulplogic';

export type SignalRole =
  | 'audio_in'
  | 'audio_out'
  | 'cv_in'
  | 'cv_out'
  | 'gate_in'
  | 'gate_out'
  | 'clock_in'
  | 'clock_out'
  | 'control'
  | 'indicator'
  | 'hardware';

export type VerificationTier = 'tier0_box' | 'tier1_panel' | 'tier2_parametric' | 'tier3_verified';

export type PanelFinish = 'aluminum' | 'black_anodized' | 'white_powder' | 'pcb_black_gold';

export interface ControlPlacement {
  id: string;
  part: BrickType;
  /** X position in mm measured from the LEFT edge of the faceplate */
  xMm: number;
  /** Y position in mm measured from the TOP edge of the faceplate */
  yMm: number;
  /** Silkscreen / functional label */
  label?: string;
  role?: SignalRole;
  params?: BrickParams;
}

export interface PowerSpec {
  plus12V_mA: number;
  minus12V_mA: number;
  plus5V_mA: number;
  headerPins?: 10 | 16;
}

export interface ModuleSpec {
  id: string;
  manufacturer: string;
  name: string;
  hp: number;
  unitHeight: UnitHeight;
  /** Total depth behind the faceplate in mm */
  depthMm: number;
  power: PowerSpec;
  panelFinish: PanelFinish;
  panelImageUrl?: string;
  /** Override standard mounting hole count (e.g. ALM 8 HP uses 2_left, Arturia 5 HP PSU uses 2_center, Buchla 52 HP uses 6_buchla_52hp) */
  mountingSlots?: '4_corners' | '2_left' | '2_center' | '6_buchla_52hp';
  /** Optional explicit mounting screw finish override */
  screwFinish?: 'silver' | 'black';
  /** Optional explicit mounting screw brick override (e.g. black M3 pan-head on built-in PSU) */
  screwTypeOverride?: 'screw_knurlie' | 'screw_m3';
  functions: string[];
  msrpUsd?: number;
  manualUrl?: string;
  verificationTier: VerificationTier;
  provenance: {
    source: string;
    sourceUrl?: string;
    updatedAt: string;
    confidence: 'auto' | 'community' | 'official' | 'demo';
  };
  controls: ControlPlacement[];
}

export interface CaseRowSpec {
  index: number;
  hp: number;
  unitHeight: UnitHeight;
  maxDepthMm: number;
  /** Optional shallow-zone override (e.g., over internal PSU) */
  shallowZone?: {
    startHp: number;
    endHp: number;
    maxDepthMm: number;
  };
}

export interface CaseSpec {
  id: string;
  manufacturer: string;
  name: string;
  rows: CaseRowSpec[];
  psu: PowerSpec;
  msrpUsd?: number;
}
