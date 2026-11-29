import { ARTURIA_RACKBRUTE_6U_POWER_MODULE } from './arturiaRackBrute6U.ts'
import { BENCHMARK_MODULES } from './benchmarkModules.ts'
import { EXTRA_LIBRARY_MODULES } from './libraryModules.ts'
import { USER_RACK_MODULES } from './userRackModules.ts'
import type { ModuleSpec } from '../schema/module.ts'
import type { PatchCable } from '../schema/patchCables.ts'
import type { RackPlacement } from '../schema/rackLayout.ts'

export const BRUCE_MODULES: ModuleSpec[] = [
  ARTURIA_RACKBRUTE_6U_POWER_MODULE,
  ...BENCHMARK_MODULES,
  ...USER_RACK_MODULES,
  ...EXTRA_LIBRARY_MODULES,
]

/** Exact physical layout of Bruce Blay's Arturia RackBrute 6U + Buchla 296t on the studio desk */
export const BRUCE_DEFAULT_LAYOUT: RackPlacement[] = [
  { moduleId: 'arturia-rackbrute-6u-power', location: 'rack', row: 0, startHp: 0, locked: true },
  { moduleId: 'alm-pamelas-new-workout', location: 'rack', row: 0, startHp: 5, locked: false },
  { moduleId: 'erica-synths-sample-drum', location: 'rack', row: 0, startHp: 13, locked: false },
  { moduleId: 'divkid-instruo-ochd', location: 'rack', row: 0, startHp: 27, locked: false },
  { moduleId: 'mutable-instruments-plaits', location: 'rack', row: 0, startHp: 32, locked: false },
  { moduleId: 'doepfer-a138s', location: 'rack', row: 0, startHp: 44, locked: false },
  { moduleId: 'happy-nerding-fx-aid', location: 'rack', row: 0, startHp: 52, locked: false },
  { moduleId: 'mutable-instruments-beads', location: 'rack', row: 0, startHp: 56, locked: false },
  { moduleId: 'make-noise-qpas', location: 'rack', row: 0, startHp: 70, locked: false },
  { moduleId: 'mutable-instruments-ears', location: 'rack', row: 1, startHp: 0, locked: false },
  { moduleId: 'befaco-instrument-interface-v2', location: 'rack', row: 1, startHp: 4, locked: false },
  { moduleId: 'doepfer-a177-2', location: 'rack', row: 1, startHp: 24, locked: false },
  { moduleId: 'make-noise-maths', location: 'rack', row: 1, startHp: 28, locked: false },
  { moduleId: 'intellijel-multigrain', location: 'rack', row: 1, startHp: 48, locked: false },
  { moduleId: 'roland-system-500-531', location: 'rack', row: 1, startHp: 68, locked: false },
  {
    moduleId: 'tiptop-buchla-296t',
    location: 'desk',
    row: 1,
    startHp: 0,
    deskX: -4.22,
    deskZ: 156.03,
    locked: false,
  },
]

/** Bruce's active 8-cable patch */
export const BRUCE_DEFAULT_PATCHES: PatchCable[] = [
  {
    id: 'cable-beads-l-531-1',
    from: { moduleId: 'mutable-instruments-beads', controlId: 'out_l' },
    to: { moduleId: 'roland-system-500-531', controlId: 'sig_1' },
    kind: 'standard',
    color: '#2563eb',
    slackFactor: 0.92,
  },
  {
    id: 'cable-beads-r-531-2',
    from: { moduleId: 'mutable-instruments-beads', controlId: 'out_r' },
    to: { moduleId: 'roland-system-500-531', controlId: 'sig_2' },
    kind: 'standard',
    color: '#16a34a',
    slackFactor: 1.095,
  },
  {
    id: 'cable-pam8-maths-rise',
    from: { moduleId: 'alm-pamelas-new-workout', controlId: 'out_8' },
    to: { moduleId: 'make-noise-maths', controlId: 'ch1_rise_cv' },
    kind: 'standard',
    color: '#9333ea',
    slackFactor: 0.97,
  },
  {
    id: 'cable-pam4-sd-triga',
    from: { moduleId: 'alm-pamelas-new-workout', controlId: 'out_4' },
    to: { moduleId: 'erica-synths-sample-drum', controlId: 'trig_a' },
    kind: 'standard',
    color: '#0d9488',
    slackFactor: 1.145,
  },
  {
    id: 'cable-qpas-plaits',
    from: { moduleId: 'make-noise-qpas', controlId: 'r_in' },
    to: { moduleId: 'mutable-instruments-plaits', controlId: 'main_out' },
    kind: 'standard',
    color: '#0d9488',
    slackFactor: 1.145,
  },
  {
    id: 'cable-ochd-a138s',
    from: { moduleId: 'divkid-instruo-ochd', controlId: 'lfo_4' },
    to: { moduleId: 'doepfer-a138s', controlId: 'in_1' },
    kind: 'standard',
    color: '#eab308',
    slackFactor: 1.145,
  },
  {
    id: 'cable-sd-trigb-pam7',
    from: { moduleId: 'erica-synths-sample-drum', controlId: 'trig_b' },
    to: { moduleId: 'alm-pamelas-new-workout', controlId: 'out_7' },
    kind: 'standard',
    color: '#0d9488',
    slackFactor: 1.145,
  },
  {
    id: 'cable-531-a138s-outl',
    from: { moduleId: 'roland-system-500-531', controlId: 'sig_4' },
    to: { moduleId: 'doepfer-a138s', controlId: 'out_l' },
    kind: 'standard',
    color: '#d93829',
    slackFactor: 1.045,
  },
]
