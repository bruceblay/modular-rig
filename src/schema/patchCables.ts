import type { ControlPlacement, ModuleSpec, SignalRole } from './module.ts';

export type CableKind = 'standard' | 'stackcable';

export interface JackRef {
  moduleId: string;
  controlId: string;
}

export interface PatchCable {
  id: string;
  from: JackRef;
  to: JackRef;
  kind: CableKind;
  color: string;
  /** Deterministic slack multiplier (0.88..1.20) so parallel cables drape naturally without clipping */
  slackFactor: number;
}

export type JackDirection = 'input' | 'output' | 'power' | 'unknown';
export type SignalDomain = 'audio' | 'cv' | 'gate' | 'clock' | 'power' | 'unknown';
export type JackConnectorSize = '3.5mm' | 'quarter_inch' | 'xlr_combo' | 'dc_barrel';

export interface JackMeta {
  ref: JackRef;
  key: string;
  module: ModuleSpec;
  control: ControlPlacement;
  label: string;
  fullName: string;
  direction: JackDirection;
  domain: SignalDomain;
  connectorSize: JackConnectorSize;
  roleTag: string;
}

export type PatchIssueCode =
  | 'same_jack'
  | 'power_jack'
  | 'size_mismatch'
  | 'jack_occupied'
  | 'max_stack_depth'
  | 'duplicate_cable'
  | 'output_to_output'
  | 'input_to_input';

export interface PatchValidationResult {
  valid: boolean;
  /** Whether the 3.5 mm plug can physically seat in both jacks in real life (true even for Out->Out or In->In!) */
  canPhysicallyPlug: boolean;
  severity: 'ok' | 'info' | 'warning' | 'error';
  code?: PatchIssueCode;
  headline: string;
  detail: string;
  /** True when plugging a Stackcable into an occupied jack auto-inserts underneath an existing standard plug */
  willInsertUnderStandard?: boolean;
  /** True when this connection creates or extends a passive Stackcable mult (1 Output -> 2+ Inputs) */
  isPassiveMult?: boolean;
}

export interface CableHealthIssue {
  severity: 'warning' | 'error';
  code: 'output_to_output' | 'input_to_input';
  shortTag: string;
  detail: string;
}

export interface PatchWarningBanner {
  id: string;
  severity: 'warning' | 'error' | 'info';
  headline: string;
  detail: string;
  fromLabel: string;
  toLabel: string;
}

export interface JackStackSlot {
  cableId: string;
  end: 'from' | 'to';
  kind: CableKind;
  stackLevel: number;
}

export const MAX_STACK_DEPTH = 3;

export interface PatchColorOption {
  name: string;
  hex: string;
}

/** Classic Eurorack braided / PVC patch cable colors (Tiptop / Patchwork / Erica / Mutable inspired) */
export const PATCH_CABLE_COLORS: PatchColorOption[] = [
  { name: 'Signal Red', hex: '#d93829' },
  { name: 'Mustard Yellow', hex: '#eab308' },
  { name: 'Cobalt Blue', hex: '#2563eb' },
  { name: 'Forest Green', hex: '#16a34a' },
  { name: 'Tangerine', hex: '#ea580c' },
  { name: 'Ultraviolet', hex: '#9333ea' },
  { name: 'Teal Mint', hex: '#0d9488' },
  { name: 'Charcoal', hex: '#334155' },
  { name: 'Ivory Cream', hex: '#e2e8f0' },
];

export function jackKey(ref: JackRef): string {
  return `${ref.moduleId}::${ref.controlId}`;
}

export function isSameJack(a: JackRef, b: JackRef): boolean {
  return a.moduleId === b.moduleId && a.controlId === b.controlId;
}

export function isJackControl(ctrl: ControlPlacement): boolean {
  return ctrl.part.startsWith('jack_');
}

export function roleToDirection(role?: SignalRole): JackDirection {
  switch (role) {
    case 'audio_in':
    case 'cv_in':
    case 'gate_in':
    case 'clock_in':
      return 'input';
    case 'audio_out':
    case 'cv_out':
    case 'gate_out':
    case 'clock_out':
      return 'output';
    case 'hardware':
      return 'power';
    default:
      return 'unknown';
  }
}

export function roleToDomain(role?: SignalRole): SignalDomain {
  switch (role) {
    case 'audio_in':
    case 'audio_out':
      return 'audio';
    case 'cv_in':
    case 'cv_out':
      return 'cv';
    case 'gate_in':
    case 'gate_out':
      return 'gate';
    case 'clock_in':
    case 'clock_out':
      return 'clock';
    case 'hardware':
      return 'power';
    default:
      return 'unknown';
  }
}

export function roleToTag(role?: SignalRole): string {
  switch (role) {
    case 'audio_in':
      return 'AUDIO IN';
    case 'audio_out':
      return 'AUDIO OUT';
    case 'cv_in':
      return 'CV IN';
    case 'cv_out':
      return 'CV OUT';
    case 'gate_in':
      return 'GATE/TRIG IN';
    case 'gate_out':
      return 'GATE/TRIG OUT';
    case 'clock_in':
      return 'CLK IN';
    case 'clock_out':
      return 'CLK OUT';
    case 'hardware':
      return '15V DC PWR';
    default:
      return 'JACK';
  }
}

export function getJackMeta(
  modulesById: Map<string, ModuleSpec>,
  ref: JackRef,
): JackMeta | null {
  const mod = modulesById.get(ref.moduleId);
  if (!mod) return null;
  const ctrl = mod.controls.find((c) => c.id === ref.controlId);
  if (!ctrl || !isJackControl(ctrl)) return null;

  const connectorSize: JackConnectorSize =
    ctrl.part === 'jack_quarter_inch'
      ? 'quarter_inch'
      : ctrl.part === 'jack_xlr_combo'
        ? 'xlr_combo'
        : ctrl.part === 'jack_dc_barrel'
          ? 'dc_barrel'
          : '3.5mm';

  const cleanLabel =
    ctrl.label && ctrl.label.trim().length > 0
      ? ctrl.label.trim()
      : ctrl.id.replace(/_/g, ' ').toUpperCase();

  return {
    ref,
    key: jackKey(ref),
    module: mod,
    control: ctrl,
    label: cleanLabel,
    fullName: `${mod.name} · ${cleanLabel}`,
    direction: roleToDirection(ctrl.role),
    domain: roleToDomain(ctrl.role),
    connectorSize,
    roleTag: roleToTag(ctrl.role),
  };
}

/**
 * Computes ordered physical plug stacks for every jack in the rack.
 * Because a standard plug has no rear pass-through socket, Stackcables are always
 * seated beneath any standard plug at the same jack (mirroring real Tiptop Stackcable assembly).
 */
export function computeJackStacks(cables: PatchCable[]): Map<string, JackStackSlot[]> {
  const raw = new Map<string, Array<{ cableId: string; end: 'from' | 'to'; kind: CableKind }>>();

  for (const cable of cables) {
    const pushEnd = (ref: JackRef, end: 'from' | 'to') => {
      const k = jackKey(ref);
      const arr = raw.get(k) ?? [];
      arr.push({ cableId: cable.id, end, kind: cable.kind });
      raw.set(k, arr);
    };
    pushEnd(cable.from, 'from');
    pushEnd(cable.to, 'to');
  }

  const stacks = new Map<string, JackStackSlot[]>();
  for (const [k, items] of raw.entries()) {
    // Stackcables must sit lower (closer to panel) so their rear pass-through socket holds the next plug.
    const stackItems = items.filter((it) => it.kind === 'stackcable');
    const stdItems = items.filter((it) => it.kind === 'standard');
    const ordered = [...stackItems, ...stdItems].map((it, idx) => ({
      ...it,
      stackLevel: idx,
    }));
    stacks.set(k, ordered);
  }
  return stacks;
}

/** Returns whether a jack can physically accept a new plug of the requested cable kind. */
export function checkJackOccupancy(
  stacks: Map<string, JackStackSlot[]>,
  ref: JackRef,
  newKind: CableKind,
): {
  canPlug: boolean;
  willInsertUnderStandard: boolean;
  reasonCode?: 'jack_occupied' | 'max_stack_depth';
  reasonDetail?: string;
} {
  const slots = stacks.get(jackKey(ref)) ?? [];
  if (slots.length === 0) {
    return { canPlug: true, willInsertUnderStandard: false };
  }
  if (slots.length >= MAX_STACK_DEPTH) {
    return {
      canPlug: false,
      willInsertUnderStandard: false,
      reasonCode: 'max_stack_depth',
      reasonDetail: `Maximum stack depth (${MAX_STACK_DEPTH} plugs) reached on this jack. Daisy-chain from another jack in the signal chain or use a mult.`,
    };
  }

  const topSlot = slots[slots.length - 1];
  if (topSlot.kind === 'stackcable') {
    // Top plug has an open rear 3.5 mm pass-through socket!
    return { canPlug: true, willInsertUnderStandard: false };
  }

  // Top plug is a standard cable (closed back).
  // If user is patching a Stackcable, we can physically insert the Stackcable underneath it!
  if (newKind === 'stackcable') {
    return { canPlug: true, willInsertUnderStandard: true };
  }

  return {
    canPlug: false,
    willInsertUnderStandard: false,
    reasonCode: 'jack_occupied',
    reasonDetail: `This jack already has a standard cable plugged in. Switch to Tiptop Stackcable mode to split/mult this jack, or click the existing cable to unplug it.`,
  };
}

/**
 * Full electrical + physical Eurorack patch validation.
 * Models connected signal nets across Stackcable passive mult chains so:
 * - Output -> Input is valid
 * - Output -> Stackcable -> Input A + Input B (or daisy-chained Input A -> Input B) is valid
 * - Output -> Output (direct or anywhere in the same Stackcable net) raises an ERROR
 * - Input -> Input (with zero driving Outputs on the net) raises an ERROR
 * - 1/4" vs 3.5mm jack mismatch and 15V DC power inlet raise clear ERRORS
 */
export function validatePatchConnection(
  cables: PatchCable[],
  modulesById: Map<string, ModuleSpec>,
  from: JackRef,
  to: JackRef,
  kind: CableKind,
): PatchValidationResult {
  if (isSameJack(from, to)) {
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'info',
      code: 'same_jack',
      headline: 'Same Jack',
      detail: 'Select a different destination jack to complete the patch.',
    };
  }

  const metaA = getJackMeta(modulesById, from);
  const metaB = getJackMeta(modulesById, to);
  if (!metaA || !metaB) {
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'error',
      headline: 'Unknown Jack',
      detail: 'One of the selected jacks could not be resolved.',
    };
  }

  // 1. Power inlet check (Arturia 15V DC barrel — physically incompatible connector)
  if (metaA.connectorSize === 'dc_barrel' || metaB.connectorSize === 'dc_barrel') {
    const pwr = metaA.connectorSize === 'dc_barrel' ? metaA : metaB;
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'error',
      code: 'power_jack',
      headline: 'Power Inlet (15V DC)',
      detail: `${pwr.fullName} is the case DC power supply barrel jack — a 3.5 mm patch cable cannot plug into power.`,
    };
  }

  // 2. Connector size check (3.5 mm vs 1/4" TRS or Neutrik XLR/1/4" combo jacks)
  if (
    metaA.connectorSize === 'quarter_inch' ||
    metaB.connectorSize === 'quarter_inch' ||
    metaA.connectorSize === 'xlr_combo' ||
    metaB.connectorSize === 'xlr_combo'
  ) {
    const qJack =
      metaA.connectorSize === 'quarter_inch' || metaA.connectorSize === 'xlr_combo' ? metaA : metaB;
    const isXlr = qJack.connectorSize === 'xlr_combo';
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'error',
      code: 'size_mismatch',
      headline: isXlr ? 'Combo XLR / 1/4" Input' : 'Jack Size Mismatch (1/4" vs 3.5 mm)',
      detail: isXlr
        ? `${qJack.fullName} is a Neutrik Combo XLR / 1/4" TRS preamp input for microphones or external instruments (not a 3.5 mm Eurorack patch jack).`
        : `${qJack.fullName} is a 1/4" (6.35 mm) jack. Standard 3.5 mm Eurorack patch cables won't fit without a 3.5 mm-to-1/4" adapter cable.`,
    };
  }

  // 3. Duplicate exact connection check
  const duplicate = cables.some(
    (c) =>
      (isSameJack(c.from, from) && isSameJack(c.to, to)) ||
      (isSameJack(c.from, to) && isSameJack(c.to, from)),
  );
  if (duplicate) {
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'warning',
      code: 'duplicate_cable',
      headline: 'Already Patched',
      detail: `${metaA.fullName} and ${metaB.fullName} are already directly connected.`,
    };
  }

  // 4. Physical occupancy / Stackcable pass-through check on both ends
  const stacks = computeJackStacks(cables);
  const occA = checkJackOccupancy(stacks, from, kind);
  if (!occA.canPlug) {
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'warning',
      code: occA.reasonCode,
      headline: occA.reasonCode === 'max_stack_depth' ? 'Stack Limit Reached' : 'Source Jack Occupied',
      detail: `${metaA.fullName}: ${occA.reasonDetail}`,
    };
  }
  const occB = checkJackOccupancy(stacks, to, kind);
  if (!occB.canPlug) {
    return {
      valid: false,
      canPhysicallyPlug: false,
      severity: 'warning',
      code: occB.reasonCode,
      headline: occB.reasonCode === 'max_stack_depth' ? 'Stack Limit Reached' : 'Target Jack Occupied',
      detail: `${metaB.fullName}: ${occB.reasonDetail}`,
    };
  }

  // 5. Build electrical connected-component net including the proposed cable
  const adj = new Map<string, Set<string>>();
  const keyToRef = new Map<string, JackRef>();
  const addEdge = (a: JackRef, b: JackRef) => {
    const ka = jackKey(a);
    const kb = jackKey(b);
    keyToRef.set(ka, a);
    keyToRef.set(kb, b);
    if (!adj.has(ka)) adj.set(ka, new Set());
    if (!adj.has(kb)) adj.set(kb, new Set());
    adj.get(ka)!.add(kb);
    adj.get(kb)!.add(ka);
  };
  for (const c of cables) {
    addEdge(c.from, c.to);
  }
  addEdge(from, to);

  // BFS from metaA.key to collect the entire electrical net
  const visited = new Set<string>([metaA.key]);
  const queue: string[] = [metaA.key];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nxt of adj.get(cur) ?? []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }

  const netMetas: JackMeta[] = [];
  for (const k of visited) {
    const ref = keyToRef.get(k);
    if (!ref) continue;
    const m = getJackMeta(modulesById, ref);
    if (m) netMetas.push(m);
  }

  const netOutputs = netMetas.filter((m) => m.direction === 'output');
  const netInputs = netMetas.filter((m) => m.direction === 'input');

  // 6. Electrical sanity: Output <-> Output conflict (physically fits in real life, so allow plugging in with a warning!)
  if (netOutputs.length >= 2) {
    const outNames = netOutputs.map((o) => `${o.fullName} (${o.roleTag})`).join(' & ');
    const isStackedConflict = visited.size > 2;
    return {
      valid: false,
      canPhysicallyPlug: true,
      severity: 'error',
      code: 'output_to_output',
      headline: isStackedConflict ? 'Stacked Output Conflict (Out ↔ Out)' : 'Output → Output Conflict',
      detail: isStackedConflict
        ? `Plugged in, but this Stackcable net shorts multiple outputs together (${outNames}) and won't work properly — use a mixer (531 MIX or A-138s) to combine outputs.`
        : `Plugged in, but both ${outNames} are active outputs — patching outputs together won't work properly and can distort or load down circuits. Route both into a mixer instead.`,
    };
  }

  // 7. Electrical sanity: Input <-> Input with zero driving source (physically fits in real life, just passes no signal!)
  if (netOutputs.length === 0 && netInputs.length >= 2) {
    return {
      valid: false,
      canPhysicallyPlug: true,
      severity: 'warning',
      code: 'input_to_input',
      headline: 'Input → Input (No Signal Source)',
      detail: `Plugged in, but both ${metaA.fullName} (${metaA.roleTag}) and ${metaB.fullName} (${metaB.roleTag}) are inputs — neither jack outputs a voltage, so no signal will flow until an Output drives this path.`,
    };
  }

  // 8. Valid connection! Craft helpful Eurorack educational summary
  const sourceOut = netOutputs[0];
  const targetIn =
    metaB.direction === 'input'
      ? metaB
      : metaA.direction === 'input'
        ? metaA
        : netInputs[0];

  const isPassiveMult = netInputs.length >= 2;
  const willInsertUnderStandard = occA.willInsertUnderStandard || occB.willInsertUnderStandard;
  const isSelfPatch = metaA.module.id === metaB.module.id;

  // Check 1V/Oct pitch passive mult tip
  const hasPitchMult =
    isPassiveMult &&
    netInputs.some(
      (n) =>
        n.control.id.toLowerCase().includes('voct') ||
        n.label.toLowerCase().includes('v/oct'),
    );

  if (hasPitchMult) {
    return {
      valid: true,
      canPhysicallyPlug: true,
      severity: 'info',
      headline: `Stackcable Mult · ${sourceOut.label} → ${netInputs.length} Inputs`,
      detail: `Valid passive split, though splitting 1V/Oct pitch CV passively can cause slight voltage droop — buffered mults keep pitch dead-on.`,
      willInsertUnderStandard,
      isPassiveMult,
    };
  }

  if (isPassiveMult) {
    return {
      valid: true,
      canPhysicallyPlug: true,
      severity: 'ok',
      headline: `Stackcable Mult · ${sourceOut.fullName} → ${netInputs.length} Inputs`,
      detail: willInsertUnderStandard
        ? `Stackcable seated underneath existing plug — splitting ${sourceOut.fullName} passively to ${netInputs.length} destinations.`
        : `Passive Stackcable split feeding ${netInputs.length} inputs from ${sourceOut.fullName}.`,
      willInsertUnderStandard,
      isPassiveMult,
    };
  }

  // Cross-domain Eurorack insights (all valid, super educational!)
  if (sourceOut && targetIn) {
    if (sourceOut.domain === 'audio' && targetIn.domain === 'cv') {
      return {
        valid: true,
        canPhysicallyPlug: true,
        severity: 'info',
        headline: 'Valid Cross-Domain (Audio → CV)',
        detail: `${sourceOut.fullName} → ${targetIn.fullName}: Audio-rate modulation / FM!`,
        willInsertUnderStandard,
      };
    }
    if (sourceOut.domain === 'audio' && (targetIn.domain === 'gate' || targetIn.domain === 'clock')) {
      return {
        valid: true,
        canPhysicallyPlug: true,
        severity: 'info',
        headline: 'Valid Cross-Domain (Audio → Gate/Trig)',
        detail: `${sourceOut.fullName} → ${targetIn.fullName}: Audio-rate clocking / triggering.`,
        willInsertUnderStandard,
      };
    }
    if (
      (sourceOut.domain === 'cv' || sourceOut.domain === 'gate' || sourceOut.domain === 'clock') &&
      targetIn.domain === 'audio'
    ) {
      return {
        valid: true,
        canPhysicallyPlug: true,
        severity: 'info',
        headline: 'Valid Cross-Domain (CV/Gate → Audio)',
        detail: `${sourceOut.fullName} → ${targetIn.fullName}: Feeding control voltage or pings into an audio input.`,
        willInsertUnderStandard,
      };
    }
  }

  if (isSelfPatch) {
    return {
      valid: true,
      canPhysicallyPlug: true,
      severity: 'ok',
      headline: `Self-Patch · ${metaA.module.name}`,
      detail: `${metaA.label} → ${metaB.label}: Classic modular self-patching!`,
      willInsertUnderStandard,
    };
  }

  const domainLabel =
    sourceOut?.domain === 'audio'
      ? 'Audio'
      : sourceOut?.domain === 'clock'
        ? 'Clock'
        : sourceOut?.domain === 'gate'
          ? 'Gate/Trigger'
          : 'CV Modulation';

  return {
    valid: true,
    canPhysicallyPlug: true,
    severity: 'ok',
    headline: `Valid ${domainLabel} Patch`,
    detail: `${sourceOut?.fullName ?? metaA.fullName} → ${targetIn?.fullName ?? metaB.fullName}`,
    willInsertUnderStandard,
  };
}

/**
 * Evaluates all currently mounted cables by their live connected electrical nets.
 * Automatically updates as Stackcable chains are built or unplugged (e.g. an In<->In
 * warning clears automatically the moment an Output is stacked into that chain!).
 */
export function evaluateMountedCables(
  cables: PatchCable[],
  modulesById: Map<string, ModuleSpec>,
): Map<string, CableHealthIssue> {
  const issues = new Map<string, CableHealthIssue>();
  if (cables.length === 0) return issues;

  const adj = new Map<string, Set<string>>();
  const keyToRef = new Map<string, JackRef>();
  for (const c of cables) {
    const ka = jackKey(c.from);
    const kb = jackKey(c.to);
    keyToRef.set(ka, c.from);
    keyToRef.set(kb, c.to);
    if (!adj.has(ka)) adj.set(ka, new Set());
    if (!adj.has(kb)) adj.set(kb, new Set());
    adj.get(ka)!.add(kb);
    adj.get(kb)!.add(ka);
  }

  // Compute connected-component health per jack key
  const jackIssue = new Map<string, CableHealthIssue | null>();
  for (const startKey of adj.keys()) {
    if (jackIssue.has(startKey)) continue;

    const comp: string[] = [];
    const visited = new Set<string>([startKey]);
    const queue = [startKey];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nxt of adj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    const metas: JackMeta[] = [];
    for (const k of comp) {
      const ref = keyToRef.get(k);
      if (!ref) continue;
      const m = getJackMeta(modulesById, ref);
      if (m) metas.push(m);
    }

    const outputs = metas.filter((m) => m.direction === 'output');
    const inputs = metas.filter((m) => m.direction === 'input');

    let issue: CableHealthIssue | null = null;
    if (outputs.length >= 2) {
      issue = {
        severity: 'error',
        code: 'output_to_output',
        shortTag: 'OUT ↔ OUT',
        detail: `Output conflict (${outputs.map((o) => o.fullName).join(' & ')}) — outputs shouldn't be patched together without a mixer.`,
      };
    } else if (outputs.length === 0 && inputs.length >= 2) {
      issue = {
        severity: 'warning',
        code: 'input_to_input',
        shortTag: 'NO SOURCE',
        detail: `No signal source — only inputs are connected on this patch.`,
      };
    }

    for (const k of comp) {
      jackIssue.set(k, issue);
    }
  }

  for (const c of cables) {
    const iss = jackIssue.get(jackKey(c.from)) ?? jackIssue.get(jackKey(c.to));
    if (iss) {
      issues.set(c.id, iss);
    }
  }

  return issues;
}

/**
 * Generates an authentic, musical starter patch for the user's RackBrute 6U demonstrating
 * both standard 3.5 mm cables AND Tiptop-style Stackcable passive mults.
 */
export function createStarterPatch(modulesById: Map<string, ModuleSpec>): PatchCable[] {
  const candidates: Array<{
    from: JackRef;
    to: JackRef;
    kind: CableKind;
    color: string;
    slackFactor: number;
  }> = [
    // Stackcable clock mult: Pam's Out 1 -> Plaits Trig + Sample Drum Trig A
    {
      from: { moduleId: 'alm-pamelas-new-workout', controlId: 'out_1' },
      to: { moduleId: 'mutable-instruments-plaits', controlId: 'trig_in' },
      kind: 'stackcable',
      color: '#eab308',
      slackFactor: 0.96,
    },
    {
      from: { moduleId: 'alm-pamelas-new-workout', controlId: 'out_1' },
      to: { moduleId: 'erica-synths-sample-drum', controlId: 'trig_a' },
      kind: 'standard',
      color: '#ea580c',
      slackFactor: 1.06,
    },
    // Stackcable LFO mult: øchd LFO 1 -> Plaits Timbre + Beads Density
    {
      from: { moduleId: 'divkid-instruo-ochd', controlId: 'lfo_1' },
      to: { moduleId: 'mutable-instruments-plaits', controlId: 'timbre_in' },
      kind: 'stackcable',
      color: '#2563eb',
      slackFactor: 1.02,
    },
    {
      from: { moduleId: 'divkid-instruo-ochd', controlId: 'lfo_1' },
      to: { moduleId: 'mutable-instruments-beads', controlId: 'cv_dens' },
      kind: 'standard',
      color: '#0d9488',
      slackFactor: 1.12,
    },
    // Voice audio chain: Plaits Out -> QPAS L In -> Beads IN L -> Roland 531 Ch 1
    {
      from: { moduleId: 'mutable-instruments-plaits', controlId: 'main_out' },
      to: { moduleId: 'make-noise-qpas', controlId: 'l_in' },
      kind: 'standard',
      color: '#d93829',
      slackFactor: 0.94,
    },
    {
      from: { moduleId: 'make-noise-qpas', controlId: 'lp_l' },
      to: { moduleId: 'mutable-instruments-beads', controlId: 'in_l' },
      kind: 'standard',
      color: '#9333ea',
      slackFactor: 1.08,
    },
    {
      from: { moduleId: 'mutable-instruments-beads', controlId: 'out_l' },
      to: { moduleId: 'roland-system-500-531', controlId: 'sig_1' },
      kind: 'standard',
      color: '#16a34a',
      slackFactor: 1.0,
    },
  ];

  const validList: PatchCable[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (getJackMeta(modulesById, c.from) && getJackMeta(modulesById, c.to)) {
      validList.push({
        id: `starter-${i + 1}`,
        ...c,
      });
    }
  }
  return validList;
}
