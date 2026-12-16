import type { ControlPlacement, ModuleSpec } from '../schema/module.ts';

/**
 * Befaco i4 Instrument Interface (v2) — 8 HP
 * Measured from official orthographic panel reference (`befaco-instrument-interface.jpg`, 40.34 × 128.5 mm).
 * Features Neutrik NCJ6FI-S combo XLR/1/4" preamp, +48V phantom power, Line/Synth/Hi-Z selector,
 * 6-LED VU meter, envelope follower with red LED Attack/Decay sliders, Trig/Gate extractor, and anodized red Bananuts.
 */
export const BEFACO_INSTRUMENT_INTERFACE_V2: ModuleSpec = {
  id: 'befaco-instrument-interface-v2',
  manufacturer: 'Befaco',
  name: 'Instrument Interface v2',
  hp: 8,
  unitHeight: '3U',
  depthMm: 30,
  power: {
    plus12V_mA: 90,
    minus12V_mA: 41,
    plus5V_mA: 0,
    headerPins: 10,
  },
  panelFinish: 'black_anodized',
  panelImageUrl: '/reference-images/modules/befaco-instrument-interface.jpg',
  mountingSlots: '4_corners',
  screwFinish: 'silver',
  functions: ['External Preamp', 'Envelope Follower', 'Gate/Trig Extractor', 'Audio I/O'],
  msrpUsd: 219,
  manualUrl: 'https://www.befaco.org/i4-instrument-interface/',
  verificationTier: 'tier3_verified',
  provenance: {
    source: 'Befaco Official Spec + ModularGrid Orthographic Panel Photo',
    sourceUrl: 'https://www.befaco.org/i4-instrument-interface/',
    updatedAt: '2026-11-28',
    confidence: 'official',
  },
  controls: [
    // Top Neutrik Combo XLR / 1/4" Locking Input
    {
      id: 'xlr_in',
      part: 'jack_xlr_combo',
      xMm: 12.8,
      yMm: 22.3,
      label: 'XLR / 1/4" IN',
      role: 'audio_in',
      params: { scale: 1.0 },
    },

    // 6-LED Vertical VU Meter
    { id: 'vu_red', part: 'led_3mm', xMm: 28.0, yMm: 12.8, role: 'indicator', params: { color: '#dc2626', value: 0.14, scale: 0.86 } },
    { id: 'vu_amber_hi', part: 'led_3mm', xMm: 28.0, yMm: 17.0, role: 'indicator', params: { color: '#eab308', value: 0.25, scale: 0.86 } },
    { id: 'vu_0db', part: 'led_3mm', xMm: 28.0, yMm: 21.1, role: 'indicator', params: { color: '#facc15', value: 0.78, scale: 0.86 } },
    { id: 'vu_green_1', part: 'led_3mm', xMm: 28.0, yMm: 25.3, role: 'indicator', params: { color: '#22c55e', value: 0.88, scale: 0.86 } },
    { id: 'vu_green_2', part: 'led_3mm', xMm: 28.0, yMm: 29.5, role: 'indicator', params: { color: '#22c55e', value: 0.94, scale: 0.86 } },
    { id: 'vu_green_3', part: 'led_3mm', xMm: 28.0, yMm: 33.7, role: 'indicator', params: { color: '#22c55e', value: 0.98, scale: 0.86 } },

    // +48V Phantom Power LED & Vertical Slide Switch
    { id: 'led_48v', part: 'led_3mm', xMm: 35.6, yMm: 11.4, label: '48V', role: 'indicator', params: { color: '#ef4444', value: 0.22, scale: 0.72 } },
    {
      id: 'sw_48v',
      part: 'switch_slide_mini',
      xMm: 35.6,
      yMm: 18.6,
      label: '48V',
      role: 'control',
      params: { color: '#181a20', rotationDeg: 90, value: 0, scale: 0.92 },
    },

    // Impedance 3-Way Toggle (LINE / SYNTH / HI Z)
    {
      id: 'sw_impedance',
      part: 'switch_toggle_mini',
      xMm: 35.6,
      yMm: 31.6,
      label: 'LINE/SYNTH/HI-Z',
      role: 'control',
      params: { finish: 'silver', positions: 3, value: 0.5, scale: 0.96 },
    },

    // Main Preamp Gain Knob (Large Red Davies 1900h) + Anodized Red Bananut Audio Out
    {
      id: 'gain',
      part: 'knob_davies_1900h',
      xMm: 13.0,
      yMm: 48.0,
      label: 'GAIN',
      role: 'control',
      params: { color: '#c91212', accentColor: '#f8fafc', scale: 1.52, value: 0.5 },
    },
    {
      id: 'audio_out',
      part: 'jack_thonkiconn_slotted',
      xMm: 33.1,
      yMm: 48.0,
      label: 'OUT',
      role: 'audio_out',
      params: { color: '#c41616', scale: 1.12 },
    },

    // Envelope Follower Level (Grey Davies) + Trigger Threshold (White Befaco Micro)
    {
      id: 'env_level',
      part: 'knob_davies_1900h',
      xMm: 10.0,
      yMm: 73.2,
      label: 'ENV LEVEL',
      role: 'control',
      params: { color: '#6b7280', accentColor: '#f8fafc', scale: 1.04, value: 0.5 },
    },
    {
      id: 'threshold',
      part: 'knob_befaco',
      xMm: 10.0,
      yMm: 91.5,
      label: 'THRESH',
      role: 'control',
      params: { color: '#f1f5f9', accentColor: '#111317', scale: 0.90, value: 0.5 },
    },

    // Response Attack & Decay Red LED-Pill Sliders
    {
      id: 'resp_attack',
      part: 'fader_led_pill',
      xMm: 25.1,
      yMm: 81.2,
      label: 'ATTACK',
      role: 'control',
      params: { color: '#d81b1b', accentColor: '#ff4d4d', travelMm: 29, value: 0.25, hideTicks: true, illuminated: true },
    },
    {
      id: 'resp_decay',
      part: 'fader_led_pill',
      xMm: 35.4,
      yMm: 81.2,
      label: 'DECAY',
      role: 'control',
      params: { color: '#d81b1b', accentColor: '#ff4d4d', travelMm: 29, value: 0.62, hideTicks: true, illuminated: true },
    },

    // Bottom Status LEDs (Trig, Gate, Env)
    { id: 'led_trig', part: 'led_3mm', xMm: 7.4, yMm: 107.6, role: 'indicator', params: { color: '#dc2626', value: 0.2, scale: 0.72 } },
    { id: 'led_gate', part: 'led_3mm', xMm: 12.6, yMm: 107.6, role: 'indicator', params: { color: '#dc2626', value: 0.2, scale: 0.72 } },
    { id: 'led_env', part: 'led_3mm', xMm: 30.3, yMm: 107.6, role: 'indicator', params: { color: '#dc2626', value: 0.55, scale: 0.72 } },

    // Bottom Row 4 Anodized Red Bananut Outputs (TRIG, GATE, -ENV, +ENV)
    { id: 'trig_out', part: 'jack_thonkiconn_slotted', xMm: 4.9, yMm: 114.6, label: 'TRIG', role: 'gate_out', params: { color: '#c41616', scale: 1.12 } },
    { id: 'gate_out', part: 'jack_thonkiconn_slotted', xMm: 15.1, yMm: 114.6, label: 'GATE', role: 'gate_out', params: { color: '#c41616', scale: 1.12 } },
    { id: 'env_inv_out', part: 'jack_thonkiconn_slotted', xMm: 25.2, yMm: 114.6, label: '-ENV', role: 'cv_out', params: { color: '#c41616', scale: 1.12 } },
    { id: 'env_pos_out', part: 'jack_thonkiconn_slotted', xMm: 35.4, yMm: 114.6, label: '+ENV', role: 'cv_out', params: { color: '#c41616', scale: 1.12 } },
  ],
};

// Exact pixel-centroid X coordinates (mm) for all 16 filter bands (0..F) on the Buchla 296t
const BUCHLA_296T_BANDS: Array<{ hex: string; freq: string; xMm: number }> = [
  { hex: '0', freq: '<100', xMm: 11.63 },
  { hex: '1', freq: '150', xMm: 23.91 },
  { hex: '2', freq: '250', xMm: 35.38 },
  { hex: '3', freq: '350', xMm: 47.66 },
  { hex: '4', freq: '500', xMm: 59.62 },
  { hex: '5', freq: '630', xMm: 71.66 },
  { hex: '6', freq: '800', xMm: 83.69 },
  { hex: '7', freq: '1k', xMm: 95.57 },
  { hex: '8', freq: '1.3k', xMm: 107.77 },
  { hex: '9', freq: '1.6k', xMm: 119.73 },
  { hex: 'A', freq: '2k', xMm: 131.77 },
  { hex: 'B', freq: '2.6k', xMm: 143.48 },
  { hex: 'C', freq: '3.5k', xMm: 155.68 },
  { hex: 'D', freq: '5k', xMm: 167.72 },
  { hex: 'E', freq: '8K', xMm: 179.84 },
  { hex: 'F', freq: '>10K', xMm: 191.71 },
];

const BUCHLA_296T_BAND_CONTROLS: ControlPlacement[] = BUCHLA_296T_BANDS.flatMap((b, idx) => {
  const isEven = idx % 2 === 0;
  return [
    // Row 1: Envelope Follower Output (alternating Buchla Cobalt Blue even / Lavender Violet odd)
    {
      id: `env_out_${b.hex.toLowerCase()}`,
      part: 'jack_tiptop_buchla',
      xMm: b.xMm,
      yMm: 16.63,
      label: `ENV ${b.hex}`,
      role: 'cv_out',
      params: { color: isEven ? '#285696' : '#8f65b5', scale: 1.0 },
    },
    // Row 2: Individual Bandpass Audio Output (0dB silver hex 3.5mm jack)
    {
      id: `band_out_${b.hex.toLowerCase()}`,
      part: 'jack_thonkiconn_hex',
      xMm: b.xMm,
      yMm: 32.70,
      label: `OUT ${b.freq}`,
      role: 'audio_out',
      params: { finish: 'silver', scale: 0.96 },
    },
    // Row 3: Vertical Cobalt-Blue Pill Frequency Band Fader (non-illuminated)
    {
      id: `fader_${b.hex.toLowerCase()}`,
      part: 'fader_led_pill',
      xMm: b.xMm,
      yMm: 68.73,
      label: b.freq,
      role: 'control',
      params: {
        color: '#1e54c2',
        accentColor: '#1e54c2',
        travelMm: 47,
        value: 0.5,
        hideTicks: true,
        illuminated: false,
      },
    },
    // Row 4: Local Program CV Input (matte-black Buchla donut collar jack)
    {
      id: `prog_in_${b.hex.toLowerCase()}`,
      part: 'jack_tiptop_buchla',
      xMm: b.xMm,
      yMm: 111.30,
      label: `PROG ${b.hex}`,
      role: 'cv_in',
      params: { color: '#171a20', scale: 1.0 },
    },
  ];
});

/**
 * Tiptop Audio / Buchla Model 296t Programmable Spectral Processor — 52 HP
 * Measured from official orthographic panel reference (`tiptop-buchla-296t.jpg`, 263.86 × 128.5 mm).
 * Features 16 bandpass filters (0..F) with individual Env Outputs, Band Outputs, blue LED-pill faders,
 * Local Program CV inputs, Comb/Attenuator/Programmed outputs, Program Control knobs, and Spectrum Transfer.
 */
export const TIPTOP_BUCHLA_296T: ModuleSpec = {
  id: 'tiptop-buchla-296t',
  manufacturer: 'Tiptop Audio / Buchla',
  name: 'Buchla 296t Spectral Processor',
  hp: 52,
  unitHeight: '3U',
  depthMm: 52,
  power: {
    plus12V_mA: 360,
    minus12V_mA: 350,
    plus5V_mA: 0,
    headerPins: 16,
  },
  panelFinish: 'aluminum',
  panelImageUrl: '/reference-images/modules/tiptop-buchla-296t.jpg',
  mountingSlots: '6_buchla_52hp',
  screwFinish: 'silver',
  functions: ['16-Band Filter Bank', 'Vocoder', 'Spectral Processor', 'Envelope Follower'],
  msrpUsd: 550,
  manualUrl: 'https://tiptopaudio.com/buchla/',
  verificationTier: 'tier3_verified',
  provenance: {
    source: 'Tiptop Audio / Buchla Official Spec + ModularGrid Orthographic Panel Photo',
    sourceUrl: 'https://www.modulargrid.net/e/tiptop-audio-buchla-296t',
    updatedAt: '2026-11-28',
    confidence: 'official',
  },
  controls: [
    ...BUCHLA_296T_BAND_CONTROLS,

    // Right Section Top: Env Decay Time 3-Way Blue Toggle + Comb Filter Outputs
    {
      id: 'env_decay_sw',
      part: 'switch_toggle_mini',
      xMm: 205.0,
      yMm: 16.8,
      label: 'DECAY TIME',
      role: 'control',
      params: { finish: 'silver', color: '#1d56c4', positions: 3, value: 0.5, scale: 0.96 },
    },
    { id: 'comb_even_out', part: 'jack_thonkiconn_hex', xMm: 231.5, yMm: 16.63, label: 'COMB EVEN', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    { id: 'comb_odd_out', part: 'jack_thonkiconn_hex', xMm: 250.3, yMm: 16.63, label: 'COMB ODD', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },

    // Attenuator Outputs (even / all / odd)
    { id: 'atten_even_out', part: 'jack_thonkiconn_hex', xMm: 205.2, yMm: 32.70, label: 'ATT EVEN', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    { id: 'atten_all_out', part: 'jack_thonkiconn_hex', xMm: 217.5, yMm: 32.70, label: 'ATT ALL', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    { id: 'atten_odd_out', part: 'jack_thonkiconn_hex', xMm: 229.6, yMm: 32.70, label: 'ATT ODD', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },

    // Programmed Outputs (even / all / odd)
    { id: 'prog_even_out', part: 'jack_thonkiconn_hex', xMm: 205.2, yMm: 46.50, label: 'PROG EVEN', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    { id: 'prog_all_out', part: 'jack_thonkiconn_hex', xMm: 217.5, yMm: 46.50, label: 'PROG ALL', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    { id: 'prog_odd_out', part: 'jack_thonkiconn_hex', xMm: 229.6, yMm: 46.50, label: 'PROG ODD', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },

    // Program Control Knobs & Black Buchla CV Inputs
    {
      id: 'prog_freq',
      part: 'knob_buchla',
      xMm: 208.0,
      yMm: 64.5,
      label: 'FREQUENCY',
      role: 'control',
      params: { color: '#1b4d89', capColor: '#dde2e8', accentColor: '#14171d', scale: 0.90, value: 0.38 },
    },
    {
      id: 'prog_freq_cv_amt',
      part: 'knob_buchla',
      xMm: 229.0,
      yMm: 64.5,
      label: 'FREQ CV',
      role: 'control',
      params: { color: '#1b4d89', capColor: '#dde2e8', accentColor: '#14171d', scale: 0.90, value: 0.5 },
    },
    {
      id: 'prog_width',
      part: 'knob_buchla',
      xMm: 250.4,
      yMm: 64.5,
      label: 'WIDTH',
      role: 'control',
      params: { color: '#1b4d89', capColor: '#dde2e8', accentColor: '#14171d', scale: 0.90, value: 0.5 },
    },
    {
      id: 'prog_freq_cv_in',
      part: 'jack_tiptop_buchla',
      xMm: 218.5,
      yMm: 79.2,
      label: 'FREQ CV IN',
      role: 'cv_in',
      params: { color: '#171a20', scale: 0.96 },
    },
    {
      id: 'prog_width_cv_in',
      part: 'jack_tiptop_buchla',
      xMm: 239.7,
      yMm: 79.2,
      label: 'WIDTH CV IN',
      role: 'cv_in',
      params: { color: '#171a20', scale: 0.96 },
    },

    // Programmed Spectrum Transfer Section (2 Knobs + 2 Blue Toggles)
    {
      id: 'even_pre_emph',
      part: 'knob_buchla',
      xMm: 208.0,
      yMm: 94.0,
      label: 'EVEN PRE-EMPH',
      role: 'control',
      params: { color: '#1b4d89', capColor: '#dde2e8', accentColor: '#14171d', scale: 0.90, value: 0.5 },
    },
    {
      id: 'even_xfer_sw',
      part: 'switch_toggle_mini',
      xMm: 224.2,
      yMm: 100.3,
      label: 'EVEN XFER',
      role: 'control',
      params: { finish: 'silver', color: '#1d56c4', positions: 2, value: 0, scale: 0.92 },
    },
    {
      id: 'odd_xfer_sw',
      part: 'switch_toggle_mini',
      xMm: 234.6,
      yMm: 100.3,
      label: 'ODD XFER',
      role: 'control',
      params: { finish: 'silver', color: '#1d56c4', positions: 2, value: 0, scale: 0.92 },
    },
    {
      id: 'odd_pre_emph',
      part: 'knob_buchla',
      xMm: 250.4,
      yMm: 94.0,
      label: 'ODD PRE-EMPH',
      role: 'control',
      params: { color: '#1b4d89', capColor: '#dde2e8', accentColor: '#14171d', scale: 0.90, value: 0.5 },
    },

    // Signal Inputs + Clipping LEDs
    { id: 'sig_in_even', part: 'jack_thonkiconn_hex', xMm: 205.2, yMm: 111.30, label: 'IN EVEN', role: 'audio_in', params: { finish: 'silver', scale: 0.96 } },
    { id: 'led_sig_even', part: 'led_3mm', xMm: 213.0, yMm: 107.6, role: 'indicator', params: { color: '#dc2626', value: 0.3, scale: 0.85 } },
    { id: 'sig_in_all', part: 'jack_thonkiconn_hex', xMm: 221.0, yMm: 111.30, label: 'IN ALL', role: 'audio_in', params: { finish: 'silver', scale: 0.96 } },
    { id: 'led_sig_odd', part: 'led_3mm', xMm: 228.8, yMm: 107.6, role: 'indicator', params: { color: '#dc2626', value: 0.3, scale: 0.85 } },
    { id: 'sig_in_odd', part: 'jack_thonkiconn_hex', xMm: 237.0, yMm: 111.30, label: 'IN ODD', role: 'audio_in', params: { finish: 'silver', scale: 0.96 } },
  ],
};

export const EXTRA_LIBRARY_MODULES: ModuleSpec[] = [
  BEFACO_INSTRUMENT_INTERFACE_V2,
  TIPTOP_BUCHLA_296T,
];
