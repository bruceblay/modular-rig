import type { CaseSpec, ModuleSpec } from '../schema/module.ts';

/**
 * Arturia RackBrute 6U — Built-in 5 HP Power Supply Module
 * Modeled 1:1 from Arturia official studio photography (crop_power_front.png & g11.jpg):
 *   - 5 HP = 25.4mm slot (25.1 x 128.5mm brushed slate-blue faceplate)
 *   - Center top & bottom black M3 Phillips pan-head mounting screws
 *   - Sub-mini chrome power toggle switch (ON dot / OFF ring / IEC power icon)
 *   - 2 mid-panel black M3 PCB standoff screws
 *   - 3 vertical glowing red voltage rail LEDs (+5V, +12V, -12V)
 *   - Panel-mount 5.5x2.1mm 15V DC 3A barrel input jack
 */
export const ARTURIA_RACKBRUTE_6U_POWER_MODULE: ModuleSpec = {
  id: 'arturia-rackbrute-6u-power',
  manufacturer: 'Arturia',
  name: 'RackBrute 6U Power',
  hp: 5,
  unitHeight: '3U',
  depthMm: 42,
  power: { plus12V_mA: 0, minus12V_mA: 0, plus5V_mA: 0, headerPins: 16 },
  panelFinish: 'aluminum',
  panelImageUrl: '/reference-images/modules/arturia-rackbrute-6u-power.png',
  mountingSlots: '2_center',
  screwFinish: 'black',
  screwTypeOverride: 'screw_m3',
  functions: ['Power Supply', 'Case Utility'],
  verificationTier: 'tier3_verified',
  provenance: {
    source: 'arturia-rackbrute-6u-official-photos',
    sourceUrl: 'https://www.arturia.com/products/hardware-synths/rackbrute-6u/overview',
    updatedAt: '2026-11-28',
    confidence: 'official',
  },
  controls: [
    // Chrome sub-mini power toggle switch (UP = ON, matching g11.jpg & crop_power_angle.png)
    {
      id: 'power_toggle',
      part: 'switch_toggle_mini',
      xMm: 12.55,
      yMm: 23.5,
      label: 'Power',
      role: 'control',
      params: { finish: 'silver', positions: 2, value: 1, scale: 0.88 },
    },
    // 2 mid-panel black M3 Phillips PCB standoff screws (exact crop_power_front.png positions)
    {
      id: 'pcb_screw_top',
      part: 'screw_m3',
      xMm: 12.55,
      yMm: 35.0,
      role: 'hardware',
      params: { finish: 'black', scale: 0.8 },
    },
    {
      id: 'pcb_screw_bot',
      part: 'screw_m3',
      xMm: 12.55,
      yMm: 72.5,
      role: 'hardware',
      params: { finish: 'black', scale: 0.8 },
    },
    // 3 vertical red rail status LEDs (+5, +12, -12)
    {
      id: 'led_p5v',
      part: 'led_3mm',
      xMm: 10.2,
      yMm: 80.5,
      label: '+5V',
      role: 'indicator',
      params: { color: '#dc2626', value: 1.0, scale: 0.92 },
    },
    {
      id: 'led_p12v',
      part: 'led_3mm',
      xMm: 10.2,
      yMm: 86.0,
      label: '+12V',
      role: 'indicator',
      params: { color: '#dc2626', value: 1.0, scale: 0.92 },
    },
    {
      id: 'led_m12v',
      part: 'led_3mm',
      xMm: 10.2,
      yMm: 91.5,
      label: '-12V',
      role: 'indicator',
      params: { color: '#dc2626', value: 1.0, scale: 0.92 },
    },
    // 15V DC 3A panel-mount barrel power jack
    {
      id: 'dc_15v_in',
      part: 'jack_dc_barrel',
      xMm: 12.55,
      yMm: 104.5,
      label: '15V DC',
      role: 'hardware',
      params: { finish: 'silver', scale: 1.0 },
    },
  ],
};

/**
 * Canonical Arturia RackBrute 6U (Classic Woodgrain + Blue-Slate Aluminum) Case Spec:
 *   - External: 484 x 300 x 83 mm
 *   - 2 x 88 HP = 176 HP total (171 HP usable after built-in 5 HP Power Module)
 *   - Upper row depth clearance: 56 mm (over internal green bus PCB)
 *   - Lower row depth clearance: 75 mm (full open cavity)
 *   - Power rails: +12V 1600mA, -12V 1600mA, +5V 900mA (32 headers)
 */
export const ARTURIA_RACKBRUTE_6U_SPEC: CaseSpec = {
  id: 'arturia-rackbrute-6u-wood',
  manufacturer: 'Arturia',
  name: 'RackBrute 6U (Classic Woodgrain)',
  msrpUsd: 359,
  psu: {
    plus12V_mA: 1600,
    minus12V_mA: 1600,
    plus5V_mA: 900,
    headerPins: 16,
  },
  rows: [
    {
      index: 0,
      hp: 88,
      unitHeight: '3U',
      maxDepthMm: 56,
    },
    {
      index: 1,
      hp: 88,
      unitHeight: '3U',
      maxDepthMm: 75,
    },
  ],
};
