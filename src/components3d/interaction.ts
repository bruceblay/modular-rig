import { createContext, useContext } from 'react';
import type { BrickCategory, BrickType } from '../schema/components.ts';

export interface ActiveControlReadout {
  /** Human-readable control label (e.g. "MORPH", "DENSITY", "MUTE") */
  label: string;
  /** Optional parent module name (e.g. "Multigrain", "System-500 531 MIX") */
  moduleName?: string;
  brickType: BrickType;
  category: BrickCategory;
  value: number;
  formattedValue: string;
  state: 'hover' | 'active';
}

export interface HardwareInteractionContextValue {
  /**
   * Synchronously lock/unlock the scene camera (e.g. OrbitControls) while dragging
   * a 3D hardware control so turning knobs or sliding faders never orbits the rack.
   */
  setCameraLocked: (locked: boolean) => void;
  /** Publish hover/drag readout for the viewport HUD pill (optional) */
  setActiveControl: (readout: ActiveControlReadout | null) => void;
}

const noop = () => {};

export const HardwareInteractionContext = createContext<HardwareInteractionContextValue>({
  setCameraLocked: noop,
  setActiveControl: noop,
});

export function useHardwareInteraction(): HardwareInteractionContextValue {
  return useContext(HardwareInteractionContext);
}

/**
 * Formats a normalized 0..1 control value for display in tooltips / HUD readouts.
 */
export function formatHardwareValue(
  category: BrickCategory,
  type: BrickType,
  value: number,
  positions?: 2 | 3,
): string {
  if (category === 'button') {
    return value >= 0.5 ? 'ON' : 'OFF';
  }
  if (category === 'switch') {
    if (type === 'switch_slide_mini' || positions === 2) {
      return value >= 0.5 ? 'POS 2' : 'POS 1';
    }
    if (value < 0.33) return 'DOWN';
    if (value > 0.66) return 'UP';
    return 'CENTER';
  }
  if (type === 'knob_encoder_cap') {
    const deg = Math.round((((value % 1) + 1) % 1) * 360);
    return `${deg}°`;
  }
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}
