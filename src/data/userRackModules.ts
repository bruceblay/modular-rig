import type { ModuleSpec } from '../schema/module.ts';

/**
 * User's personal Arturia RackBrute 6U expansion modules — each modeled & verified
 * in isolation from orthographic manufacturer reference photos + Blender CAD bricks.
 */
export const USER_RACK_MODULES: ModuleSpec[] = [
  /* ------------------------------------------------------------------------ */
  /*  1. ERICA SYNTHS — SAMPLE DRUM (14 HP = 70.82 x 128.5 mm)                */
  /* ------------------------------------------------------------------------ */
  {
    id: 'erica-synths-sample-drum',
    manufacturer: 'Erica Synths',
    name: 'Sample Drum',
    hp: 14,
    unitHeight: '3U',
    depthMm: 30,
    power: { plus12V_mA: 65, minus12V_mA: 2, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'black_anodized',
    panelImageUrl: '/reference-images/modules/erica-synths-sample-drum.png',
    functions: ['Sampler', 'Drum Voice', 'Granular', 'SD Playback'],
    msrpUsd: 349,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'erica-synths-official-photo-calibrated',
      sourceUrl: 'https://www.ericasynths.lv/shop/eurorack-modules/by-series/drum-series/sample-drum/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Translucent frosted white trigger / shift pushbuttons (left of OLED)
      {
        id: 'btn_trg1',
        part: 'button_tactile',
        xMm: 7.35,
        yMm: 22.8,
        label: 'TRG1',
        role: 'control',
        params: { scale: 0.78, color: '#dfe4ec', accentColor: '#ffffff', illuminated: true, value: 0.18 },
      },
      {
        id: 'btn_trg2',
        part: 'button_tactile',
        xMm: 7.50,
        yMm: 37.8,
        label: 'TRG2',
        role: 'control',
        params: { scale: 0.78, color: '#dfe4ec', accentColor: '#ffffff', illuminated: true, value: 0.12 },
      },
      // Flush Monochrome White OLED Display (drum waveform + SAMPLE/MODE/TUNE/START/LOOP/END)
      {
        id: 'oled_sample',
        part: 'oled_screen',
        xMm: 35.4,
        yMm: 26.8,
        role: 'indicator',
        params: {
          screenWidthMm: 36.4,
          screenHeightMm: 19.2,
          accentColor: '#eef6ff',
          displayText: '56 AME',
          screenStyle: 'sample_drum',
          flushBezel: true,
        },
      },
      // Vertical microSD Card Slot (top-right)
      {
        id: 'sd_slot',
        part: 'sd_card_slot',
        xMm: 65.1,
        yMm: 23.2,
        label: 'SD',
        role: 'hardware',
        params: { finish: 'black', scale: 0.96 },
      },
      // A/B Channel Sub-Mini Chrome Toggle Switch
      {
        id: 'tog_ab',
        part: 'switch_toggle_mini',
        xMm: 65.2,
        yMm: 36.8,
        label: 'A/B',
        role: 'control',
        params: { finish: 'silver', positions: 2, value: 1, scale: 0.94 },
      },
      // 6 Endless Silver-Capped Erica Rotary Encoders (A/DATA, B, C / D/BACK, E, F)
      { id: 'enc_a', part: 'knob_encoder_cap', xMm: 12.48, yMm: 52.3, label: 'A/DATA', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      { id: 'enc_b', part: 'knob_encoder_cap', xMm: 35.72, yMm: 52.2, label: 'B', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      { id: 'enc_c', part: 'knob_encoder_cap', xMm: 59.10, yMm: 52.3, label: 'C', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      { id: 'enc_d', part: 'knob_encoder_cap', xMm: 12.45, yMm: 75.3, label: 'D/BACK', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      { id: 'enc_e', part: 'knob_encoder_cap', xMm: 35.74, yMm: 75.4, label: 'E', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      { id: 'enc_f', part: 'knob_encoder_cap', xMm: 59.18, yMm: 75.4, label: 'F', role: 'control', params: { scale: 0.96, color: '#16181e', accentColor: '#cfd5de', value: 0.5 } },
      // Bottom 2 rows of 5 Silver Hex-Nut Jacks (Channel A & Channel B)
      { id: 'trig_a', part: 'jack_thonkiconn_hex', xMm: 9.1, yMm: 97.2, label: 'TRIG A', role: 'gate_in' },
      { id: 'cv1_a', part: 'jack_thonkiconn_hex', xMm: 22.2, yMm: 97.1, label: 'CV1', role: 'cv_in' },
      { id: 'cv2_a', part: 'jack_thonkiconn_hex', xMm: 35.6, yMm: 97.0, label: 'CV2', role: 'cv_in' },
      { id: 'cv3_a', part: 'jack_thonkiconn_hex', xMm: 48.8, yMm: 97.1, label: 'CV3', role: 'cv_in' },
      { id: 'out_a', part: 'jack_thonkiconn_hex', xMm: 61.5, yMm: 97.3, label: 'OUT A', role: 'audio_out' },

      { id: 'trig_b', part: 'jack_thonkiconn_hex', xMm: 9.3, yMm: 109.4, label: 'TRIG B', role: 'gate_in' },
      { id: 'cv1_b', part: 'jack_thonkiconn_hex', xMm: 22.0, yMm: 109.5, label: 'CV1', role: 'cv_in' },
      { id: 'cv2_b', part: 'jack_thonkiconn_hex', xMm: 35.6, yMm: 109.4, label: 'CV2', role: 'cv_in' },
      { id: 'cv3_b', part: 'jack_thonkiconn_hex', xMm: 48.3, yMm: 109.5, label: 'CV3', role: 'cv_in' },
      { id: 'out_b', part: 'jack_thonkiconn_hex', xMm: 61.3, yMm: 109.2, label: 'OUT B', role: 'audio_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  2. DIVKID / INSTRUO — OCHD (4 HP = 20.02 x 128.5 mm)                    */
  /* ------------------------------------------------------------------------ */
  {
    id: 'divkid-instruo-ochd',
    manufacturer: 'DivKid / Instruō',
    name: 'øchd',
    hp: 4,
    unitHeight: '3U',
    depthMm: 32,
    power: { plus12V_mA: 80, minus12V_mA: 80, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'pcb_black_gold',
    panelImageUrl: '/reference-images/modules/divkid-instruo-ochd.png',
    mountingSlots: '2_left',
    screwFinish: 'silver',
    functions: ['LFO', 'Octal Analog LFO', 'Modulator'],
    msrpUsd: 179,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'instruo-official-photo-calibrated',
      sourceUrl: 'https://www.instruomodular.com/product/ochd/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Master Global RATE knob (black skirted knob with crisp white cap)
      {
        id: 'rate_knob',
        part: 'knob_rogan',
        xMm: 10.0,
        yMm: 17.4,
        label: 'RATE',
        role: 'control',
        params: { scale: 0.96, color: '#14161a', accentColor: '#f5f6f8', value: 0.5 },
      },
      // CV Attenuverter mini trimpot + Gold CV Input jack
      {
        id: 'cv_att',
        part: 'knob_trimpot',
        xMm: 4.8,
        yMm: 39.8,
        label: '-/+',
        role: 'control',
        params: { scale: 0.92, color: '#16181e', accentColor: '#f5f6f8', value: 0.5 },
      },
      {
        id: 'cv_in',
        part: 'jack_thonkiconn_slotted',
        xMm: 15.0,
        yMm: 32.8,
        label: 'CV',
        role: 'cv_in',
        params: { finish: 'gold' },
      },
      // 8 staggered Analog Triangle LFO Outputs (smooth gold round nuts) + 8 bipolar amber/mint LEDs
      { id: 'led_1', part: 'led_3mm', xMm: 5.1, yMm: 50.4, role: 'indicator', params: { scale: 0.85, color: '#f59e0b', value: 0.82 } },
      { id: 'lfo_1', part: 'jack_thonkiconn_slotted', xMm: 15.0, yMm: 50.4, label: '1', role: 'cv_out', params: { finish: 'gold' } },

      { id: 'lfo_2', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 59.4, label: '2', role: 'cv_out', params: { finish: 'gold' } },
      { id: 'led_2', part: 'led_3mm', xMm: 14.85, yMm: 59.4, role: 'indicator', params: { scale: 0.85, color: '#f59e0b', value: 0.65 } },

      { id: 'led_3', part: 'led_3mm', xMm: 5.1, yMm: 68.3, role: 'indicator', params: { scale: 0.85, color: '#a7f3d0', value: 0.88 } },
      { id: 'lfo_3', part: 'jack_thonkiconn_slotted', xMm: 15.0, yMm: 68.3, label: '3', role: 'cv_out', params: { finish: 'gold' } },

      { id: 'lfo_4', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 77.2, label: '4', role: 'cv_out', params: { finish: 'gold' } },
      { id: 'led_4', part: 'led_3mm', xMm: 14.85, yMm: 77.2, role: 'indicator', params: { scale: 0.85, color: '#a7f3d0', value: 0.9 } },

      { id: 'led_5', part: 'led_3mm', xMm: 5.1, yMm: 86.2, role: 'indicator', params: { scale: 0.85, color: '#f59e0b', value: 0.72 } },
      { id: 'lfo_5', part: 'jack_thonkiconn_slotted', xMm: 15.0, yMm: 86.2, label: '5', role: 'cv_out', params: { finish: 'gold' } },

      { id: 'lfo_6', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 95.3, label: '6', role: 'cv_out', params: { finish: 'gold' } },
      { id: 'led_6', part: 'led_3mm', xMm: 14.85, yMm: 95.3, role: 'indicator', params: { scale: 0.85, color: '#f59e0b', value: 0.8 } },

      { id: 'led_7', part: 'led_3mm', xMm: 5.1, yMm: 104.2, role: 'indicator', params: { scale: 0.85, color: '#fef08a', value: 0.95 } },
      { id: 'lfo_7', part: 'jack_thonkiconn_slotted', xMm: 15.0, yMm: 104.2, label: '7', role: 'cv_out', params: { finish: 'gold' } },

      { id: 'lfo_8', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 113.2, label: '8', role: 'cv_out', params: { finish: 'gold' } },
      { id: 'led_8', part: 'led_3mm', xMm: 14.85, yMm: 113.2, role: 'indicator', params: { scale: 0.85, color: '#f59e0b', value: 0.68 } },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  3. DOEPFER — A-138s MINI STEREO MIXER (8 HP = 40.34 x 128.5 mm)         */
  /* ------------------------------------------------------------------------ */
  {
    id: 'doepfer-a138s',
    manufacturer: 'Doepfer',
    name: 'A-138s Mini Stereo Mixer',
    hp: 8,
    unitHeight: '3U',
    depthMm: 30,
    power: { plus12V_mA: 10, minus12V_mA: 10, plus5V_mA: 0, headerPins: 16 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/doepfer-a138s.jpg',
    mountingSlots: '2_left',
    screwFinish: 'silver',
    functions: ['Stereo Mixer', 'Panning', '4-Channel Mixer'],
    msrpUsd: 95,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'doepfer-official-hr-photo-calibrated',
      sourceUrl: 'https://doepfer.de/a138s.htm',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // 4 Channels x (Level, Pan) classic Doepfer A-100 vintage grey pointer knobs (20.32mm vertical pitch)
      { id: 'lvl_1', part: 'knob_doepfer', xMm: 10.9, yMm: 20.0, label: 'Level 1', role: 'control', params: { scale: 0.9, value: 0.08 } },
      { id: 'pan_1', part: 'knob_doepfer', xMm: 30.6, yMm: 20.0, label: 'Pan 1', role: 'control', params: { scale: 0.9, value: 0.5 } },

      { id: 'lvl_2', part: 'knob_doepfer', xMm: 10.9, yMm: 40.3, label: 'Level 2', role: 'control', params: { scale: 0.9, value: 0.08 } },
      { id: 'pan_2', part: 'knob_doepfer', xMm: 30.6, yMm: 40.3, label: 'Pan 2', role: 'control', params: { scale: 0.9, value: 0.5 } },

      { id: 'lvl_3', part: 'knob_doepfer', xMm: 10.9, yMm: 60.6, label: 'Level 3', role: 'control', params: { scale: 0.9, value: 0.08 } },
      { id: 'pan_3', part: 'knob_doepfer', xMm: 30.6, yMm: 60.6, label: 'Pan 3', role: 'control', params: { scale: 0.9, value: 0.5 } },

      { id: 'lvl_4', part: 'knob_doepfer', xMm: 10.9, yMm: 81.0, label: 'Level 4', role: 'control', params: { scale: 0.9, value: 0.08 } },
      { id: 'pan_4', part: 'knob_doepfer', xMm: 30.6, yMm: 81.0, label: 'Pan 4', role: 'control', params: { scale: 0.9, value: 0.5 } },

      // Bottom 2x3 Stereo Mixer Jacks (smooth round slotted chrome nuts, 12.7mm Doepfer pitch)
      { id: 'in_1', part: 'jack_thonkiconn_slotted', xMm: 7.7, yMm: 98.4, label: 'IN 1', role: 'audio_in' },
      { id: 'in_2', part: 'jack_thonkiconn_slotted', xMm: 20.4, yMm: 98.4, label: 'IN 2', role: 'audio_in' },
      { id: 'out_l', part: 'jack_thonkiconn_slotted', xMm: 33.1, yMm: 98.4, label: 'OUT L', role: 'audio_out' },

      { id: 'in_3', part: 'jack_thonkiconn_slotted', xMm: 7.7, yMm: 111.1, label: 'IN 3', role: 'audio_in' },
      { id: 'in_4', part: 'jack_thonkiconn_slotted', xMm: 20.4, yMm: 111.1, label: 'IN 4', role: 'audio_in' },
      { id: 'out_r', part: 'jack_thonkiconn_slotted', xMm: 33.1, yMm: 111.1, label: 'OUT R', role: 'audio_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  4. HAPPY NERDING — FX AID (4 HP = 20.02 x 128.5 mm)                     */
  /* ------------------------------------------------------------------------ */
  {
    id: 'happy-nerding-fx-aid',
    manufacturer: 'Happy Nerding',
    name: 'FX AID',
    hp: 4,
    unitHeight: '3U',
    depthMm: 45,
    power: { plus12V_mA: 80, minus12V_mA: 30, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/happy-nerding-fx-aid.jpg',
    mountingSlots: '2_left',
    screwFinish: 'silver',
    functions: ['Multi-FX', 'Reverb', 'Delay', 'Stereo DSP'],
    msrpUsd: 215,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'happy-nerding-official-photo-calibrated',
      sourceUrl: 'https://happynerding.com/category/fx-aid/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // 4 staggered Davies 1900h Clone Knobs (1, 2, 3, D/W)
      { id: 'ctrl_1', part: 'knob_davies_1900h', xMm: 7.5, yMm: 14.8, label: '1', role: 'control', params: { scale: 0.96, color: '#181a20', accentColor: '#f5f6f8', value: 0.5 } },
      { id: 'ctrl_2', part: 'knob_davies_1900h', xMm: 12.8, yMm: 30.2, label: '2', role: 'control', params: { scale: 0.96, color: '#181a20', accentColor: '#f5f6f8', value: 0.5 } },
      { id: 'ctrl_3', part: 'knob_davies_1900h', xMm: 7.5, yMm: 45.8, label: '3', role: 'control', params: { scale: 0.96, color: '#181a20', accentColor: '#f5f6f8', value: 0.5 } },
      { id: 'ctrl_dw', part: 'knob_davies_1900h', xMm: 12.8, yMm: 61.2, label: 'D/W', role: 'control', params: { scale: 0.96, color: '#181a20', accentColor: '#f5f6f8', value: 0.85 } },

      // 8 tiny bank/effect status LEDs (top 4 + bottom 4)
      { id: 'led_b1', part: 'led_3mm', xMm: 2.4, yMm: 68.9, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.9 } },
      { id: 'led_b2', part: 'led_3mm', xMm: 7.5, yMm: 68.9, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },
      { id: 'led_b3', part: 'led_3mm', xMm: 12.6, yMm: 68.9, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },
      { id: 'led_b4', part: 'led_3mm', xMm: 17.7, yMm: 68.9, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },

      { id: 'led_e1', part: 'led_3mm', xMm: 2.4, yMm: 77.25, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },
      { id: 'led_e2', part: 'led_3mm', xMm: 7.5, yMm: 77.25, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.85 } },
      { id: 'led_e3', part: 'led_3mm', xMm: 12.6, yMm: 77.25, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },
      { id: 'led_e4', part: 'led_3mm', xMm: 17.7, yMm: 77.25, role: 'indicator', params: { scale: 0.56, color: '#22c55e', value: 0.15 } },

      // 2 small black round bank/effect select buttons (< and >)
      { id: 'btn_prev', part: 'button_round_cap', xMm: 5.1, yMm: 73.3, label: '<', role: 'control', params: { scale: 0.42, color: '#181a20', accentColor: '#181a20', illuminated: false, value: 0 } },
      { id: 'btn_next', part: 'button_round_cap', xMm: 15.1, yMm: 73.3, label: '>', role: 'control', params: { scale: 0.42, color: '#181a20', accentColor: '#181a20', illuminated: false, value: 0 } },

      // 6 Smooth Slotted Silver Jacks (CV, D/W / L In, L Out / R In, R Out)
      { id: 'cv_in', part: 'jack_thonkiconn_slotted', xMm: 5.0, yMm: 86.8, label: 'CV', role: 'cv_in' },
      { id: 'dw_cv', part: 'jack_thonkiconn_slotted', xMm: 15.2, yMm: 86.8, label: 'D/W', role: 'cv_in' },
      { id: 'in_l', part: 'jack_thonkiconn_slotted', xMm: 5.0, yMm: 98.7, label: 'L In', role: 'audio_in' },
      { id: 'out_l', part: 'jack_thonkiconn_slotted', xMm: 15.2, yMm: 98.7, label: 'L Out', role: 'audio_out' },
      { id: 'in_r', part: 'jack_thonkiconn_slotted', xMm: 5.0, yMm: 111.1, label: 'R In', role: 'audio_in' },
      { id: 'out_r', part: 'jack_thonkiconn_slotted', xMm: 15.2, yMm: 111.1, label: 'R Out', role: 'audio_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /*  5. MUTABLE INSTRUMENTS — BEADS (14 HP = 70.82 x 128.5 mm)               */
  /* ------------------------------------------------------------------------ */
  {
    id: 'mutable-instruments-beads',
    manufacturer: 'Mutable Instruments',
    name: 'Beads',
    hp: 14,
    unitHeight: '3U',
    depthMm: 25,
    power: { plus12V_mA: 100, minus12V_mA: 10, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/mutable-instruments-beads.jpg',
    screwFinish: 'silver',
    functions: ['Granular', 'Texture Synthesizer', 'Delay', 'Reverb'],
    msrpUsd: 379,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'mutable-instruments-official-photo-calibrated',
      sourceUrl: 'https://pichenettes.github.io/mutable-instruments-documentation/modules/beads/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top FREEZE & SEED translucent frosted white illuminated pushbuttons
      { id: 'btn_freeze', part: 'button_round_cap', xMm: 8.7, yMm: 17.5, label: 'FREEZE', role: 'control', params: { scale: 0.78, color: '#eaedf2', accentColor: '#38bdf8', illuminated: true, value: 0.12 } },
      { id: 'btn_seed', part: 'button_round_cap', xMm: 62.1, yMm: 17.5, label: 'SEED', role: 'control', params: { scale: 0.78, color: '#eaedf2', accentColor: '#f59e0b', illuminated: true, value: 0.12 } },

      // Top 3 Large Rogan Knobs (DENSITY, TIME, PITCH)
      { id: 'density', part: 'knob_rogan', xMm: 35.4, yMm: 24.5, label: 'DENSITY', role: 'control', params: { scale: 1.12, value: 0.5 } },
      { id: 'time', part: 'knob_rogan', xMm: 11.8, yMm: 37.8, label: 'TIME', role: 'control', params: { scale: 1.12, value: 0.5 } },
      { id: 'pitch', part: 'knob_rogan', xMm: 59.0, yMm: 37.8, label: 'PITCH', role: 'control', params: { scale: 1.12, value: 0.5 } },

      // Audio Quality LED & Button
      { id: 'led_qual', part: 'led_3mm', xMm: 29.2, yMm: 44.8, role: 'indicator', params: { scale: 0.72, color: '#38bdf8', value: 0.85 } },
      { id: 'btn_qual', part: 'button_round_cap', xMm: 35.4, yMm: 44.8, role: 'control', params: { scale: 0.44, color: '#1b1d22', accentColor: '#1b1d22', illuminated: false, value: 0 } },

      // Mid 2 Medium Rogan Knobs (SIZE, SHAPE)
      { id: 'size', part: 'knob_rogan', xMm: 24.2, yMm: 60.5, label: 'SIZE', role: 'control', params: { scale: 0.9, value: 0.5 } },
      { id: 'shape', part: 'knob_rogan', xMm: 46.8, yMm: 60.5, label: 'SHAPE', role: 'control', params: { scale: 0.9, value: 0.5 } },

      // 3 Side Parameter Mini Trimpots (Feedback, Dry/Wet, Reverb) + their status LEDs
      { id: 'att_fb', part: 'knob_trimpot', xMm: 6.8, yMm: 60.0, role: 'control', params: { value: 0.5 } },
      { id: 'led_fb', part: 'led_3mm', xMm: 6.8, yMm: 69.2, role: 'indicator', params: { scale: 0.65, color: '#22d3ee', value: 0.85 } },

      { id: 'att_dw', part: 'knob_trimpot', xMm: 64.0, yMm: 60.0, role: 'control', params: { value: 0.5 } },
      { id: 'led_dw', part: 'led_3mm', xMm: 64.0, yMm: 69.2, role: 'indicator', params: { scale: 0.65, color: '#fb923c', value: 0.85 } },

      { id: 'att_rev', part: 'knob_trimpot', xMm: 64.0, yMm: 76.2, role: 'control', params: { value: 0.5 } },
      { id: 'led_rev', part: 'led_3mm', xMm: 64.0, yMm: 85.4, role: 'indicator', params: { scale: 0.65, color: '#ec4899', value: 0.85 } },

      // Left Attenurandomizer Assign Button + 4 Bottom Attenurandomizer Trimpots
      { id: 'btn_att_mode', part: 'button_round_cap', xMm: 6.8, yMm: 76.5, role: 'control', params: { scale: 0.44, color: '#1b1d22', accentColor: '#1b1d22', illuminated: false, value: 0 } },
      { id: 'att_1', part: 'knob_trimpot', xMm: 18.2, yMm: 80.2, role: 'control', params: { value: 0.5 } },
      { id: 'att_2', part: 'knob_trimpot', xMm: 29.7, yMm: 80.2, role: 'control', params: { value: 0.5 } },
      { id: 'att_3', part: 'knob_trimpot', xMm: 41.1, yMm: 80.2, role: 'control', params: { value: 0.5 } },
      { id: 'att_4', part: 'knob_trimpot', xMm: 52.6, yMm: 80.2, role: 'control', params: { value: 0.5 } },

      // Input Level LED between IN L and IN R
      { id: 'led_in', part: 'led_3mm', xMm: 12.5, yMm: 104.2, role: 'indicator', params: { scale: 0.65, color: '#86efac', value: 0.78 } },

      // Bottom 2 rows of 6 Smooth Round Slotted Silver Jacks (Mutable Beads hardware revision)
      { id: 'cv_1', part: 'jack_thonkiconn_slotted', xMm: 6.8, yMm: 96.4, role: 'cv_in' },
      { id: 'cv_time', part: 'jack_thonkiconn_slotted', xMm: 18.2, yMm: 96.4, role: 'cv_in' },
      { id: 'cv_size', part: 'jack_thonkiconn_slotted', xMm: 29.7, yMm: 96.4, role: 'cv_in' },
      { id: 'cv_shape', part: 'jack_thonkiconn_slotted', xMm: 41.1, yMm: 96.4, role: 'cv_in' },
      { id: 'cv_pitch', part: 'jack_thonkiconn_slotted', xMm: 52.6, yMm: 96.4, role: 'cv_in' },
      { id: 'cv_dens', part: 'jack_thonkiconn_slotted', xMm: 64.0, yMm: 96.4, label: 'DENSITY', role: 'cv_in' },

      { id: 'in_l', part: 'jack_thonkiconn_slotted', xMm: 6.8, yMm: 110.8, label: 'IN L', role: 'audio_in' },
      { id: 'in_r', part: 'jack_thonkiconn_slotted', xMm: 18.2, yMm: 110.8, label: 'IN R', role: 'audio_in' },
      { id: 'freeze_in', part: 'jack_thonkiconn_slotted', xMm: 29.7, yMm: 110.8, label: 'FREEZE', role: 'gate_in' },
      { id: 'seed_in', part: 'jack_thonkiconn_slotted', xMm: 41.1, yMm: 110.8, label: 'SEED', role: 'gate_in' },
      { id: 'out_l', part: 'jack_thonkiconn_slotted', xMm: 52.6, yMm: 110.8, label: 'L', role: 'audio_out' },
      { id: 'out_r', part: 'jack_thonkiconn_slotted', xMm: 64.0, yMm: 110.8, label: 'R', role: 'audio_out' },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /* 6. MUTABLE INSTRUMENTS — EARS (4 HP)                                     */
  /* ------------------------------------------------------------------------ */
  {
    id: 'mutable-instruments-ears',
    manufacturer: 'Mutable Instruments',
    name: 'Ears',
    hp: 4,
    unitHeight: '3U',
    depthMm: 25,
    power: { plus12V_mA: 5, minus12V_mA: 5, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'pcb_black_gold',
    panelImageUrl: '/reference-images/modules/mutable-instruments-ears.jpg',
    mountingSlots: '2_left',
    screwFinish: 'silver',
    functions: ['Contact Microphone', 'Envelope Follower', 'Gate Extractor', 'Preamp'],
    msrpUsd: 139,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'mutable-instruments-official-photo-calibrated',
      sourceUrl: 'https://pichenettes.github.io/mutable-instruments-documentation/modules/ears/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top 2x2 Smooth Slotted Silver Jacks (IN, OUT, ENV, GATE)
      { id: 'in', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 23.6, label: 'IN', role: 'audio_in' },
      { id: 'out', part: 'jack_thonkiconn_slotted', xMm: 14.9, yMm: 23.6, label: 'OUT', role: 'audio_out' },
      { id: 'env', part: 'jack_thonkiconn_slotted', xMm: 5.1, yMm: 36.7, label: 'ENV', role: 'cv_out' },
      { id: 'gate', part: 'jack_thonkiconn_slotted', xMm: 15.0, yMm: 36.6, label: 'GATE', role: 'gate_out' },

      // Central Gain Rogan Knob
      { id: 'gain', part: 'knob_rogan', xMm: 10.0, yMm: 57.6, label: 'GAIN', role: 'control', params: { scale: 0.94, value: 0.5 } },

      // 3 Small Activity / Clip / Env / Gate LEDs above the gold contact mic touch plate
      { id: 'led_clip', part: 'led_3mm', xMm: 3.6, yMm: 70.4, role: 'indicator', params: { scale: 0.65, color: '#ef4444', value: 0.55 } },
      { id: 'led_env', part: 'led_3mm', xMm: 10.0, yMm: 70.4, role: 'indicator', params: { scale: 0.65, color: '#fbbf24', value: 0.85 } },
      { id: 'led_gate', part: 'led_3mm', xMm: 16.4, yMm: 70.4, role: 'indicator', params: { scale: 0.65, color: '#f97316', value: 0.78 } },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /* 7. DOEPFER — A-177-2 FOOT CONTROLLER II (4 HP)                           */
  /* ------------------------------------------------------------------------ */
  {
    id: 'doepfer-a177-2',
    manufacturer: 'Doepfer',
    name: 'A-177-2 Foot Controller II',
    hp: 4,
    unitHeight: '3U',
    depthMm: 45,
    power: { plus12V_mA: 0, minus12V_mA: 0, plus5V_mA: 0, headerPins: 10 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/doepfer-a177-2.jpg',
    mountingSlots: '2_left',
    screwFinish: 'silver',
    functions: ['Foot Controller', 'Expression Pedal Interface', 'Footswitch', 'Passive Utility'],
    msrpUsd: 70,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'doepfer-official-photo-calibrated',
      sourceUrl: 'https://doepfer.de/a1772.htm',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Foot Controller 1/4" TRS Input + 2 CV 3.5mm Hex Outputs
      { id: 'foot_contr', part: 'jack_quarter_inch', xMm: 11.2, yMm: 23.3, label: 'Foot Contr.', role: 'cv_in', params: { finish: 'black', scale: 1.04 } },
      { id: 'cv_out_1', part: 'jack_thonkiconn_hex', xMm: 8.7, yMm: 43.5, role: 'cv_out', params: { finish: 'silver' } },
      { id: 'cv_out_2', part: 'jack_thonkiconn_hex', xMm: 8.5, yMm: 57.4, role: 'cv_out', params: { finish: 'silver' } },

      // Foot Switch 1/4" TRS Input + 2 Gate/Switch 3.5mm Hex Outputs
      { id: 'foot_switch', part: 'jack_quarter_inch', xMm: 11.2, yMm: 77.3, label: 'Foot Switch', role: 'gate_in', params: { finish: 'black', scale: 1.04 } },
      { id: 'sw_out_1', part: 'jack_thonkiconn_hex', xMm: 9.0, yMm: 97.3, role: 'gate_out', params: { finish: 'silver' } },
      { id: 'sw_out_2', part: 'jack_thonkiconn_hex', xMm: 8.8, yMm: 111.5, role: 'gate_out', params: { finish: 'silver' } },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /* 8. INTELLIJEL — MULTIGRAIN (20 HP)                                       */
  /* ------------------------------------------------------------------------ */
  {
    id: 'intellijel-multigrain',
    manufacturer: 'Intellijel',
    name: 'Multigrain',
    hp: 20,
    unitHeight: '3U',
    depthMm: 29,
    power: { plus12V_mA: 130, minus12V_mA: 13, plus5V_mA: 0, headerPins: 16 },
    panelFinish: 'aluminum',
    panelImageUrl: '/reference-images/modules/intellijel-multigrain.png',
    mountingSlots: '4_corners',
    screwFinish: 'silver',
    functions: ['Morphing Granular Sampler', '8-Scene MicroSD Sampler', 'Stereo Reverb'],
    msrpUsd: 599,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'intellijel-official-photo-calibrated',
      sourceUrl: 'https://intellijel.com/shop/eurorack/multigrain/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // Top Row 8 Smooth Round Slotted 3.5mm Jacks (Intellijel spanner nuts)
      { id: 'in_l', part: 'jack_thonkiconn_slotted', xMm: 6.7, yMm: 14.85, label: 'IN L', role: 'audio_in' },
      { id: 'in_r', part: 'jack_thonkiconn_slotted', xMm: 19.3, yMm: 14.85, label: 'IN R', role: 'audio_in' },
      { id: 'next', part: 'jack_thonkiconn_slotted', xMm: 31.8, yMm: 14.85, label: 'NEXT', role: 'gate_in' },
      { id: 'gate', part: 'jack_thonkiconn_slotted', xMm: 44.3, yMm: 14.85, label: 'GATE', role: 'gate_in' },
      { id: 'cv_a', part: 'jack_thonkiconn_slotted', xMm: 56.8, yMm: 14.85, label: 'A', role: 'gate_out' },
      { id: 'cv_b', part: 'jack_thonkiconn_slotted', xMm: 69.3, yMm: 14.85, label: 'B', role: 'gate_out' },
      { id: 'out_l', part: 'jack_thonkiconn_slotted', xMm: 82.3, yMm: 14.85, label: 'OUT L', role: 'audio_out' },
      { id: 'out_r', part: 'jack_thonkiconn_slotted', xMm: 94.8, yMm: 14.85, label: 'OUT R', role: 'audio_out' },

      // Second Row 6 Smooth Round Slotted 3.5mm Jacks + Horizontal microSD Slot + 3 Status LEDs
      { id: 'cv_x', part: 'jack_thonkiconn_slotted', xMm: 6.7, yMm: 28.05, label: 'X', role: 'cv_in' },
      { id: 'cv_y', part: 'jack_thonkiconn_slotted', xMm: 19.2, yMm: 28.05, label: 'Y', role: 'cv_in' },
      { id: 'cv_z', part: 'jack_thonkiconn_slotted', xMm: 31.8, yMm: 28.05, label: 'Z', role: 'cv_in' },
      { id: 'select', part: 'jack_thonkiconn_slotted', xMm: 44.4, yMm: 28.05, label: 'SELECT', role: 'cv_in' },
      { id: 'sd_slot', part: 'sd_card_slot', xMm: 63.4, yMm: 29.6, role: 'hardware', params: { finish: 'black', scale: 0.92, rotationDeg: 90 } },
      { id: 'led_sd_1', part: 'led_3mm', xMm: 56.8, yMm: 25.3, role: 'indicator', params: { scale: 0.65, color: '#38bdf8', value: 0.35 } },
      { id: 'led_sd_2', part: 'led_3mm', xMm: 63.4, yMm: 25.3, role: 'indicator', params: { scale: 0.55, color: '#e2e8f0', value: 0.25 } },
      { id: 'led_sd_3', part: 'led_3mm', xMm: 69.5, yMm: 25.3, role: 'indicator', params: { scale: 0.65, color: '#fbbf24', value: 0.35 } },
      { id: 'morph_cv', part: 'jack_thonkiconn_slotted', xMm: 82.3, yMm: 28.05, label: 'MORPH', role: 'cv_in' },
      { id: 'sync_in', part: 'jack_thonkiconn_slotted', xMm: 94.8, yMm: 28.05, label: 'SYNC', role: 'clock_in' },

      // Top Row 5 Identical-Shape Intellijel Knobs (4 Dark Charcoal Caps + 1 White-Capped SHAPE)
      { id: 'start', part: 'knob_intellijel', xMm: 11.0, yMm: 47.4, label: 'START', role: 'control', params: { color: '#1b1d22', capColor: '#2a2e36', accentColor: '#f3f5f8', scale: 0.96, value: 0.10 } },
      { id: 'wrap', part: 'knob_intellijel', xMm: 31.0, yMm: 47.4, label: 'WRAP', role: 'control', params: { color: '#1b1d22', capColor: '#2a2e36', accentColor: '#f3f5f8', scale: 0.96, value: 0.10 } },
      { id: 'scan', part: 'knob_intellijel', xMm: 51.0, yMm: 47.4, label: 'SCAN', role: 'control', params: { color: '#1b1d22', capColor: '#2a2e36', accentColor: '#f3f5f8', scale: 0.96, value: 0.10 } },
      { id: 'shape', part: 'knob_intellijel', xMm: 71.0, yMm: 47.4, label: 'SHAPE', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },
      { id: 'blur', part: 'knob_intellijel', xMm: 91.0, yMm: 47.4, label: 'BLUR', role: 'control', params: { color: '#1b1d22', capColor: '#2a2e36', accentColor: '#f3f5f8', scale: 0.96, value: 0.10 } },

      // Mid Row 4 Round Silicone Buttons (REC, RESAMP, NORM, DIR) + 5 Knob Status LEDs
      { id: 'btn_rec', part: 'button_round_cap', xMm: 20.5, yMm: 59.5, label: 'REC', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#ef4444', illuminated: false, value: 0 } },
      { id: 'btn_resamp', part: 'button_round_cap', xMm: 40.8, yMm: 59.5, label: 'RESAMP', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_norm', part: 'button_round_cap', xMm: 60.8, yMm: 59.5, label: 'NORM', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_dir', part: 'button_round_cap', xMm: 80.9, yMm: 59.5, label: 'DIR', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'led_k1', part: 'led_3mm', xMm: 11.0, yMm: 59.5, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k2', part: 'led_3mm', xMm: 30.9, yMm: 59.5, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k3', part: 'led_3mm', xMm: 50.9, yMm: 59.5, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k4', part: 'led_3mm', xMm: 70.8, yMm: 59.5, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k5', part: 'led_3mm', xMm: 90.9, yMm: 59.5, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },

      // Second Row 5 Identical-Shape White-Capped Intellijel Knobs (LEVEL, RATE, SIZE, PITCH, TONE)
      { id: 'level', part: 'knob_intellijel', xMm: 11.0, yMm: 72.6, label: 'LEVEL', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },
      { id: 'rate', part: 'knob_intellijel', xMm: 30.8, yMm: 72.6, label: 'RATE', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },
      { id: 'size', part: 'knob_intellijel', xMm: 50.8, yMm: 72.6, label: 'SIZE', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },
      { id: 'pitch', part: 'knob_intellijel', xMm: 70.6, yMm: 72.6, label: 'PITCH', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },
      { id: 'tone', part: 'knob_intellijel', xMm: 90.5, yMm: 72.6, label: 'TONE', role: 'control', params: { color: '#1b1d22', capColor: '#f0f2f6', accentColor: '#181a20', scale: 0.96, value: 0.10 } },

      // 5 Subtle Status LEDs under Bottom Row Knobs
      { id: 'led_k6', part: 'led_3mm', xMm: 11.0, yMm: 85.0, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k7', part: 'led_3mm', xMm: 30.8, yMm: 85.0, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k8', part: 'led_3mm', xMm: 50.8, yMm: 85.0, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k9', part: 'led_3mm', xMm: 70.6, yMm: 85.0, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },
      { id: 'led_k10', part: 'led_3mm', xMm: 90.5, yMm: 85.0, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.2 } },

      // Morph Row: Button A, Attenuverter Trimpot, LED, Horizontal 48mm Rounded Pillow Morph Fader, Button B
      { id: 'btn_a', part: 'button_round_cap', xMm: 8.5, yMm: 92.3, label: 'A', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'morph_att', part: 'knob_trimpot', xMm: 19.1, yMm: 92.4, role: 'control', params: { value: 0.5 } },
      { id: 'led_morph', part: 'led_3mm', xMm: 26.6, yMm: 92.2, role: 'indicator', params: { scale: 0.52, color: '#cbd5e1', value: 0.3 } },
      { id: 'morph_fader', part: 'fader_intellijel', xMm: 58.0, yMm: 92.2, label: 'MORPH', role: 'control', params: { color: '#17191e', accentColor: '#f5f6f8', travelMm: 48, value: 0.42, rotationDeg: -90, hideTicks: true } },
      { id: 'btn_b', part: 'button_round_cap', xMm: 93.0, yMm: 92.3, label: 'B', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },

      // MOD / Transport Row (8 Round Silicone Buttons)
      { id: 'btn_alt', part: 'button_round_cap', xMm: 8.6, yMm: 103.5, label: 'ALT', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_clear', part: 'button_round_cap', xMm: 19.2, yMm: 103.5, label: 'CLEAR', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_rand', part: 'button_round_cap', xMm: 29.6, yMm: 103.5, label: 'RAND', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_mod_x', part: 'button_round_cap', xMm: 50.7, yMm: 103.5, label: 'X', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_mod_y', part: 'button_round_cap', xMm: 61.3, yMm: 103.5, label: 'Y', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_mod_z', part: 'button_round_cap', xMm: 71.8, yMm: 103.5, label: 'Z', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_thru', part: 'button_round_cap', xMm: 82.3, yMm: 103.5, label: 'THRU', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_latch', part: 'button_round_cap', xMm: 92.7, yMm: 103.5, label: 'LATCH', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },

      // Bottom Scene Row (8 Round Silicone Buttons 1..8 + 2 Panel PCB Phillips Screws)
      { id: 'pcb_screw_l', part: 'screw_m3', xMm: 5.2, yMm: 115.0, role: 'hardware', params: { finish: 'silver', scale: 0.88 } },
      { id: 'btn_s1', part: 'button_round_cap', xMm: 13.8, yMm: 115.3, label: '1', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s2', part: 'button_round_cap', xMm: 24.4, yMm: 115.3, label: '2', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s3', part: 'button_round_cap', xMm: 34.9, yMm: 115.3, label: '3', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s4', part: 'button_round_cap', xMm: 45.4, yMm: 115.3, label: '4', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s5', part: 'button_round_cap', xMm: 56.0, yMm: 115.3, label: '5', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s6', part: 'button_round_cap', xMm: 66.6, yMm: 115.3, label: '6', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s7', part: 'button_round_cap', xMm: 77.1, yMm: 115.3, label: '7', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'btn_s8', part: 'button_round_cap', xMm: 87.5, yMm: 115.3, label: '8', role: 'control', params: { scale: 0.56, color: '#6b7280', accentColor: '#6b7280', illuminated: false, value: 0 } },
      { id: 'pcb_screw_r', part: 'screw_m3', xMm: 96.3, yMm: 115.2, role: 'hardware', params: { finish: 'silver', scale: 0.88 } },
    ],
  },

  /* ------------------------------------------------------------------------ */
  /* 9. ROLAND — SYSTEM-500 531 MIX (20 HP, 57.2 mm deep)                     */
  /* ------------------------------------------------------------------------ */
  {
    id: 'roland-system-500-531',
    manufacturer: 'Roland',
    name: 'System-500 531 MIX',
    hp: 20,
    unitHeight: '3U',
    depthMm: 57,
    power: { plus12V_mA: 195, minus12V_mA: 165, plus5V_mA: 0, headerPins: 16 },
    panelFinish: 'black_anodized',
    panelImageUrl: '/reference-images/modules/roland-system-500-531.jpg',
    mountingSlots: '4_corners',
    screwFinish: 'silver',
    functions: ['6-Channel Stereo Mixer', 'CV Panning', 'Mic/Line Preamp', 'Headphone Out'],
    msrpUsd: 359,
    verificationTier: 'tier3_verified',
    provenance: {
      source: 'roland-official-photo-calibrated',
      sourceUrl: 'https://www.roland.com/global/products/system-500_531/',
      updatedAt: '2026-11-28',
      confidence: 'official',
    },
    controls: [
      // 6 Channel Signal Input 3.5mm Smooth Slotted Jacks (SIG IN 1..6)
      { id: 'sig_1', part: 'jack_thonkiconn_slotted', xMm: 8.4, yMm: 14.3, label: '1', role: 'audio_in' },
      { id: 'sig_2', part: 'jack_thonkiconn_slotted', xMm: 21.1, yMm: 14.3, label: '2', role: 'audio_in' },
      { id: 'sig_3', part: 'jack_thonkiconn_slotted', xMm: 34.0, yMm: 14.3, label: '3', role: 'audio_in' },
      { id: 'sig_4', part: 'jack_thonkiconn_slotted', xMm: 46.9, yMm: 14.3, label: '4', role: 'audio_in' },
      { id: 'sig_5', part: 'jack_thonkiconn_slotted', xMm: 59.8, yMm: 14.3, label: '5', role: 'audio_in' },
      { id: 'sig_6', part: 'jack_thonkiconn_slotted', xMm: 72.7, yMm: 14.3, label: '6', role: 'audio_in' },

      // 6 Channel Rectangular Matte-Black MUTE Buttons
      { id: 'mute_1', part: 'button_rect', xMm: 8.4, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },
      { id: 'mute_2', part: 'button_rect', xMm: 21.1, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },
      { id: 'mute_3', part: 'button_rect', xMm: 34.0, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },
      { id: 'mute_4', part: 'button_rect', xMm: 46.9, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },
      { id: 'mute_5', part: 'button_rect', xMm: 59.8, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },
      { id: 'mute_6', part: 'button_rect', xMm: 72.7, yMm: 27.0, label: 'MUTE', role: 'control', params: { color: '#191b20', scale: 0.96, value: 0 } },

      // 6 Wingless Roland System-500 Straight Concave Channel Faders (17mm travel clears MUTE above & PAN below)
      { id: 'fader_1', part: 'fader_roland_500', xMm: 8.4, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },
      { id: 'fader_2', part: 'fader_roland_500', xMm: 21.1, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },
      { id: 'fader_3', part: 'fader_roland_500', xMm: 34.0, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },
      { id: 'fader_4', part: 'fader_roland_500', xMm: 46.9, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },
      { id: 'fader_5', part: 'fader_roland_500', xMm: 59.8, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },
      { id: 'fader_6', part: 'fader_roland_500', xMm: 72.7, yMm: 48.8, role: 'control', params: { color: '#1f232a', accentColor: '#f5f6f8', travelMm: 17, value: 0.05, hideTicks: true } },

      // 6 Channel PAN Mini Trimpots
      { id: 'pan_1', part: 'knob_trimpot', xMm: 8.4, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },
      { id: 'pan_2', part: 'knob_trimpot', xMm: 21.1, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },
      { id: 'pan_3', part: 'knob_trimpot', xMm: 34.0, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },
      { id: 'pan_4', part: 'knob_trimpot', xMm: 46.9, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },
      { id: 'pan_5', part: 'knob_trimpot', xMm: 59.8, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },
      { id: 'pan_6', part: 'knob_trimpot', xMm: 72.7, yMm: 73.0, label: 'PAN', role: 'control', params: { value: 0.5 } },

      // 6 Channel Pan CV IN 3.5mm Smooth Slotted Jacks
      { id: 'cv_pan_1', part: 'jack_thonkiconn_slotted', xMm: 8.4, yMm: 87.2, label: 'CV IN', role: 'cv_in' },
      { id: 'cv_pan_2', part: 'jack_thonkiconn_slotted', xMm: 21.1, yMm: 87.2, label: 'CV IN', role: 'cv_in' },
      { id: 'cv_pan_3', part: 'jack_thonkiconn_slotted', xMm: 34.0, yMm: 87.2, label: 'CV IN', role: 'cv_in' },
      { id: 'cv_pan_4', part: 'jack_thonkiconn_slotted', xMm: 46.9, yMm: 87.2, label: 'CV IN', role: 'cv_in' },
      { id: 'cv_pan_5', part: 'jack_thonkiconn_slotted', xMm: 59.8, yMm: 87.2, label: 'CV IN', role: 'cv_in' },
      { id: 'cv_pan_6', part: 'jack_thonkiconn_slotted', xMm: 72.7, yMm: 87.2, label: 'CV IN', role: 'cv_in' },

      // Right Column: PRE 1/4" Jack, MIC/LINE Slide Switch, 7-Scallop Roland GAIN & PHONES Knobs, PHONES 1/4" Jack
      { id: 'pre_in', part: 'jack_quarter_inch', xMm: 90.5, yMm: 22.4, label: 'PRE', role: 'audio_in', params: { finish: 'silver', scale: 0.96 } },
      { id: 'mic_line', part: 'switch_slide_mini', xMm: 89.6, yMm: 40.0, label: 'MIC/LINE', role: 'control', params: { color: '#1b1d22', value: 0 } },
      { id: 'gain', part: 'knob_roland', xMm: 90.2, yMm: 59.3, label: 'GAIN', role: 'control', params: { color: '#14161b', capColor: '#dfe5ee', accentColor: '#f5f6f8', scale: 0.95, value: 0.04 } },
      { id: 'phones_lvl', part: 'knob_roland', xMm: 90.2, yMm: 88.3, label: 'PHONES', role: 'control', params: { color: '#14161b', capColor: '#dfe5ee', accentColor: '#f5f6f8', scale: 0.95, value: 0.04 } },
      { id: 'phones_out', part: 'jack_quarter_inch', xMm: 89.8, yMm: 107.1, role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },

      // Bottom Master Output Section: 7-Scallop Roland VOLUME Knob, Red Peak LEDs, OUT 1 (3.5mm), OUT 2 (1/4")
      { id: 'volume', part: 'knob_roland', xMm: 10.0, yMm: 109.3, label: 'VOLUME', role: 'control', params: { color: '#14161b', capColor: '#dfe5ee', accentColor: '#f5f6f8', scale: 0.95, value: 0.04 } },
      { id: 'led_l', part: 'led_3mm', xMm: 28.1, yMm: 104.1, role: 'indicator', params: { scale: 0.95, color: '#ef4444', value: 0.72 } },
      { id: 'led_r', part: 'led_3mm', xMm: 40.1, yMm: 104.0, role: 'indicator', params: { scale: 0.95, color: '#ef4444', value: 0.68 } },
      { id: 'out1_l', part: 'jack_thonkiconn_slotted', xMm: 28.8, yMm: 114.3, label: 'OUT 1 L', role: 'audio_out' },
      { id: 'out1_r', part: 'jack_thonkiconn_slotted', xMm: 40.0, yMm: 114.3, label: 'OUT 1 R', role: 'audio_out' },
      { id: 'out2_l', part: 'jack_quarter_inch', xMm: 55.0, yMm: 107.0, label: 'OUT 2 L', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
      { id: 'out2_r', part: 'jack_quarter_inch', xMm: 73.2, yMm: 107.0, label: 'OUT 2 R', role: 'audio_out', params: { finish: 'silver', scale: 0.96 } },
    ],
  },
];
