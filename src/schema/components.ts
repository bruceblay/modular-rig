/**
 * Canonical Eurorack Physical Standards & 3D Component ("Lego Brick") Taxonomy.
 *
 * Coordinate convention (1 Three.js unit = 1 millimeter):
 * - X: horizontal across the faceplate (left to right)
 * - Y: vertical along the faceplate (bottom to top in 3D; module manifests use top-left mm origin and convert cleanly)
 * - Z: depth perpendicular to faceplate (z = 0 is the front face of the panel; +Z protrudes forward, -Z extends into the case)
 */

export const EURORACK_STANDARDS = {
  HP_MM: 5.08,
  HEIGHT_3U_MM: 128.5,
  HEIGHT_1U_INTELLIJEL_MM: 39.65,
  HEIGHT_1U_PULP_LOGIC_MM: 43.18,
  DEFAULT_PANEL_THICKNESS_MM: 2.0,
  /** Standard Doepfer panel horizontal clearance reduction (~0.3mm total tolerance) */
  PANEL_WIDTH_TOLERANCE_MM: 0.3,
  /** Mounting hole center distance from top/bottom panel edges */
  MOUNTING_HOLE_Y_OFFSET_MM: 3.0,
  /** Standard first mounting hole X offset from left panel edge (1.5 HP) */
  MOUNTING_HOLE_X_OFFSET_MM: 7.5,
} as const;

export type BrickCategory =
  | 'jack'
  | 'knob'
  | 'switch'
  | 'button'
  | 'fader'
  | 'display'
  | 'hardware';

export type BrickType =
  | 'jack_thonkiconn_hex'
  | 'jack_thonkiconn_slotted'
  | 'jack_thonkiconn_knurled'
  | 'jack_tiptop_buchla'
  | 'jack_quarter_inch'
  | 'jack_xlr_combo'
  | 'jack_dc_barrel'
  | 'knob_davies_1900h'
  | 'knob_rogan'
  | 'knob_rogan_large'
  | 'knob_intellijel'
  | 'knob_roland'
  | 'knob_buchla'
  | 'knob_doepfer'
  | 'knob_encoder_cap'
  | 'knob_befaco'
  | 'knob_aluminum'
  | 'knob_trimpot'
  | 'switch_toggle_mini'
  | 'switch_slide_mini'
  | 'button_tactile'
  | 'button_round_cap'
  | 'button_rect'
  | 'fader_sifam'
  | 'fader_intellijel'
  | 'fader_roland'
  | 'fader_roland_500'
  | 'fader_led_pill'
  | 'led_3mm'
  | 'led_5mm'
  | 'oled_screen'
  | 'sd_card_slot'
  | 'screw_knurlie'
  | 'screw_m3';

export interface BrickDimensionsMm {
  /** Overall width / diameter on the X axis in mm */
  widthMm: number;
  /** Overall height / diameter on the Y axis in mm */
  heightMm: number;
  /** Protrusion forward from the faceplate (+Z) in mm */
  protrusionMm: number;
  /** Panel cutout hole diameter in mm (for accuracy reference) */
  mountingHoleMm?: number;
}

export interface BrickParams {
  /** Primary body/cap color hex */
  color?: string;
  /** Optional top-cap insert color hex for 3-part knobs (e.g. Intellijel charcoal vs white cap) */
  capColor?: string;
  /** Secondary accent / indicator / skirt / LED color hex */
  accentColor?: string;
  /** Metallic finish preset */
  finish?: 'silver' | 'black' | 'gold' | 'brass';
  /** Uniform scale multiplier (e.g. Rogan 1S = 0.85, 2S = 1.0, 3S = 1.25) */
  scale?: number;
  /** Normalized interactive value:
   * - Knob: 0..1 (maps to -135° .. +135°)
   * - Toggle: 0 (down), 0.5 (center), 1 (up)
   * - Fader: 0 (bottom) .. 1 (top)
   * - Button: 0 (released) .. 1 (pressed)
   * - LED: 0 (off) .. 1 (full brightness)
   */
  value?: number;
  /** Toggle switch positions (2 or 3) */
  positions?: 2 | 3;
  /** Travel length in mm for linear faders (e.g. 20, 30, 45) */
  travelMm?: number;
  /** Screen dimensions for OLED displays */
  screenWidthMm?: number;
  screenHeightMm?: number;
  /** Optional text/label displayed on OLED or near part */
  displayText?: string;
  /** Visual OLED display style preset */
  screenStyle?: 'waveform' | 'pamela_bpm' | 'sample_drum';
  /** Flush rounded panel cutout window instead of protruding anodized frame (e.g. ALM Pamela) */
  flushBezel?: boolean;
  /** Whether LED-tipped fader or illuminated button is lit */
  illuminated?: boolean;
  /** Optional in-plane Z rotation in degrees (e.g. -90 for horizontal fader or 90 for horizontal microSD slot) */
  rotationDeg?: number;
  /** Hide procedural scale tick marks on linear faders when panel art already prints real tick graphics */
  hideTicks?: boolean;
}

export interface BrickCatalogEntry {
  type: BrickType;
  name: string;
  category: BrickCategory;
  description: string;
  usedByExamples: string[];
  realWorldRef: string;
  dimensions: BrickDimensionsMm;
  defaultParams: Required<
    Pick<BrickParams, 'color' | 'accentColor' | 'finish' | 'scale' | 'value'>
  > &
    Pick<
      BrickParams,
      'positions' | 'travelMm' | 'screenWidthMm' | 'screenHeightMm' | 'displayText' | 'illuminated'
    >;
  /** Supported controls in the Verification Arena inspector */
  supportsValue?: boolean;
  valueLabel?: string;
  supportsColor?: boolean;
  supportsAccentColor?: boolean;
  supportsFinish?: boolean;
  supportsScale?: boolean;
  supportsTravel?: boolean;
}

export const BRICK_CATALOG: Record<BrickType, BrickCatalogEntry> = {
  jack_thonkiconn_hex: {
    type: 'jack_thonkiconn_hex',
    name: '3.5mm Thonkiconn (Hex Nut)',
    category: 'jack',
    description:
      'Industry-standard PJ398SM 3.5mm mono Eurorack jack with chamfered hex nut, threaded bushing, and deep sleeve bore.',
    usedByExamples: ['Doepfer', 'Intellijel', 'Joranalogue', 'Befaco', 'Noise Engineering'],
    realWorldRef: 'QingPu PJ398SM — 8mm across-flats hex nut, 6mm bushing, ~2.6mm protrusion',
    dimensions: { widthMm: 9.2, heightMm: 9.2, protrusionMm: 2.8, mountingHoleMm: 6.2 },
    defaultParams: {
      color: '#cfd4dc',
      accentColor: '#111317',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  jack_thonkiconn_slotted: {
    type: 'jack_thonkiconn_slotted',
    name: '3.5mm Thonkiconn (Smooth Slotted Nut)',
    category: 'jack',
    description:
      'Smooth lathe-turned round chrome/brass spanner dress-nut 3.5mm Eurorack jack with two opposing radial wrench slots and zero outer knurling teeth.',
    usedByExamples: ['Intellijel', 'ALM Busy Circuits', 'Mutable Instruments (Beads)', 'Doepfer', 'Instruo'],
    realWorldRef: 'PJ398SM + smooth round spanner nut — 8.1mm OD, 2 opposing radial slots, ~2.75mm protrusion',
    dimensions: { widthMm: 8.2, heightMm: 8.2, protrusionMm: 2.75, mountingHoleMm: 6.2 },
    defaultParams: {
      color: '#d8dde6',
      accentColor: '#111317',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  jack_thonkiconn_knurled: {
    type: 'jack_thonkiconn_knurled',
    name: '3.5mm Thonkiconn (Knurled Nut)',
    category: 'jack',
    description:
      'Classic round knurled dress-nut 3.5mm Eurorack jack with spanner notches and recessed sleeve ring.',
    usedByExamples: ['Mutable Instruments', 'Make Noise', 'Instruo', '4ms'],
    realWorldRef: 'PJ398SM + round knurled nut — 8.2mm OD, ~2.8mm protrusion',
    dimensions: { widthMm: 8.4, heightMm: 8.4, protrusionMm: 2.9, mountingHoleMm: 6.2 },
    defaultParams: {
      color: '#d4d8df',
      accentColor: '#111317',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  jack_quarter_inch: {
    type: 'jack_quarter_inch',
    name: '1/4" (6.35mm) TRS/TS Phone Jack',
    category: 'jack',
    description:
      'Panel-mount 1/4-inch (6.35mm) TRS/TS phone jack with flat mounting washer, chamfered hex nut, stepped collar, and true hollow 6.45mm bore.',
    usedByExamples: ['Doepfer A-177-2', 'Roland System-500 531', 'Intellijel I/O', 'Befaco Out'],
    realWorldRef: 'Cliff / Switchcraft 6.35mm TRS jack — 16.2mm washer OD, 14.0mm hex nut, 7.4mm protrusion',
    dimensions: { widthMm: 16.2, heightMm: 16.2, protrusionMm: 7.4, mountingHoleMm: 11.2 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#06070a',
      finish: 'black',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  jack_tiptop_buchla: {
    type: 'jack_tiptop_buchla',
    name: 'Tiptop / Buchla 200t Color Collar 3.5mm Jack',
    category: 'jack',
    description:
      'Signature Tiptop Audio / Buchla 200t color-coded molded plastic donut-collar 3.5mm jack (cobalt blue, violet, black, red) with recessed chrome inner sleeve.',
    usedByExamples: ['Tiptop Buchla 296t', 'Tiptop Buchla 258t', 'Tiptop Buchla 281t', 'Tiptop Buchla 266t'],
    realWorldRef: 'Tiptop Buchla 200t 3.5mm color jack — 11.4mm collar OD, 3.25mm protrusion',
    dimensions: { widthMm: 11.4, heightMm: 11.4, protrusionMm: 3.25, mountingHoleMm: 6.2 },
    defaultParams: {
      color: '#2b5c9e',
      accentColor: '#d8dee9',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsColor: true,
    supportsScale: true,
  },
  jack_xlr_combo: {
    type: 'jack_xlr_combo',
    name: 'Neutrik Combo XLR / 1/4" Locking Jack',
    category: 'jack',
    description:
      'Panel-mount Neutrik NCJ6FI-S combo connector accepting both 3-pin XLR microphones and 1/4" TRS/TS instruments, with chrome PUSH release latch and diagonal black M3 flange screws.',
    usedByExamples: ['Befaco Instrument Interface v2', 'Intellijel Audio I/O', 'Erica Synths'],
    realWorldRef: 'Neutrik NCJ6FI-S — 23.0mm circular bezel, annular XLR moat, 3-lobed combo cavity, 3.4mm latch protrusion',
    dimensions: { widthMm: 24.8, heightMm: 28.0, protrusionMm: 3.4, mountingHoleMm: 24.0 },
    defaultParams: {
      color: '#161920',
      accentColor: '#d8dee9',
      finish: 'black',
      scale: 1,
      value: 0,
    },
    supportsScale: true,
  },
  jack_dc_barrel: {
    type: 'jack_dc_barrel',
    name: '5.5mm DC Barrel Power Jack',
    category: 'jack',
    description:
      'Panel-mount 15V DC barrel power input jack with brushed chrome stepped flange, recessed black insulating sleeve, and 2.1mm center positive pin.',
    usedByExamples: ['Arturia RackBrute', 'Tiptop uZeus', '4ms Row Power', 'Intellijel TPS'],
    realWorldRef: '5.5×2.1mm DC barrel jack — 9.4mm flange OD, 3.0mm protrusion',
    dimensions: { widthMm: 9.4, heightMm: 9.4, protrusionMm: 3.0, mountingHoleMm: 8.0 },
    defaultParams: {
      color: '#d8dde6',
      accentColor: '#111317',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  knob_davies_1900h: {
    type: 'knob_davies_1900h',
    name: 'Davies 1900h Clone Knob',
    category: 'knob',
    description:
      'Iconic fluted skirted Eurorack knob with 6 scalloped finger flutes and crisp engraved pointer stripe.',
    usedByExamples: ['Make Noise', 'Doepfer', 'Xaoc Devices', 'Erica Synths'],
    realWorldRef: 'Davies 1900h — 12.7mm base OD, 11.5mm top OD, 15.0mm tall, 6 angled flute cutouts',
    dimensions: { widthMm: 12.7, heightMm: 12.7, protrusionMm: 15.0, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#f5f6f8',
      finish: 'black',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_rogan: {
    type: 'knob_rogan',
    name: 'Rogan-Style Soft-Touch Knob',
    category: 'knob',
    description:
      'Matte ribbed cylinder knob with flared skirt and molded top + side pointer line (scales cleanly for 1S/2S/3S).',
    usedByExamples: ['Mutable Instruments', 'Intellijel', 'Frap Tools', '4ms'],
    realWorldRef: 'Rogan PT-2S style — 15.2mm skirt OD, 12.6mm grip OD, 14.8mm tall',
    dimensions: { widthMm: 15.2, heightMm: 15.2, protrusionMm: 14.8, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#20232a',
      accentColor: '#e8ecf2',
      finish: 'black',
      scale: 1,
      value: 0.35,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_rogan_large: {
    type: 'knob_rogan_large',
    name: 'Rogan Large Low-Profile Knob',
    category: 'knob',
    description:
      'Wide, low-profile Rogan main control knob with dominant flat circular white cap, 5 ergonomic flutes, and front pointer tab — wider than PT-2S without sticking out farther.',
    usedByExamples: ['Make Noise QPAS', 'Make Noise Morphagene', 'Make Noise DPO'],
    realWorldRef: 'Rogan PT-5PS / Make Noise large FREQ knob — 22.8mm skirt OD, 16.4mm cap OD, 13.8mm low-profile height',
    dimensions: { widthMm: 22.8, heightMm: 22.8, protrusionMm: 13.8, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#20232a',
      accentColor: '#eef1f6',
      finish: 'black',
      scale: 1,
      value: 0.16,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_intellijel: {
    type: 'knob_intellijel',
    name: 'Intellijel Rubberized Top-Cap Knob',
    category: 'knob',
    description:
      'Modern Intellijel 8-flute matte-black skirted knob with recessed circular top insert (white or charcoal) and crisp contrasting inlaid radial pointer bar.',
    usedByExamples: ['Intellijel Multigrain', 'Intellijel Metropolix', 'Intellijel Sealegs'],
    realWorldRef: 'Intellijel modern pot knob — 15.4mm skirt OD, 9.6mm top cap OD, 14.5mm tall',
    dimensions: { widthMm: 15.4, heightMm: 15.4, protrusionMm: 14.5, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#181a20',
      finish: 'black',
      scale: 1,
      value: 0.25,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_roland: {
    type: 'knob_roland',
    name: 'Roland System-500 / 100m Silver-Cap Knob',
    category: 'knob',
    description:
      'Fat, squat 7-flute Davies-style glossy-black Roland rotary knob (Part #5100045435) with crisp concave finger scoops, flatter outer ridges, inset brushed-aluminum top disc, and white front ridge pointer.',
    usedByExamples: ['Roland System-500 531', 'Roland System-500', 'Roland System-100m', 'Roland Juno-60'],
    realWorldRef: 'Roland #5100045435 — 16.8mm fat 7-flute OD, 10.9mm silver aluminum cap, 11.4mm squat height',
    dimensions: { widthMm: 16.8, heightMm: 16.8, protrusionMm: 11.4, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#14161b',
      accentColor: '#f5f6f8',
      finish: 'silver',
      scale: 1,
      value: 0.45,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_buchla: {
    type: 'knob_buchla',
    name: 'Tiptop / Buchla 200t Cylindrical Aluminum-Cap Knob',
    category: 'knob',
    description:
      'Straight-walled cylindrical Buchla 200t cobalt-blue knob with 6 vertical spline ribs, recessed brushed-aluminum top disc set inside the outer rim, and bold dark radial pointer stripe.',
    usedByExamples: ['Tiptop Buchla 296t', 'Tiptop Buchla 258t', 'Tiptop Buchla 281t', 'Tiptop Buchla 266t'],
    realWorldRef: 'Tiptop Buchla 200t cylindrical knob — 16.1mm OD across 6 vertical ribs, 12.4mm recessed aluminum disc, 12.8mm tall',
    dimensions: { widthMm: 16.1, heightMm: 16.1, protrusionMm: 12.8, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#1b4d89',
      accentColor: '#14171d',
      finish: 'silver',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_doepfer: {
    type: 'knob_doepfer',
    name: 'Doepfer A-100 Vintage Pointer Knob',
    category: 'knob',
    description:
      'Classic 24-flute cylindrical Doepfer A-100 grey pointer knob with bold raised contrasting indicator bar wrapping over the front chamfer.',
    usedByExamples: ['Doepfer A-138s', 'Doepfer A-100 Series', 'Doepfer A-110', 'Doepfer A-140'],
    realWorldRef: 'Doepfer A-100 vintage knob — 15.5mm OD, 14.8mm tall, 24 flutes',
    dimensions: { widthMm: 15.5, heightMm: 15.5, protrusionMm: 14.8, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#8c93a0',
      accentColor: '#15171c',
      finish: 'silver',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_encoder_cap: {
    type: 'knob_encoder_cap',
    name: 'Endless Rotary Encoder (Color Cap)',
    category: 'knob',
    description:
      '360-degree endless push-encoder knob with stepped base skirt, 8 longitudinal tapered grip grooves, and prominent chamfered colored top cap (no pointer line).',
    usedByExamples: ["ALM Pamela's NEW Workout", 'Intellijel', 'Sifam'],
    realWorldRef: 'ALM / Sifam skirted fluted encoder — 15.6mm skirt OD, 10.0mm cap OD, 16.2mm tall',
    dimensions: { widthMm: 15.6, heightMm: 15.6, protrusionMm: 16.2, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#16181e',
      accentColor: '#1398d6',
      finish: 'black',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_befaco: {
    type: 'knob_befaco',
    name: 'Micro T18 / Befaco Knob',
    category: 'knob',
    description:
      'Sleek tall smooth micro Eurorack cylinder knob with rounded top rim and recessed circular pointer dot.',
    usedByExamples: ['Befaco', 'Noise Engineering', 'ALM Busy Circuits', 'Winter Modular'],
    realWorldRef: 'Micro T18 knob — 10.0mm OD, 14.0mm tall, recessed top dot',
    dimensions: { widthMm: 10.0, heightMm: 10.0, protrusionMm: 14.0, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#1c1e24',
      accentColor: '#f5f6f8',
      finish: 'black',
      scale: 1,
      value: 0.65,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_aluminum: {
    type: 'knob_aluminum',
    name: 'CNC Machined Aluminum Knob',
    category: 'knob',
    description:
      'Precision-turned metallic knob with fine diamond/ribbed knurling, chamfered top bezel, and milled indicator groove.',
    usedByExamples: ['Joranalogue', 'Instruo', 'Verbos', 'Rossum'],
    realWorldRef: 'Machined 15mm OD × 14mm tall solid aluminum knob',
    dimensions: { widthMm: 15.0, heightMm: 15.0, protrusionMm: 14.0, mountingHoleMm: 7.2 },
    defaultParams: {
      color: '#c8cfd8',
      accentColor: '#181a1f',
      finish: 'silver',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsFinish: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  knob_trimpot: {
    type: 'knob_trimpot',
    name: 'Mini Trimpot / Attenuverter Shaft',
    category: 'knob',
    description:
      'Slim, tall ridged attenuverter potentiometer shaft for high-density CV controls.',
    usedByExamples: ['Mutable Instruments', 'Make Noise', 'Intellijel', 'WMD'],
    realWorldRef: 'Tall 9mm vertical pot shaft — 6.6mm OD, 11.8mm protrusion',
    dimensions: { widthMm: 6.6, heightMm: 6.6, protrusionMm: 11.8, mountingHoleMm: 6.8 },
    defaultParams: {
      color: '#23262e',
      accentColor: '#f3f5f8',
      finish: 'black',
      scale: 1,
      value: 0.5,
    },
    supportsValue: true,
    valueLabel: 'Rotation',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  switch_toggle_mini: {
    type: 'switch_toggle_mini',
    name: 'Sub-Mini Toggle Switch',
    category: 'switch',
    description:
      'Classic chrome bat-handle toggle switch with threaded bushing, locking washer, and hex nut (2-way or 3-way).',
    usedByExamples: ['Intellijel', 'Joranalogue', 'Mutable Instruments', 'Doepfer'],
    realWorldRef: 'Sub-mini SPDT/DPDT — 7.8mm nut, 11.5mm bat protrusion',
    dimensions: { widthMm: 8.0, heightMm: 8.0, protrusionMm: 12.0, mountingHoleMm: 5.0 },
    defaultParams: {
      color: '#d8dde6',
      accentColor: '#8d96a5',
      finish: 'silver',
      scale: 1,
      value: 1,
      positions: 3,
    },
    supportsValue: true,
    valueLabel: 'Switch Position',
    supportsFinish: true,
  },
  switch_slide_mini: {
    type: 'switch_slide_mini',
    name: 'Miniature 2-Position Slide Switch',
    category: 'switch',
    description:
      'Recessed horizontal panel-mount 2-position slide switch with hollow dark slot bezel and ridged matte-black sliding actuator.',
    usedByExamples: ['Roland System-500 531', 'Roland System-100m', 'Malekko'],
    realWorldRef: 'Sub-mini PCB slide switch — 7.6mm × 4.0mm bezel, 3.6mm ridged actuator protrusion',
    dimensions: { widthMm: 7.6, heightMm: 4.0, protrusionMm: 3.6 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#121418',
      finish: 'black',
      scale: 1,
      value: 0,
      positions: 2,
    },
    supportsValue: true,
    valueLabel: 'Slide Position',
    supportsColor: true,
    supportsScale: true,
  },
  button_tactile: {
    type: 'button_tactile',
    name: 'Illuminated Tactile Pushbutton',
    category: 'button',
    description:
      'Round silicone/polycarbonate momentary pushbutton with subtle chamfered bezel and internal LED glow.',
    usedByExamples: ['Mutable Instruments', 'Intellijel', '4ms'],
    realWorldRef: '6.5mm–8mm panel pushbutton, 4.2mm protrusion',
    dimensions: { widthMm: 8.0, heightMm: 8.0, protrusionMm: 4.2, mountingHoleMm: 7.0 },
    defaultParams: {
      color: '#dde2ea',
      accentColor: '#38bdf8',
      finish: 'silver',
      scale: 1,
      value: 0,
      illuminated: true,
    },
    supportsValue: true,
    valueLabel: 'Press / Glow',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  button_round_cap: {
    type: 'button_round_cap',
    name: 'Round Flat-Top Pushbutton Cap',
    category: 'button',
    description:
      'Clean bezel-less cylindrical flat-top momentary pushbutton cap with generous bullnose shoulder emerging directly from a flush panel cutout.',
    usedByExamples: ["ALM Pamela's NEW Workout", 'Make Noise Maths', 'Befaco'],
    realWorldRef: 'E-Switch / ALM round cap pushbutton — 9.8mm cap OD, 4.65mm protrusion',
    dimensions: { widthMm: 10.5, heightMm: 10.5, protrusionMm: 4.65, mountingHoleMm: 10.2 },
    defaultParams: {
      color: '#f6d423',
      accentColor: '#f6d423',
      finish: 'black',
      scale: 1,
      value: 0,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Press',
    supportsColor: true,
    supportsScale: true,
  },
  button_rect: {
    type: 'button_rect',
    name: 'Rectangular Matte Pushbutton',
    category: 'button',
    description:
      'Sleek rounded-corner tapered rectangular mute/function pushbutton cap emerging from a flush dark bezel cutout.',
    usedByExamples: ['Roland System-500 531', 'Erica Synths', 'Elektron'],
    realWorldRef: 'Rectangular panel tact switch — 9.0mm × 6.4mm bezel, 4.35mm cap protrusion',
    dimensions: { widthMm: 9.0, heightMm: 6.4, protrusionMm: 4.35 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#ef4444',
      finish: 'black',
      scale: 1,
      value: 0,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Press',
    supportsColor: true,
    supportsAccentColor: true,
    supportsScale: true,
  },
  fader_sifam: {
    type: 'fader_sifam',
    name: 'Sifam Soft-Touch Slider Cap',
    category: 'fader',
    description:
      'Classic swept concave-sided Eurorack slider cap (Thonk / Befaco / Intellijel style) with raised translucent indicator collar wrapping over the top ridge.',
    usedByExamples: ['Befaco', 'Intellijel', 'Xaoc Devices', 'Thonk DIY'],
    realWorldRef: 'Sifam slider cap — 10.2mm × 12.6mm base, 12.6mm tall, 20–45mm travel',
    dimensions: { widthMm: 10.2, heightMm: 42.6, protrusionMm: 12.6 },
    defaultParams: {
      color: '#1b1d22',
      accentColor: '#d1d5db',
      finish: 'black',
      scale: 1,
      value: 0.62,
      travelMm: 30,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Fader Level',
    supportsColor: true,
    supportsAccentColor: true,
    supportsTravel: true,
  },
  fader_intellijel: {
    type: 'fader_intellijel',
    name: 'Intellijel Rounded Pillow Slider Cap',
    category: 'fader',
    description:
      'Compact satin-black rounded-square pillow slider cap with soft domed shoulders and bold inlaid white center indicator stripe.',
    usedByExamples: ['Intellijel Multigrain', 'Intellijel Metropolix', 'Intellijel Cascadia'],
    realWorldRef: 'Intellijel Multigrain Morph slider — 8.6mm × 7.4mm pillow cap, 8.9mm tall',
    dimensions: { widthMm: 8.6, heightMm: 52.0, protrusionMm: 8.9 },
    defaultParams: {
      color: '#191b20',
      accentColor: '#f5f6f8',
      finish: 'black',
      scale: 1,
      value: 0.5,
      travelMm: 45,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Fader Level',
    supportsColor: true,
    supportsAccentColor: true,
    supportsTravel: true,
  },
  fader_roland: {
    type: 'fader_roland',
    name: 'Roland SH-101 / 100m Winged Slider',
    category: 'fader',
    description:
      'Iconic vintage Roland winged dust-shield slider cap with tapered trapezoidal center tower and crisp recessed top indicator line.',
    usedByExamples: ['Roland SH-101', 'Roland System-100m', 'Malekko'],
    realWorldRef: 'Syntaur #1642 Roland slider — 10.0mm × 18.0mm winged base, 11.2mm tall',
    dimensions: { widthMm: 10.2, heightMm: 48.0, protrusionMm: 11.2 },
    defaultParams: {
      color: '#3a3f46',
      accentColor: '#f5f6f8',
      finish: 'black',
      scale: 1,
      value: 0.55,
      travelMm: 30,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Fader Level',
    supportsColor: true,
    supportsAccentColor: true,
    supportsTravel: true,
  },
  fader_roland_500: {
    type: 'fader_roland_500',
    name: 'Roland System-500 Wingless Slider',
    category: 'fader',
    description:
      'Compact matte-black straight-sided Eurorack mixer fader cap (no extended dust wings) with shallow concave finger scoop and bold horizontal white indicator bar.',
    usedByExamples: ['Roland System-500 531', 'Roland System-500 540', 'Malekko'],
    realWorldRef: 'Roland System-500 slider cap — 8.5mm × 10.3mm compact base, 10.8mm tall',
    dimensions: { widthMm: 8.5, heightMm: 34.0, protrusionMm: 10.8 },
    defaultParams: {
      color: '#20242b',
      accentColor: '#f5f6f8',
      finish: 'black',
      scale: 1,
      value: 0.45,
      travelMm: 20,
      illuminated: false,
    },
    supportsValue: true,
    valueLabel: 'Fader Level',
    supportsColor: true,
    supportsAccentColor: true,
    supportsTravel: true,
  },
  fader_led_pill: {
    type: 'fader_led_pill',
    name: 'Bourns Slim LED-Pill Vertical Fader',
    category: 'fader',
    description:
      'Slim vertical slide potentiometer with glossy domed oval/pill translucent LED cap (crimson red on Befaco, cobalt blue on Buchla 296t) riding inside a recessed dust slot.',
    usedByExamples: ['Tiptop Buchla 296t', 'Befaco Instrument Interface v2', 'Befaco Hexmix VCA', 'Noise Engineering'],
    realWorldRef: 'Bourns PTL30/PTL45 slim LED fader — 4.0×6.6mm tall LED-pill shaft, 15.2mm protrusion, 30–46mm travel',
    dimensions: { widthMm: 4.6, heightMm: 52.0, protrusionMm: 15.2 },
    defaultParams: {
      color: '#1e56c5',
      accentColor: '#60a5fa',
      finish: 'black',
      scale: 1,
      value: 0.52,
      travelMm: 45,
      illuminated: true,
    },
    supportsValue: true,
    valueLabel: 'Fader Level',
    supportsColor: true,
    supportsAccentColor: true,
    supportsTravel: true,
  },
  led_3mm: {
    type: 'led_3mm',
    name: '3mm Domed LED',
    category: 'display',
    description: 'Standard 3mm diffused domed status LED with subtle flush bezel and emissive glow.',
    usedByExamples: ['Doepfer', 'Intellijel', 'Mutable Instruments', 'ALM'],
    realWorldRef: 'T-1 3mm LED — 3.2mm OD, 2.4mm protrusion',
    dimensions: { widthMm: 3.4, heightMm: 3.4, protrusionMm: 2.5, mountingHoleMm: 3.1 },
    defaultParams: {
      color: '#22c55e',
      accentColor: '#86efac',
      finish: 'silver',
      scale: 1,
      value: 0.85,
    },
    supportsValue: true,
    valueLabel: 'Brightness',
    supportsColor: true,
  },
  led_5mm: {
    type: 'led_5mm',
    name: '5mm Bezel-Mounted LED',
    category: 'display',
    description: '5mm status/audio-activity LED cradled inside a tapered concave chrome panel-mount shroud.',
    usedByExamples: ['Doepfer', 'Erica Synths', 'Verbos', 'Make Noise'],
    realWorldRef: 'T-1 3/4 5mm LED + chrome shroud — 7.9mm base OD, 4.1mm protrusion',
    dimensions: { widthMm: 7.9, heightMm: 7.9, protrusionMm: 4.1, mountingHoleMm: 6.5 },
    defaultParams: {
      color: '#ef4444',
      accentColor: '#fca5a5',
      finish: 'silver',
      scale: 1,
      value: 0.9,
    },
    supportsValue: true,
    valueLabel: 'Brightness',
    supportsColor: true,
    supportsFinish: true,
  },
  oled_screen: {
    type: 'oled_screen',
    name: 'OLED Graphic Display',
    category: 'display',
    description:
      'Recessed dark-glass OLED module window with chamfered anodized bezel and crisp procedural vector waveform/UI display.',
    usedByExamples: ['Ornament & Crime', 'Mordax DATA', 'Rossum', 'Expert Sleepers Disting EX'],
    realWorldRef: '0.96"–1.3" OLED — 31.6mm × 19.6mm outer frame, 1.35mm flush protrusion',
    dimensions: { widthMm: 31.6, heightMm: 19.6, protrusionMm: 1.35 },
    defaultParams: {
      color: '#090b10',
      accentColor: '#38bdf8',
      finish: 'black',
      scale: 1,
      value: 1,
      screenWidthMm: 28,
      screenHeightMm: 16,
      displayText: 'OSC A  440Hz',
    },
    supportsAccentColor: true,
    supportsScale: true,
  },
  sd_card_slot: {
    type: 'sd_card_slot',
    name: 'microSD Card Slot',
    category: 'hardware',
    description:
      'Flush vertical panel-cutout microSD card slot with recessed dark metal card cage and inserted matte-black microSD card edge.',
    usedByExamples: ['Erica Synths Sample Drum', 'Intellijel Multigrain', '4ms STS', 'Distings'],
    realWorldRef: 'Panel microSD slot — 3.8mm × 15.6mm bezel, 0.9mm card lip protrusion',
    dimensions: { widthMm: 3.8, heightMm: 15.6, protrusionMm: 0.92 },
    defaultParams: {
      color: '#1b1e24',
      accentColor: '#121418',
      finish: 'black',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
    supportsScale: true,
  },
  screw_knurlie: {
    type: 'screw_knurlie',
    name: 'M3 Knurlie Thumb Screw',
    category: 'hardware',
    description:
      'Befaco tool-free M3 thumb screw with diamond cross-hatched lower knurling, smooth rounded upper crown with 4-way cross-slot + 2.5mm hex socket, and integrated nylon washer.',
    usedByExamples: ['Befaco Knurlies', 'Intellijel', 'Modern Eurorack cases'],
    realWorldRef: 'Befaco M3 Knurlie — 5.6mm barrel OD, 6.8mm washer OD, 7.2mm protrusion',
    dimensions: { widthMm: 6.8, heightMm: 6.8, protrusionMm: 7.2, mountingHoleMm: 3.2 },
    defaultParams: {
      color: '#22252c',
      accentColor: '#d0d5dd',
      finish: 'black',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
  screw_m3: {
    type: 'screw_m3',
    name: 'M3 Pan-Head Mounting Screw',
    category: 'hardware',
    description: 'Standard M3 Phillips pan-head rack screw seated on a protective nylon washer.',
    usedByExamples: ['Doepfer', 'TipTop Audio', 'Intellijel'],
    realWorldRef: 'DIN 7985 M3 screw + nylon washer — 6.0mm OD, 2.4mm protrusion',
    dimensions: { widthMm: 6.0, heightMm: 6.0, protrusionMm: 2.5, mountingHoleMm: 3.2 },
    defaultParams: {
      color: '#cbd2dc',
      accentColor: '#e5e7eb',
      finish: 'silver',
      scale: 1,
      value: 0,
    },
    supportsFinish: true,
  },
};

export const BRICK_LIST: BrickCatalogEntry[] = Object.values(BRICK_CATALOG);
