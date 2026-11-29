import baggieImg from '../assets/props/baggie.png'
import candleImg from '../assets/props/candle.webp'
import capoImg from '../assets/props/capo.webp'
import coasterImg from '../assets/props/coaster.webp'
import d20Img from '../assets/props/d20.webp'
import dieImg from '../assets/props/die.webp'
import keycapImg from '../assets/props/keycap.webp'
import pencilImg from '../assets/props/pencil.webp'
import succulentImg from '../assets/props/succulent.webp'
import teaImg from '../assets/props/tea.webp'

export const PROP_CATALOG = [
  { id: 'succulent', label: 'succulent', image: succulentImg, mm: 60, aspect: 1, kind: 'static' as const },
  { id: 'candle', label: 'candle', image: candleImg, mm: 54, aspect: 1, kind: 'static' as const },
  { id: 'tea', label: 'mug of tea', image: teaImg, mm: 112, aspect: 0.78, kind: 'static' as const },
  { id: 'coaster', label: 'coaster', image: coasterImg, mm: 108, aspect: 1, kind: 'static' as const },
  { id: 'baggie', label: 'fun baggie', image: baggieImg, mm: 40, aspect: 1.2, kind: 'static' as const },
  { id: 'die', label: 'red die', image: dieImg, mm: 16, aspect: 1, kind: 'd6' as const },
  { id: 'd20', label: 'd20', image: d20Img, mm: 27, aspect: 1, kind: 'd20' as const },
  { id: 'pencil', label: 'pencil', image: pencilImg, mm: 165, aspect: 0.075, kind: 'static' as const },
  { id: 'keycap', label: 'esc keycap', image: keycapImg, mm: 18, aspect: 1, kind: 'static' as const },
  { id: 'capo', label: 'guitar capo', image: capoImg, mm: 84, aspect: 0.85, kind: 'static' as const },
] as const

export type PropId = (typeof PROP_CATALOG)[number]['id']

export interface PlacedProp {
  id: PropId
  /** degrees */
  rot: number
  /** world units on the 3D tabletop (1 unit = 1 cm) */
  x3d: number
  z3d: number
  /** rolled face for dice (1..6 or 1..20) */
  face?: number
}

const PROP_MAP = new Map<PropId, (typeof PROP_CATALOG)[number]>(PROP_CATALOG.map((p) => [p.id, p]))
const PROPS_KEY = 'modular:deskProps.v1'
const PROPS_ON_KEY = 'modular:deskPropsOn.v1'

export const PROP_EXTENTS_3D: Record<PropId, { halfW: number; halfD: number; rad: number }> = {
  succulent: { halfW: 3.1, halfD: 3.1, rad: 3.2 },
  candle: { halfW: 2.8, halfD: 2.8, rad: 2.9 },
  tea: { halfW: 5.5, halfD: 4.7, rad: 5.0 },
  coaster: { halfW: 5.4, halfD: 5.4, rad: 5.7 },
  baggie: { halfW: 2.05, halfD: 2.45, rad: 2.4 },
  die: { halfW: 0.9, halfD: 0.9, rad: 1.0 },
  d20: { halfW: 1.55, halfD: 1.55, rad: 1.65 },
  pencil: { halfW: 8.3, halfD: 0.55, rad: 4.2 },
  keycap: { halfW: 1.0, halfD: 1.0, rad: 1.1 },
  capo: { halfW: 4.3, halfD: 3.4, rad: 3.9 },
}

export const rollFace = (id: PropId, avoid?: number): number | undefined => {
  const max = id === 'die' ? 6 : id === 'd20' ? 20 : 0
  if (!max) return undefined
  let v = 1 + Math.floor(Math.random() * max)
  if (avoid !== undefined && v === avoid) v = (v % max) + 1
  return v
}

function extents(halfW: number, halfD: number, rotDeg: number) {
  const a = (rotDeg * Math.PI) / 180
  return {
    rx: Math.abs(Math.cos(a)) * halfW + Math.abs(Math.sin(a)) * halfD,
    rz: Math.abs(Math.sin(a)) * halfW + Math.abs(Math.cos(a)) * halfD,
  }
}

export function readPropsEnabled(): boolean {
  try {
    return localStorage.getItem(PROPS_ON_KEY) !== '0'
  } catch {
    return true
  }
}

export function savePropsEnabled(on: boolean) {
  try {
    localStorage.setItem(PROPS_ON_KEY, on ? '1' : '0')
  } catch {
    /* private mode */
  }
}

export function readSavedProps(): PlacedProp[] | null {
  try {
    const raw = localStorage.getItem(PROPS_KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const seen = new Set<PropId>()
    const out: PlacedProp[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const { id, rot, face, x3d, z3d } = item as Record<string, unknown>
      if (typeof id !== 'string' || !PROP_MAP.has(id as PropId) || seen.has(id as PropId)) continue
      seen.add(id as PropId)
      const pid = id as PropId
      const maxFace = pid === 'die' ? 6 : pid === 'd20' ? 20 : 0
      const validFace =
        maxFace > 0
          ? typeof face === 'number' && Number.isInteger(face) && face >= 1 && face <= maxFace
            ? face
            : rollFace(pid)
          : undefined
      out.push({
        id: pid,
        rot: typeof rot === 'number' && Number.isFinite(rot) ? rot : 0,
        x3d: typeof x3d === 'number' && Number.isFinite(x3d) ? Math.max(-56, Math.min(56, x3d)) : 36,
        z3d: typeof z3d === 'number' && Number.isFinite(z3d) ? Math.max(-30, Math.min(30, z3d)) : 12,
        ...(validFace !== undefined ? { face: validFace } : {}),
      })
    }
    return out
  } catch {
    return null
  }
}

export function saveProps(props: PlacedProp[]) {
  try {
    localStorage.setItem(PROPS_KEY, JSON.stringify(props))
  } catch {
    /* private mode */
  }
}

export function makeCoasterUnderTea(tea: PlacedProp): PlacedProp {
  const rot = Math.round((Math.random() - 0.5) * 14)
  return {
    id: 'coaster',
    rot,
    x3d: tea.x3d,
    z3d: tea.z3d,
  }
}

/**
 * Curated studio desk clutter framed cleanly around the 48.4 cm Arturia RackBrute 6U
 * (x in [-27, +27], z in [-16, +5]) and the 26.4 cm Buchla 296t (x in [-14, +13.5], z in [5, 19])
 * on the 128 × 72 cm walnut workbench.
 */
export function createInitialProps(): PlacedProp[] {
  return [
    { id: 'succulent', x3d: -36.5, z3d: -4.0, rot: -18 },
    { id: 'coaster', x3d: 36.5, z3d: -2.0, rot: 6 },
    { id: 'tea', x3d: 36.5, z3d: -2.0, rot: -24 },
    { id: 'candle', x3d: -33.5, z3d: 12.5, rot: 14 },
    { id: 'pencil', x3d: 26.5, z3d: 14.0, rot: 74 },
    { id: 'die', x3d: 18.8, z3d: 19.2, rot: 28, face: 5 },
    { id: 'keycap', x3d: -20.5, z3d: 17.8, rot: -14 },
  ]
}

/** Pick a collision-free 3D world (x3d, z3d, rot) around the RackBrute 6U + Buchla 296t + lamp. */
export function randomSafeSpot3D(
  id: PropId,
  existing: PlacedProp[],
): { x3d: number; z3d: number; rot: number } {
  const ext = PROP_EXTENTS_3D[id]

  // Keep clear of architect desk lamp base at (-54, 0, -24), radius ~8.5 cm
  const hitsLamp = (x: number, z: number) => Math.hypot(x - -54, z - -24) < 8.5 + ext.rad

  // Keep clear of Arturia RackBrute 6U footprint (x in [-28, 28], z in [-17, 6])
  // and Buchla 296t resting flat on desk (x in [-15.2, 14.5], z in [4.5, 19.5])
  const hitsGear = (x: number, z: number, rotDeg: number) => {
    const { rx, rz } = extents(ext.halfW, ext.halfD, rotDeg)
    const inRack = x + rx > -28.2 && x - rx < 28.2 && z + rz > -17.0 && z - rz < 6.2
    const inBuchla = x + rx > -15.4 && x - rx < 14.6 && z + rz > 4.4 && z - rz < 19.8
    return inRack || inBuchla
  }

  const hitsOther = (x: number, z: number) =>
    existing.some((o) => {
      if (id === 'tea' && o.id === 'coaster') return false
      if (id === 'coaster' && o.id === 'tea') return false
      const oe = PROP_EXTENTS_3D[o.id]
      return Math.hypot(x - o.x3d, z - o.z3d) < ext.rad + oe.rad + 1.5
    })

  const isLong = ext.halfW > ext.halfD * 3
  const bands: { x0: number; x1: number; z0: number; z1: number; vertical: boolean; weight: number }[] = [
    // Right flank of RackBrute & Buchla 296t (always clearly visible in hero desk view)
    { x0: 30.5 + ext.halfD, x1: 52 - ext.rad, z0: -18 + ext.rad, z1: 24 - ext.rad, vertical: isLong, weight: 5 },
    // Left flank of RackBrute & Buchla 296t (clear of lamp at -54, -24)
    { x0: -48 + ext.rad, x1: -30.5 - ext.halfD, z0: -11 + ext.rad, z1: 24 - ext.rad, vertical: isLong, weight: 4 },
    // Front-right pocket next to Buchla 296t
    { x0: 16.5 + ext.halfD, x1: 36 - ext.rad, z0: 8.5 + ext.halfD, z1: 26 - ext.halfD, vertical: isLong, weight: 4 },
    // Front-left pocket next to Buchla 296t
    { x0: -34 + ext.rad, x1: -17.2 - ext.halfD, z0: 8.5 + ext.halfD, z1: 26 - ext.halfD, vertical: isLong, weight: 4 },
    // Foreground strip in front of Buchla 296t
    { x0: -26, x1: 26, z0: 21.0 + ext.halfD, z1: 30.0 - ext.halfD, vertical: false, weight: 2 },
  ].filter((b) => b.x1 > b.x0 + 0.5 && b.z1 > b.z0 + 0.5)

  const totalW = bands.reduce((s, b) => s + b.weight, 0)
  let best = { x3d: 35, z3d: 14, rot: 0, score: Infinity }

  for (let i = 0; i < 180; i++) {
    let r = Math.random() * totalW
    let b = bands[0]
    for (const cand of bands) {
      r -= cand.weight
      if (r <= 0) {
        b = cand
        break
      }
    }
    const x = b.x0 + Math.random() * (b.x1 - b.x0)
    const z = b.z0 + Math.random() * (b.z1 - b.z0)
    const rot = b.vertical
      ? (Math.random() > 0.5 ? 90 : -90) + Math.round((Math.random() - 0.5) * 26)
      : id === 'coaster'
        ? Math.round((Math.random() - 0.5) * 20)
        : Math.round((Math.random() - 0.5) * 90)

    const inGear = hitsGear(x, z, rot)
    const inLamp = hitsLamp(x, z)
    const inOther = hitsOther(x, z)
    const outTable = Math.abs(x) + ext.rad > 56 || Math.abs(z) + ext.rad > 31
    if (!inGear && !inLamp && !inOther && !outTable) {
      return { x3d: x, z3d: z, rot }
    }
    const score = (inGear ? 100 : 0) + (inLamp ? 80 : 0) + (outTable ? 60 : 0) + (inOther ? 25 : 0)
    if (score < best.score) best = { x3d: x, z3d: z, rot, score }
  }
  return { x3d: best.x3d, z3d: best.z3d, rot: best.rot }
}

export function spawnProp(id: PropId, existing: PlacedProp[]): PlacedProp {
  if (id === 'tea') {
    const coaster = existing.find((p) => p.id === 'coaster')
    if (coaster) {
      return {
        id: 'tea',
        x3d: coaster.x3d,
        z3d: coaster.z3d,
        rot: Math.round((Math.random() - 0.5) * 28),
      }
    }
  }
  const spot = randomSafeSpot3D(id, existing)
  const face = rollFace(id)
  return {
    id,
    x3d: spot.x3d,
    z3d: spot.z3d,
    rot: spot.rot,
    ...(face !== undefined ? { face } : {}),
  }
}

export function scatterProps(props: PlacedProp[]): PlacedProp[] {
  const hasCoaster = props.some((p) => p.id === 'coaster')
  const ordered = hasCoaster
    ? [...props.filter((p) => p.id !== 'tea'), ...props.filter((p) => p.id === 'tea')]
    : props
  const placed: PlacedProp[] = []
  for (const p of ordered) {
    if (p.id === 'tea' && hasCoaster) {
      const coaster = placed.find((o) => o.id === 'coaster')
      if (coaster) {
        placed.push({
          id: 'tea',
          x3d: coaster.x3d,
          z3d: coaster.z3d,
          rot: Math.round((Math.random() - 0.5) * 28),
        })
        continue
      }
    }
    const spot = randomSafeSpot3D(p.id, placed)
    const face = rollFace(p.id, p.face)
    placed.push({
      id: p.id,
      x3d: spot.x3d,
      z3d: spot.z3d,
      rot: spot.rot,
      ...(face !== undefined ? { face } : {}),
    })
  }
  return placed
}
