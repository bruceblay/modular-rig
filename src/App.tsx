import { useCallback, useEffect, useRef, useState } from 'react'
import {
  HardwareInteractionContext,
  type ActiveControlReadout,
} from './components3d/interaction.ts'
import {
  BRUCE_DEFAULT_LAYOUT,
  BRUCE_DEFAULT_PATCHES,
  BRUCE_MODULES,
} from './data/bruceRig.ts'
import {
  PATCH_CABLE_COLORS,
  type CableKind,
  type JackRef,
  type PatchCable,
  type PatchValidationResult,
  type PatchWarningBanner,
} from './schema/patchCables.ts'
import type { RackPlacement } from './schema/rackLayout.ts'
import {
  ModularStudioScene,
  type CameraPreset,
  type SurfaceMode,
} from './scene3d/ModularStudioScene.tsx'
import {
  createInitialProps,
  makeCoasterUnderTea,
  readPropsEnabled,
  readSavedProps,
  saveProps,
  savePropsEnabled,
  scatterProps,
  spawnProp,
  type PlacedProp,
  type PropId,
} from './ui/deskProps.ts'
import { SideDrawer } from './ui/SideDrawer.tsx'

const SURFACE_KEY = 'modular.surface.v1'
const IS_OG = new URLSearchParams(window.location.search).has('og')

function readSurface(): SurfaceMode {
  try {
    const v = localStorage.getItem(SURFACE_KEY)
    return v === 'studio' || v === 'wood' ? v : 'wood'
  } catch {
    return 'wood'
  }
}

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'desk', label: 'desk' },
  { id: 'front', label: 'front' },
  { id: 'buchla', label: '296t' },
  { id: 'low', label: 'low' },
  { id: 'rear', label: 'rear' },
]

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [surface, setSurfaceState] = useState<SurfaceMode>(readSurface)
  const [nightOn, setNightOn] = useState(false)
  const [wireframeMode, setWireframeMode] = useState(false)
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('desk')
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0)

  const [placements, setPlacements] = useState<RackPlacement[]>(() =>
    BRUCE_DEFAULT_LAYOUT.map((p) => ({ ...p })),
  )
  const [patchCables, setPatchCables] = useState<PatchCable[]>(() =>
    BRUCE_DEFAULT_PATCHES.map((c) => ({ ...c })),
  )
  const [cablesVisible, setCablesVisible] = useState(true)
  const [arrangeMode, setArrangeMode] = useState(false)
  const [colorIdx, setColorIdx] = useState(0)

  const [propsOn, setPropsOnState] = useState<boolean>(readPropsEnabled)
  const [deskProps, setDeskProps] = useState<PlacedProp[]>(() => {
    return readSavedProps() ?? createInitialProps()
  })

  const [cameraLocked, setCameraLocked] = useState(false)
  const [activeControl, setActiveControl] = useState<ActiveControlReadout | null>(null)
  const [patchNotice, setPatchNotice] = useState<PatchWarningBanner | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  const setSurface = useCallback((next: SurfaceMode) => {
    setSurfaceState(next)
    if (next === 'studio') setNightOn(false)
    try {
      localStorage.setItem(SURFACE_KEY, next)
    } catch {
      // ignore
    }
  }, [])

  const setPropsOn = useCallback((on: boolean) => {
    setPropsOnState(on)
    savePropsEnabled(on)
  }, [])

  useEffect(() => {
    saveProps(deskProps)
  }, [deskProps])

  const handleToggleProp = useCallback((id: PropId) => {
    setDeskProps((cur) => {
      if (cur.some((p) => p.id === id)) return cur.filter((p) => p.id !== id)
      if (id === 'tea') {
        const existingCoaster = cur.find((p) => p.id === 'coaster')
        if (existingCoaster) {
          return [
            ...cur,
            {
              id: 'tea',
              x3d: existingCoaster.x3d,
              z3d: existingCoaster.z3d,
              rot: Math.round((Math.random() - 0.5) * 28),
            },
          ]
        }
        const coaster = spawnProp('coaster', cur)
        const tea: PlacedProp = {
          id: 'tea',
          x3d: coaster.x3d,
          z3d: coaster.z3d,
          rot: Math.round((Math.random() - 0.5) * 28),
        }
        return [...cur, coaster, tea]
      }
      if (id === 'coaster') {
        const teaIdx = cur.findIndex((p) => p.id === 'tea')
        if (teaIdx >= 0) {
          const next = cur.slice()
          next.splice(teaIdx, 0, makeCoasterUnderTea(cur[teaIdx]))
          return next
        }
      }
      return [...cur, spawnProp(id, cur)]
    })
  }, [])

  const handleScatterProps = useCallback(() => {
    setDeskProps((cur) => scatterProps(cur))
  }, [])

  const handleClearProps = useCallback(() => {
    setDeskProps([])
  }, [])

  const toggleNight = useCallback(() => {
    setNightOn((v) => !v)
  }, [])

  const handlePatchWarning = useCallback((banner: PatchWarningBanner) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    setPatchNotice(banner)
    noticeTimerRef.current = window.setTimeout(() => {
      setPatchNotice(null)
      noticeTimerRef.current = null
    }, 4500)
  }, [])

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
    }
  }, [])

  const handleAddPatchCable = useCallback(
    (
      from: JackRef,
      to: JackRef,
      _validation: PatchValidationResult,
      override?: { kind: CableKind; color: string },
    ) => {
      const color =
        override?.color ?? PATCH_CABLE_COLORS[colorIdx % PATCH_CABLE_COLORS.length].hex
      const kind = override?.kind ?? 'standard'
      const slackFactor = 0.94 + ((patchCables.length * 7) % 9) * 0.024
      setPatchCables((prev) => [
        ...prev,
        {
          id: `cable-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from,
          to,
          kind,
          color,
          slackFactor,
        },
      ])
      if (!override) setColorIdx((i) => (i + 1) % PATCH_CABLE_COLORS.length)
      if (!cablesVisible) setCablesVisible(true)
    },
    [colorIdx, patchCables.length, cablesVisible],
  )

  const handleRemovePatchCable = useCallback((cableId: string) => {
    setPatchCables((prev) => prev.filter((c) => c.id !== cableId))
  }, [])

  const handleResetPatch = useCallback(() => {
    setPatchCables(BRUCE_DEFAULT_PATCHES.map((c) => ({ ...c })))
    setCablesVisible(true)
  }, [])

  const handleClearPatch = useCallback(() => {
    setPatchCables([])
  }, [])

  const handleResetLayout = useCallback(() => {
    setPlacements(BRUCE_DEFAULT_LAYOUT.map((p) => ({ ...p })))
  }, [])

  const activeCableColor = PATCH_CABLE_COLORS[colorIdx % PATCH_CABLE_COLORS.length].hex

  return (
    <HardwareInteractionContext.Provider
      value={{ setCameraLocked, setActiveControl }}
    >
      <div
        className={`studio3d ${surface === 'wood' ? 'is-wood' : ''} ${
          wireframeMode ? 'is-wireframe' : ''
        }`}
      >
        <ModularStudioScene
          modules={BRUCE_MODULES}
          placements={placements}
          patchCables={patchCables}
          cablesVisible={cablesVisible}
          arrangeMode={arrangeMode}
          surface={surface}
          nightOn={nightOn}
          wireframeMode={wireframeMode}
          propsOn={propsOn}
          deskProps={deskProps}
          cameraLocked={cameraLocked}
          cameraPreset={cameraPreset}
          cameraPresetNonce={cameraPresetNonce}
          activeCableColor={activeCableColor}
          onToggleNight={toggleNight}
          onUpdateProps={setDeskProps}
          onSetCameraLocked={setCameraLocked}
          onCommitPlacements={setPlacements}
          onAddPatchCable={handleAddPatchCable}
          onRemovePatchCable={handleRemovePatchCable}
          onPatchWarning={handlePatchWarning}
        />

        {/* Minimal floating readout pill while touching a knob, fader, switch, or jack */}
        {activeControl && (
          <div className="hud-pill" aria-live="polite">
            <span className={`hud-dot ${activeControl.state === 'active' ? 'active' : ''}`} />
            {activeControl.moduleName && (
              <span className="hud-mod">{activeControl.moduleName}</span>
            )}
            <span className="hud-label">{activeControl.label}</span>
            <span className="hud-val">{activeControl.formattedValue}</span>
          </div>
        )}

        {/* Brief subtle notice if a visitor patches an incompatible or conflicting jack */}
        {!activeControl && patchNotice && (
          <div className={`hud-pill hud-pill--${patchNotice.severity}`} role="status">
            <span className="hud-dot active" />
            <span className="hud-label">{patchNotice.headline}</span>
          </div>
        )}

        {/* Minimal bottom camera angle bar (hidden in ?og capture mode) */}
        {!IS_OG && (
          <div className="cam-bar" role="group" aria-label="camera angles">
            {CAMERA_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={cameraPreset === p.id ? 'on' : ''}
                onClick={() => {
                  setCameraPreset(p.id)
                  setCameraPresetNonce((n) => n + 1)
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Minimal top-right hamburger drawer (hidden in ?og capture mode) */}
        {!IS_OG && (
          <SideDrawer
            open={drawerOpen}
            onOpen={() => setDrawerOpen(true)}
            onClose={() => setDrawerOpen(false)}
            surface={surface}
            onSurface={setSurface}
            wireframeMode={wireframeMode}
            onWireframeMode={setWireframeMode}
            cablesVisible={cablesVisible}
            onCablesVisible={setCablesVisible}
            cableCount={patchCables.length}
            onResetPatch={handleResetPatch}
            onClearPatch={handleClearPatch}
            arrangeMode={arrangeMode}
            onArrangeMode={setArrangeMode}
            onResetLayout={handleResetLayout}
            propsOn={propsOn}
            onPropsOn={setPropsOn}
            deskProps={deskProps}
            onToggleProp={handleToggleProp}
            onScatterProps={handleScatterProps}
            onClearProps={handleClearProps}
          />
        )}
      </div>
    </HardwareInteractionContext.Provider>
  )
}
