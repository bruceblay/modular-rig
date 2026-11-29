import { useEffect } from 'react'
import type { ModuleSpec } from '../schema/module.ts'
import type { SurfaceMode } from '../scene3d/ModularStudioScene.tsx'

export function SideDrawer({
  open,
  onOpen,
  onClose,
  surface,
  onSurface,
  nightOn,
  onNightOn,
  cablesVisible,
  onCablesVisible,
  cableCount,
  onResetPatch,
  onClearPatch,
  arrangeMode,
  onArrangeMode,
  onResetLayout,
  modules,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  surface: SurfaceMode
  onSurface: (next: SurfaceMode) => void
  nightOn: boolean
  onNightOn: (on: boolean) => void
  cablesVisible: boolean
  onCablesVisible: (on: boolean) => void
  cableCount: number
  onResetPatch: () => void
  onClearPatch: () => void
  arrangeMode: boolean
  onArrangeMode: (on: boolean) => void
  onResetLayout: () => void
  modules: ModuleSpec[]
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      <button
        type="button"
        className={`menu-toggle ${surface === 'wood' ? 'dark' : 'light'}`}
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

          {surface === 'wood' && (
            <label className="drawer-toggle">
              <span className="drawer-row-label">after hours</span>
              <input
                type="checkbox"
                checked={nightOn}
                tabIndex={open ? 0 : -1}
                onChange={(e) => onNightOn(e.target.checked)}
              />
              <span className="drawer-switch" />
            </label>
          )}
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
          <h3 className="drawer-label">modules ({modules.length})</h3>
          <ul className="credit-links">
            {modules.map((m) => (
              <li key={m.id}>
                <span className="module-list-name">
                  {m.manualUrl ? (
                    <a
                      href={m.manualUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="credit-home"
                      tabIndex={open ? 0 : -1}
                    >
                      {m.name}
                    </a>
                  ) : (
                    m.name
                  )}
                </span>
                <span className="module-list-meta">
                  {m.manufacturer} · {m.hp}HP
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="drawer-section drawer-divider">
          <p className="drawer-note credits-note">
            Arturia RackBrute 6U + Tiptop Buchla 296t in{' '}
            <a
              href="https://bruceblay.com"
              target="_blank"
              rel="noreferrer"
              className="credit-home"
              tabIndex={open ? 0 : -1}
            >
              Bruce Blay
            </a>
            &apos;s studio.
          </p>
        </section>
      </aside>
    </>
  )
}
