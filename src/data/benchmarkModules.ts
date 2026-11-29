import type { ModuleSpec } from '../schema/module.ts';

/**
 * Phase 1 Reference Benchmark Rack (58 HP total):
 *   1. ALM Busy Circuits — Pamela's NEW Workout (8 HP, 22mm depth)
 *   2. Make Noise — Maths Classic Silver (20 HP, 32mm depth)
 *   3. Mutable Instruments — Plaits (12 HP, 25mm depth)
 *   4. Make Noise — QPAS (18 HP, 30mm depth)
 *
 * Every control coordinate is calibrated to sub-millimeter precision directly from
 * pixel centroids on the orthographic manufacturer reference panels (or official C++ mm2px).
 */
export const BENCHMARK_MODULES: ModuleSpec[] = [
  /* ------------------------------------------------------------------------ */
  /*  1. ALM BUSY CIRCUITS — PAMELA'S NEW WORKOUT (8 HP = 40.34 x 128.5 mm)   */
  /* ------------------------------------------------------------------------ */
  {
    id: 'alm-pamelas-new-workout',
    manufacturer: 'ALM Busy Circuits',
    name: "Pamela's NEW Workout",
    hp: 8,
    unitHeight: '3U',
    depthMm: 22,
    power: { plus12V_mA: 50, minus12V_mA: 5, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/alm-pamelas-new-workout-panel.png',
    mountingSlots: '2_left',
    functions: ['Clock Generator', 'Modulator', 'Euclidean', 'Random'],
    msrpUsd: 279,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'phase1-benchmark-pixel-calibrated',
      sourceUrl: 'https://busycircuits.com/pages/alm017',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top 4 Inputs row (Clk, Run, CV 1, CV 2 — smooth round slotted chrome nuts)
      { id: 'clk_in', part: 'jack_thonkiconn_slotted', xMm: 5.12, yMm: 18.88, label: 'Clk', role: 'clock_in' },
      { id: 'run_in', part: 'jack_thonkiconn_slotted', xMm: 15.30, yMm: 18.88, label: 'Run', role: 'gate_in' },
      { id: 'cv1_in', part: 'jack_thonkiconn_slotted', xMm: 25.40, yMm: 18.88, label: 'CV 1', role: 'cv_in' },
      { id: 'cv2_in', part: 'jack_thonkiconn_slotted', xMm: 35.52, yMm: 18.88, label: 'CV 2', role: 'cv_in' },
      // Flush Ruby-Filtered Red Dot-Matrix OLED Window ("BPM: 120")
      {
        id: 'oled',
        part: 'oled_screen',
        xMm: 19.98,
        yMm: 35.70,
        role: 'indicator',
        params: {
          screenWidthMm: 25.16,
          screenHeightMm: 7.67,
          accentColor: '#ff1e1e',
          displayText: '120',
          screenStyle: 'pamela_bpm',
          flushBezel: true,
        },
      },
      // Fluted Skirted Blue-Capped Endless Program Push-Encoder Knob
      {
        id: 'program_knob',
        part: 'knob_encoder_cap',
        xMm: 30.75,
        yMm: 52.03,
        label: 'Program',
        role: 'control',
        params: {
          scale: 1.0,
          value: 0.5,
          color: '#17191f',
          accentColor: '#067ec2',
        },
      },
      // Clean Flat-Top Yellow Round Start / Stop Pushbutton Cap
      {
        id: 'start_stop',
        part: 'button_round_cap',
        xMm: 30.87,
        yMm: 68.75,
        label: 'Start/Stop',
        role: 'control',
        params: {
          scale: 0.96,
          color: '#f5c200',
          accentColor: '#f5c200',
          value: 0.0,
          illuminated: false,
        },
      },
      // Outputs 1-4 Green 3mm Diffused LEDs (exact pixel centroids)
      { id: 'led_1', part: 'led_3mm', xMm: 4.94, yMm: 81.82, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.85 } },
      { id: 'led_2', part: 'led_3mm', xMm: 14.85, yMm: 81.82, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.3 } },
      { id: 'led_3', part: 'led_3mm', xMm: 25.22, yMm: 81.84, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.8 } },
      { id: 'led_4', part: 'led_3mm', xMm: 35.21, yMm: 81.90, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.25 } },
      // Outputs 1-4 Jacks (smooth round slotted chrome nuts)
      { id: 'out_1', part: 'jack_thonkiconn_slotted', xMm: 5.23, yMm: 91.09, label: '1', role: 'clock_out' },
      { id: 'out_2', part: 'jack_thonkiconn_slotted', xMm: 15.32, yMm: 91.09, label: '2', role: 'clock_out' },
      { id: 'out_3', part: 'jack_thonkiconn_slotted', xMm: 25.27, yMm: 91.09, label: '3', role: 'clock_out' },
      { id: 'out_4', part: 'jack_thonkiconn_slotted', xMm: 35.43, yMm: 91.09, label: '4', role: 'clock_out' },
      // Outputs 5-8 Green 3mm Diffused LEDs (exact pixel centroids)
      { id: 'led_5', part: 'led_3mm', xMm: 4.95, yMm: 99.13, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.7 } },
      { id: 'led_6', part: 'led_3mm', xMm: 15.01, yMm: 99.14, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.25 } },
      { id: 'led_7', part: 'led_3mm', xMm: 25.13, yMm: 99.14, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.85 } },
      { id: 'led_8', part: 'led_3mm', xMm: 35.22, yMm: 99.15, role: 'indicator', params: { scale: 0.94, color: '#22c55e', value: 0.35 } },
      // Outputs 5-8 Jacks (smooth round slotted chrome nuts)
      { id: 'out_5', part: 'jack_thonkiconn_slotted', xMm: 5.13, yMm: 108.15, label: '5', role: 'clock_out' },
      { id: 'out_6', part: 'jack_thonkiconn_slotted', xMm: 15.03, yMm: 108.15, label: '6', role: 'clock_out' },
      { id: 'out_7', part: 'jack_thonkiconn_slotted', xMm: 25.19, yMm: 108.15, label: '7', role: 'clock_out' },
      { id: 'out_8', part: 'jack_thonkiconn_slotted', xMm: 35.21, yMm: 108.15, label: '8', role: 'clock_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  2. MAKE NOISE — MATHS CLASSIC SILVER (20 HP = 101.30 x 128.5 mm)        */
  /* ------------------------------------------------------------------------ */
  {
    id: 'make-noise-maths',
    manufacturer: 'Make Noise',
    name: 'Maths',
    hp: 20,
    unitHeight: '3U',
    depthMm: 32,
    power: { plus12V_mA: 60, minus12V_mA: 50, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/make-noise-maths-silver.jpg',
    functions: ['Function Generator', 'Envelope', 'LFO', 'Attenuverter', 'Slew', 'Logic'],
    msrpUsd: 299,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'phase1-benchmark-pixel-calibrated-silver',
      sourceUrl: 'https://www.makenoisemusic.com/modules/maths/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top row: 6 inputs (Ch1 Sig, Ch1 Trig, Ch2 In, Ch3 In, Ch4 Trig, Ch4 Sig — rectified 10px/mm calibrated)
      { id: 'ch1_in', part: 'jack_thonkiconn_hex', xMm: 6.80, yMm: 15.10, label: 'In 1', role: 'cv_in' },
      { id: 'ch1_trig', part: 'jack_thonkiconn_hex', xMm: 18.30, yMm: 15.10, label: 'Trig 1', role: 'gate_in' },
      { id: 'ch2_in', part: 'jack_thonkiconn_hex', xMm: 34.90, yMm: 15.10, label: 'In 2', role: 'cv_in' },
      { id: 'ch3_in', part: 'jack_thonkiconn_hex', xMm: 65.30, yMm: 15.05, label: 'In 3', role: 'cv_in' },
      { id: 'ch4_trig', part: 'jack_thonkiconn_hex', xMm: 82.80, yMm: 15.00, label: 'Trig 4', role: 'gate_in' },
      { id: 'ch4_in', part: 'jack_thonkiconn_hex', xMm: 94.30, yMm: 15.10, label: 'In 4', role: 'cv_in' },

      // Top Cycle LEDs + Crisp White Round-Cap Cycle Pushbuttons
      { id: 'led_cyc1', part: 'led_3mm', xMm: 13.13, yMm: 23.04, role: 'indicator', params: { color: '#ef4444', value: 0.9 } },
      { id: 'led_cyc4', part: 'led_3mm', xMm: 88.28, yMm: 23.04, role: 'indicator', params: { color: '#ef4444', value: 0.9 } },
      {
        id: 'btn_cyc1',
        part: 'button_round_cap',
        xMm: 9.90,
        yMm: 31.90,
        label: 'Cycle 1',
        role: 'control',
        params: { scale: 1.0, color: '#edf0f5', accentColor: '#ffffff', illuminated: false, value: 0 },
      },
      {
        id: 'btn_cyc4',
        part: 'button_round_cap',
        xMm: 91.40,
        yMm: 31.70,
        label: 'Cycle 4',
        role: 'control',
        params: { scale: 1.0, color: '#edf0f5', accentColor: '#ffffff', illuminated: false, value: 0 },
      },

      // Channel 1 Left Knobs (Rise, Fall, Log/Exp — rectified calibrated)
      { id: 'ch1_rise', part: 'knob_rogan', xMm: 29.50, yMm: 32.90, label: 'Rise 1', role: 'control', params: { scale: 0.92, value: 0.5 } },
      { id: 'ch1_fall', part: 'knob_rogan', xMm: 29.30, yMm: 55.10, label: 'Fall 1', role: 'control', params: { scale: 0.92, value: 0.5 } },
      { id: 'ch1_resp', part: 'knob_rogan', xMm: 28.90, yMm: 80.00, label: 'Log/Exp 1', role: 'control', params: { scale: 0.92, value: 0.5 } },

      // Channel 4 Right Knobs (Rise, Fall, Log/Exp — rectified calibrated)
      { id: 'ch4_rise', part: 'knob_rogan', xMm: 71.70, yMm: 33.10, label: 'Rise 4', role: 'control', params: { scale: 0.92, value: 0.5 } },
      { id: 'ch4_fall', part: 'knob_rogan', xMm: 71.50, yMm: 55.50, label: 'Fall 4', role: 'control', params: { scale: 0.92, value: 0.5 } },
      { id: 'ch4_resp', part: 'knob_rogan', xMm: 71.90, yMm: 80.20, label: 'Log/Exp 4', role: 'control', params: { scale: 0.92, value: 0.5 } },

      // Center 4 Attenuverter Knobs (Ch 1, 2, 3, 4 — rectified calibrated)
      { id: 'att_1', part: 'knob_rogan', xMm: 50.30, yMm: 22.60, label: 'Att 1', role: 'control', params: { scale: 0.78, value: 0.5 } },
      { id: 'att_2', part: 'knob_rogan', xMm: 50.30, yMm: 42.80, label: 'Att 2', role: 'control', params: { scale: 0.78, value: 0.5 } },
      { id: 'att_3', part: 'knob_rogan', xMm: 50.50, yMm: 62.40, label: 'Att 3', role: 'control', params: { scale: 0.78, value: 0.5 } },
      { id: 'att_4', part: 'knob_rogan', xMm: 50.50, yMm: 82.00, label: 'Att 4', role: 'control', params: { scale: 0.78, value: 0.5 } },

      // Side CV Jacks (Left: Rise, Both, Fall, Cycle; Right: Rise, Both, Fall, Cycle — bore-ring calibrated)
      { id: 'ch1_rise_cv', part: 'jack_thonkiconn_hex', xMm: 6.40, yMm: 50.30, role: 'cv_in' },
      { id: 'ch1_both_cv', part: 'jack_thonkiconn_hex', xMm: 9.40, yMm: 61.90, role: 'cv_in' },
      { id: 'ch1_fall_cv', part: 'jack_thonkiconn_hex', xMm: 6.30, yMm: 73.80, role: 'cv_in' },
      { id: 'ch1_cyc_in', part: 'jack_thonkiconn_hex', xMm: 8.90, yMm: 86.00, role: 'gate_in' },

      { id: 'ch4_rise_cv', part: 'jack_thonkiconn_hex', xMm: 94.00, yMm: 50.40, role: 'cv_in' },
      { id: 'ch4_both_cv', part: 'jack_thonkiconn_hex', xMm: 91.70, yMm: 62.10, role: 'cv_in' },
      { id: 'ch4_fall_cv', part: 'jack_thonkiconn_hex', xMm: 93.90, yMm: 73.50, role: 'cv_in' },
      { id: 'ch4_cyc_in', part: 'jack_thonkiconn_hex', xMm: 91.50, yMm: 86.20, role: 'gate_in' },

      // Bottom Output Matrix Row 1 (Ch 1, 2, 3, 4 outs + status LEDs — rectified calibrated)
      { id: 'led_ch1_a', part: 'led_3mm', xMm: 13.07, yMm: 104.40, role: 'indicator', params: { color: '#eab308', value: 0.85 } },
      { id: 'led_ch1_b', part: 'led_3mm', xMm: 24.59, yMm: 104.37, role: 'indicator', params: { color: '#f8fafc', value: 0.65 } },
      { id: 'out_1', part: 'jack_thonkiconn_hex', xMm: 32.10, yMm: 101.55, label: '1', role: 'cv_out' },
      { id: 'out_2', part: 'jack_thonkiconn_hex', xMm: 44.20, yMm: 101.55, label: '2', role: 'cv_out' },
      { id: 'out_3', part: 'jack_thonkiconn_hex', xMm: 55.90, yMm: 101.55, label: '3', role: 'cv_out' },
      { id: 'out_4', part: 'jack_thonkiconn_hex', xMm: 68.30, yMm: 101.65, label: '4', role: 'cv_out' },
      { id: 'led_ch4_a', part: 'led_3mm', xMm: 76.86, yMm: 104.32, role: 'indicator', params: { color: '#f8fafc', value: 0.65 } },
      { id: 'led_ch4_b', part: 'led_3mm', xMm: 88.18, yMm: 104.31, role: 'indicator', params: { color: '#eab308', value: 0.85 } },

      // Bottom Output Matrix Row 2 (EOR, Unity 1, OR, SUM, INV, Unity 4, EOC — rectified calibrated)
      { id: 'eor_out', part: 'jack_thonkiconn_hex', xMm: 6.45, yMm: 113.25, label: 'EOR', role: 'gate_out' },
      { id: 'unity1_out', part: 'jack_thonkiconn_hex', xMm: 18.60, yMm: 113.15, role: 'cv_out' },
      { id: 'led_or', part: 'led_3mm', xMm: 30.06, yMm: 112.75, role: 'indicator', params: { color: '#ef4444', value: 0.75 } },
      { id: 'or_out', part: 'jack_thonkiconn_hex', xMm: 38.20, yMm: 113.20, label: 'OR', role: 'cv_out' },
      { id: 'sum_out', part: 'jack_thonkiconn_hex', xMm: 50.40, yMm: 113.15, label: 'SUM', role: 'cv_out' },
      { id: 'inv_out', part: 'jack_thonkiconn_hex', xMm: 61.80, yMm: 113.10, label: 'INV', role: 'cv_out' },
      { id: 'led_inv', part: 'led_3mm', xMm: 70.48, yMm: 112.75, role: 'indicator', params: { color: '#22c55e', value: 0.85 } },
      { id: 'unity4_out', part: 'jack_thonkiconn_hex', xMm: 82.10, yMm: 113.25, role: 'cv_out' },
      { id: 'eoc_out', part: 'jack_thonkiconn_hex', xMm: 94.15, yMm: 113.25, label: 'EOC', role: 'gate_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  3. MUTABLE INSTRUMENTS — PLAITS (12 HP = 60.66 x 128.5 mm)              */
  /* ------------------------------------------------------------------------ */
  {
    id: 'mutable-instruments-plaits',
    manufacturer: 'Mutable Instruments',
    name: 'Plaits',
    hp: 12,
    unitHeight: '3U',
    depthMm: 25,
    power: { plus12V_mA: 50, minus12V_mA: 5, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/mutable-instruments-plaits.jpg',
    functions: ['Oscillator', 'Macro Voice', 'Percussion', 'FM', 'Wavetable'],
    msrpUsd: 259,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'mutable-instruments-plaits-spec',
      sourceUrl: 'https://github.com/pichenettes/eurorack/tree/master/plaits',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top Model Select Buttons (official AudibleInstruments mm2px coordinates)
      {
        id: 'model_btn_1',
        part: 'button_tactile',
        xMm: 25.93,
        yMm: 17.23,
        role: 'control',
        params: { scale: 0.65, color: '#1b1d22', accentColor: '#1b1d22', illuminated: false, value: 0 },
      },
      {
        id: 'model_btn_2',
        part: 'button_tactile',
        xMm: 34.83,
        yMm: 17.23,
        role: 'control',
        params: { scale: 0.65, color: '#1b1d22', accentColor: '#1b1d22', illuminated: false, value: 0 },
      },
      // 8-LED vertical model indicator ladder (x = 30.29mm, 5.39mm pitch)
      { id: 'm_led_1', part: 'led_3mm', xMm: 30.29, yMm: 24.78, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.9 } },
      { id: 'm_led_2', part: 'led_3mm', xMm: 30.29, yMm: 30.17, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_3', part: 'led_3mm', xMm: 30.29, yMm: 35.56, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_4', part: 'led_3mm', xMm: 30.29, yMm: 40.96, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_5', part: 'led_3mm', xMm: 30.29, yMm: 46.35, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_6', part: 'led_3mm', xMm: 30.29, yMm: 51.74, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_7', part: 'led_3mm', xMm: 30.29, yMm: 57.13, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },
      { id: 'm_led_8', part: 'led_3mm', xMm: 30.29, yMm: 62.52, role: 'indicator', params: { scale: 0.72, color: '#22c55e', value: 0.08 } },

      // Main 4 Rogan Knobs (Frequency, Harmonics, Timbre, Morph — exact AudibleInstruments coordinates)
      { id: 'freq_knob', part: 'knob_rogan', xMm: 11.94, yMm: 28.95, label: 'Frequency', role: 'control', params: { scale: 1.08, value: 0.5 } },
      { id: 'harm_knob', part: 'knob_rogan', xMm: 48.11, yMm: 28.95, label: 'Harmonics', role: 'control', params: { scale: 1.08, value: 0.5 } },
      { id: 'timbre_knob', part: 'knob_rogan', xMm: 10.76, yMm: 56.29, label: 'Timbre', role: 'control', params: { scale: 0.85, value: 0.5 } },
      { id: 'morph_knob', part: 'knob_rogan', xMm: 49.44, yMm: 56.29, label: 'Morph', role: 'control', params: { scale: 0.85, value: 0.5 } },

      // 3 Attenuverter Mini Trimpots (Timbre, FM, Morph)
      { id: 'timbre_att', part: 'knob_trimpot', xMm: 10.91, yMm: 80.51, label: 'Timbre', role: 'control', params: { value: 0.5 } },
      { id: 'fm_att', part: 'knob_trimpot', xMm: 30.25, yMm: 80.51, label: 'FM', role: 'control', params: { value: 0.5 } },
      { id: 'morph_att', part: 'knob_trimpot', xMm: 49.59, yMm: 80.51, label: 'Morph', role: 'control', params: { value: 0.5 } },

      // Bottom 2 rows of 5 Smooth Round Slotted Jacks (exact AudibleInstruments mm coordinates)
      { id: 'model_in', part: 'jack_thonkiconn_slotted', xMm: 7.33, yMm: 96.35, label: 'Model', role: 'cv_in' },
      { id: 'timbre_in', part: 'jack_thonkiconn_slotted', xMm: 18.77, yMm: 96.35, label: 'Timbre', role: 'cv_in' },
      { id: 'fm_in', part: 'jack_thonkiconn_slotted', xMm: 30.22, yMm: 96.35, label: 'FM', role: 'cv_in' },
      { id: 'morph_in', part: 'jack_thonkiconn_slotted', xMm: 41.67, yMm: 96.35, label: 'Morph', role: 'cv_in' },
      { id: 'harmo_in', part: 'jack_thonkiconn_slotted', xMm: 53.11, yMm: 96.35, label: 'Harmo', role: 'cv_in' },

      { id: 'trig_in', part: 'jack_thonkiconn_slotted', xMm: 7.33, yMm: 110.93, label: 'Trig', role: 'gate_in' },
      { id: 'level_in', part: 'jack_thonkiconn_slotted', xMm: 18.77, yMm: 110.93, label: 'Level', role: 'cv_in' },
      { id: 'voct_in', part: 'jack_thonkiconn_slotted', xMm: 30.22, yMm: 110.93, label: 'V/Oct', role: 'cv_in' },
      { id: 'main_out', part: 'jack_thonkiconn_slotted', xMm: 41.67, yMm: 110.93, label: 'Out', role: 'audio_out' },
      { id: 'aux_out', part: 'jack_thonkiconn_slotted', xMm: 53.11, yMm: 110.93, label: 'Aux', role: 'audio_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  4. MAKE NOISE — QPAS (18 HP = 91.14 x 128.5 mm)                         */
  /* ------------------------------------------------------------------------ */
  {
    id: 'make-noise-qpas',
    manufacturer: 'Make Noise',
    name: 'QPAS',
    hp: 18,
    unitHeight: '3U',
    depthMm: 30,
    power: { plus12V_mA: 166, minus12V_mA: 190, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'black_anodized',
    panelImageUrl: '/reference-images/modules/make-noise-qpas.webp',
    functions: ['Stereo Filter', 'Quad Peak Filter', 'Resonator'],
    msrpUsd: 379,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'phase1-benchmark-pixel-calibrated',
      sourceUrl: 'https://www.makenoisemusic.com/modules/qpas/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top-left Audio & Level CV Inputs (exact pixel centroids)
      { id: 'l_in', part: 'jack_thonkiconn_hex', xMm: 7.22, yMm: 16.45, label: 'L In', role: 'audio_in' },
      { id: 'r_in', part: 'jack_thonkiconn_hex', xMm: 20.25, yMm: 16.30, label: 'R In', role: 'audio_in' },
      { id: 'level_cv', part: 'jack_thonkiconn_hex', xMm: 7.48, yMm: 37.73, label: 'Lvl CV', role: 'cv_in' },

      // Top-right 2x4 Stereo Filter Outputs (LP, BP, HP, SP x L/R — exact pixel centroids)
      { id: 'lp_l', part: 'jack_thonkiconn_hex', xMm: 70.14, yMm: 16.09, label: 'LP L', role: 'audio_out' },
      { id: 'lp_r', part: 'jack_thonkiconn_hex', xMm: 83.49, yMm: 15.92, label: 'LP R', role: 'audio_out' },
      { id: 'bp_l', part: 'jack_thonkiconn_hex', xMm: 70.08, yMm: 29.37, label: 'BP L', role: 'audio_out' },
      { id: 'bp_r', part: 'jack_thonkiconn_hex', xMm: 83.57, yMm: 29.12, label: 'BP R', role: 'audio_out' },
      { id: 'hp_l', part: 'jack_thonkiconn_hex', xMm: 70.12, yMm: 42.35, label: 'HP L', role: 'audio_out' },
      { id: 'hp_r', part: 'jack_thonkiconn_hex', xMm: 83.28, yMm: 42.29, label: 'HP R', role: 'audio_out' },
      { id: 'sp_l', part: 'jack_thonkiconn_hex', xMm: 70.12, yMm: 55.60, label: 'SP L', role: 'audio_out' },
      { id: 'sp_r', part: 'jack_thonkiconn_hex', xMm: 83.28, yMm: 55.43, label: 'SP R', role: 'audio_out' },

      // Wide Low-Profile Central FREQ Rogan Knob (dedicated knob_rogan_large: 22.8mm wide x 13.8mm low-profile!)
      { id: 'freq_main', part: 'knob_rogan_large', xMm: 36.08, yMm: 44.81, label: 'Freq', role: 'control', params: { scale: 1.0, value: 0.16 } },
      { id: 'level_knob', part: 'knob_rogan', xMm: 10.20, yMm: 54.71, label: 'Level', role: 'control', params: { scale: 0.80, value: 0.15 } },

      // Middle-Lower Row Knobs (Radiate-L, Freq1 Att, Q, Radiate-R — exact pixel centroids)
      { id: 'rad_l', part: 'knob_rogan', xMm: 9.80, yMm: 76.43, label: 'Rad L', role: 'control', params: { scale: 0.88, value: 0.16 } },
      { id: 'freq1_att', part: 'knob_rogan', xMm: 35.89, yMm: 83.14, label: 'Freq 1', role: 'control', params: { scale: 0.78, value: 0.5 } },
      { id: 'q_knob', part: 'knob_rogan', xMm: 56.24, yMm: 76.30, label: 'Q', role: 'control', params: { scale: 0.88, value: 0.16 } },
      { id: 'rad_r', part: 'knob_rogan', xMm: 80.72, yMm: 76.25, label: 'Rad R', role: 'control', params: { scale: 0.88, value: 0.16 } },

      // Lower Attenuverter Row Knobs (Radiate-L Att, Q Att, Radiate-R Att — exact pixel centroids)
      { id: 'rad_l_att', part: 'knob_rogan', xMm: 9.70, yMm: 97.45, role: 'control', params: { scale: 0.76, value: 0.5 } },
      { id: 'q_att', part: 'knob_rogan', xMm: 56.57, yMm: 97.17, role: 'control', params: { scale: 0.76, value: 0.5 } },
      { id: 'rad_r_att', part: 'knob_rogan', xMm: 81.10, yMm: 96.71, role: 'control', params: { scale: 0.76, value: 0.5 } },

      // Bottom CV & Smile-Pass Jacks (exact pixel centroids)
      { id: 'freq1_in', part: 'jack_thonkiconn_hex', xMm: 36.52, yMm: 101.28, label: 'Freq 1', role: 'cv_in' },
      { id: 'rad_l_cv', part: 'jack_thonkiconn_hex', xMm: 7.86, yMm: 114.14, role: 'cv_in' },
      { id: 'smile_l', part: 'jack_thonkiconn_hex', xMm: 21.05, yMm: 114.25, label: '!!ii L', role: 'gate_in' },
      { id: 'freq2_in', part: 'jack_thonkiconn_hex', xMm: 36.23, yMm: 114.25, label: 'Freq 2', role: 'cv_in' },
      { id: 'q_cv', part: 'jack_thonkiconn_hex', xMm: 53.80, yMm: 114.10, label: 'Q CV', role: 'cv_in' },
      { id: 'smile_r', part: 'jack_thonkiconn_hex', xMm: 69.63, yMm: 114.19, label: '!!ii R', role: 'gate_in' },
      { id: 'rad_r_cv', part: 'jack_thonkiconn_hex', xMm: 82.96, yMm: 113.93, role: 'cv_in' },
    ],
  },
];
