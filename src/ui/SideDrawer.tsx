import { useEffect } from 'react'
import { PROP_CATALOG, type PlacedProp, type PropId } from './deskProps.ts'
import type { SurfaceMode } from '../scene3d/ModularStudioScene.tsx'

export function SideDrawer({
  open,
  onOpen,
  onClose,
  surface,
  onSurface,
  wireframeMode,
  onWireframeMode,
  cablesVisible,
  onCablesVisible,
  cableCount,
  onResetPatch,
  onClearPatch,
  arrangeMode,
  onArrangeMode,
  onResetLayout,
  propsOn,
  onPropsOn,
  deskProps,
  onToggleProp,
  onScatterProps,
  onClearProps,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  surface: SurfaceMode
  onSurface: (next: SurfaceMode) => void
  wireframeMode: boolean
  onWireframeMode: (on: boolean) => void
  cablesVisible: boolean
  onCablesVisible: (on: boolean) => void
  cableCount: number
  onResetPatch: () => void
  onClearPatch: () => void
  arrangeMode: boolean
  onArrangeMode: (on: boolean) => void
  onResetLayout: () => void
  propsOn: boolean
  onPropsOn: (on: boolean) => void
  deskProps: PlacedProp[]
  onToggleProp: (id: PropId) => void
  onScatterProps: () => void
  onClearProps: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const activePropIds = new Set(deskProps.map((p) => p.id))
  const isDarkToggle = wireframeMode || surface === 'wood'

  return (
    <>
      <button
        type="button"
        className={`menu-toggle ${isDarkToggle ? 'dark' : 'light'}`}
        aria-label="open menu"
        aria-expanded={open}
        aria-controls="side-drawer"
        onClick={onOpen}
      >
        <svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true">
          <path d="M1 2h18M1 7h18M1 12h18" />
        </svg>
      </button>

      <div
        className={`drawer-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="side-drawer"
        className={`drawer ${open ? 'open' : ''}`}
        aria-label="rig settings"
        aria-hidden={!open}
      >
        <header className="drawer-head">
          <span className="drawer-brand">MODULAR RIG</span>
          <button
            type="button"
            className="lid-close"
            aria-label="close"
            tabIndex={open ? 0 : -1}
            onClick={onClose}
          >
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" />
            </svg>
          </button>
        </header>

        <section className="drawer-section">
          <h3 className="drawer-label">room</h3>

          <div className="drawer-row">
            <span className="drawer-row-label">surface</span>
            <div className="seg-control" role="radiogroup" aria-label="table surface">
              {(['studio', 'wood'] as SurfaceMode[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={surface === s}
                  tabIndex={open ? 0 : -1}
                  className={surface === s ? 'on' : ''}
                  onClick={() => onSurface(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <label className="drawer-toggle">
            <span className="drawer-row-label">wireframe</span>
            <input
              type="checkbox"
              checked={wireframeMode}
              tabIndex={open ? 0 : -1}
              onChange={(e) => onWireframeMode(e.target.checked)}
            />
            <span className="drawer-switch" />
          </label>
        </section>

        <section className="drawer-section drawer-divider">
          <div className="drawer-section-head">
            <h3 className="drawer-label">patch cables ({cableCount})</h3>
            <div className="drawer-mini-actions">
              <button
                type="button"
                className="drawer-link"
                tabIndex={open ? 0 : -1}
                onClick={onResetPatch}
              >
                reset
              </button>
              <button
                type="button"
                className="drawer-link"
                disabled={cableCount === 0}
                tabIndex={open ? 0 : -1}
                onClick={onClearPatch}
              >
                clear
              </button>
            </div>
          </div>

          <label className="drawer-toggle flush">
            <span className="drawer-row-label">show cables</span>
            <input
              type="checkbox"
              checked={cablesVisible}
              tabIndex={open ? 0 : -1}
              onChange={(e) => onCablesVisible(e.target.checked)}
            />
            <span className="drawer-switch" />
          </label>

          <p className="drawer-note">
            Drag any knob, fader, or switch. Drag between jacks to patch, or click a plugged jack to
            unplug.
          </p>
        </section>

        <section className="drawer-section drawer-divider">
          <div className="drawer-section-head">
            <h3 className="drawer-label">rack</h3>
            <div className="drawer-mini-actions">
              <button
                type="button"
                className="drawer-link"
                tabIndex={open ? 0 : -1}
                onClick={onResetLayout}
              >
                reset layout
              </button>
            </div>
          </div>

          <label className="drawer-toggle flush">
            <span className="drawer-row-label">rearrange modules</span>
            <input
              type="checkbox"
              checked={arrangeMode}
              tabIndex={open ? 0 : -1}
              onChange={(e) => onArrangeMode(e.target.checked)}
            />
            <span className="drawer-switch" />
          </label>
        </section>

        <section className="drawer-section drawer-divider">
          <div className="drawer-section-head">
            <h3 className="drawer-label">desk</h3>
            <div className="drawer-mini-actions">
              <button
                type="button"
                className="drawer-link"
                disabled={!propsOn || deskProps.length === 0}
                tabIndex={open ? 0 : -1}
                onClick={onScatterProps}
              >
                scatter
              </button>
              <button
                type="button"
                className="drawer-link"
                disabled={!propsOn || deskProps.length === 0}
                tabIndex={open ? 0 : -1}
                onClick={onClearProps}
              >
                clear
              </button>
            </div>
          </div>

          <label className="drawer-toggle flush">
            <span className="drawer-row-label">desk items</span>
            <input
              type="checkbox"
              checked={propsOn}
              tabIndex={open ? 0 : -1}
              onChange={(e) => onPropsOn(e.target.checked)}
            />
            <span className="drawer-switch" />
          </label>

          {propsOn && (
            <>
              <div className="prop-picker" role="group" aria-label="desk items">
                {PROP_CATALOG.map((p) => {
                  const on = activePropIds.has(p.id)
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`prop-chip ${on ? 'on' : ''}`}
                      aria-pressed={on}
                      tabIndex={open ? 0 : -1}
                      onClick={() => onToggleProp(p.id)}
                    >
                      <img src={p.image} alt="" />
                      <span>{p.label}</span>
                    </button>
                  )
                })}
              </div>
              <p className="drawer-note">
                drag items around the desk · shift+scroll to rotate · click dice to roll · click
                wall switch for night mode
              </p>
            </>
          )}
        </section>
      </aside>
    </>
  )
}
