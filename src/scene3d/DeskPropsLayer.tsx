import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildProp3D, COASTER_H, PROP_FOOTPRINT_3D, type PropRig3D } from './buildProps3D'
import { rollFace, type PlacedProp, type PropId } from '../ui/deskProps'

export function DeskPropsLayer({
  visible,
  deskProps,
  onUpdateProps,
  onSetCameraLocked,
}: {
  visible: boolean
  deskProps: PlacedProp[]
  onUpdateProps: (updater: (cur: PlacedProp[]) => PlacedProp[]) => void
  onSetCameraLocked: (locked: boolean) => void
}) {
  const { gl, camera } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const rigsRef = useRef<Map<PropId, PropRig3D>>(new Map())
  const propsRef = useRef(deskProps)
  propsRef.current = deskProps
  const onUpdateRef = useRef(onUpdateProps)
  onUpdateRef.current = onUpdateProps
  const onLockRef = useRef(onSetCameraLocked)
  onLockRef.current = onSetCameraLocked
  const visibleRef = useRef(visible)
  visibleRef.current = visible

  const dragRef = useRef<{
    id: PropId
    offsetX: number
    offsetZ: number
    downX: number
    downY: number
    moved: boolean
    lastX: number
    lastZ: number
  } | null>(null)

  // Sync Three.js PropRig3D instances with React deskProps list
  useEffect(() => {
    const grp = groupRef.current
    if (!grp) return
    const rigs = rigsRef.current
    const activeIds = new Set(deskProps.map((p) => p.id))

    // Remove props no longer active
    for (const [id, rig] of rigs) {
      if (!activeIds.has(id)) {
        grp.remove(rig.root)
        rig.dispose()
        rigs.delete(id)
      }
    }

    const coaster = deskProps.find((p) => p.id === 'coaster')

    // Add or update active props
    for (const p of deskProps) {
      let rig = rigs.get(p.id)
      if (!rig) {
        rig = buildProp3D(p.id, p.face ?? 1)
        rig.root.traverse((o) => {
          o.userData.isDeskProp = true
        })
        grp.add(rig.root)
        rigs.set(p.id, rig)
      }
      if (dragRef.current?.id === p.id) continue
      const onCoaster =
        p.id === 'tea' &&
        coaster &&
        Math.hypot(p.x3d - coaster.x3d, p.z3d - coaster.z3d) < 4.5
      rig.root.position.set(p.x3d, onCoaster ? COASTER_H : 0, p.z3d)
      rig.root.rotation.y = THREE.MathUtils.degToRad(p.rot)
      if (rig.isDie && p.face !== undefined && rig.face !== p.face) {
        rig.setFace(p.face)
      }
    }
  }, [deskProps])

  // Dispose all prop rigs on unmount
  useEffect(() => {
    const rigs = rigsRef.current
    return () => {
      for (const rig of rigs.values()) {
        rig.dispose()
      }
      rigs.clear()
    }
  }, [])

  // Pointer drag, click-to-roll / blow-candle, and wheel-to-rotate on desk props
  useEffect(() => {
    const dom = gl.domElement
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const hitPoint = new THREE.Vector3()

    const rayToTable = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      return raycaster.ray.intersectPlane(tablePlane, hitPoint) ? hitPoint : null
    }

    const hitProp = (clientX: number, clientY: number): PropId | null => {
      if (!visibleRef.current || !groupRef.current) return null
      const rect = dom.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObjects(groupRef.current.children, true)
      for (const h of hits) {
        let cur: THREE.Object3D | null = h.object
        while (cur) {
          if (cur.userData.propId) return cur.userData.propId as PropId
          cur = cur.parent
        }
      }
      return null
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      const pid = hitProp(e.clientX, e.clientY)
      if (!pid) return
      const rig = rigsRef.current.get(pid)
      if (!rig) return
      const pt = rayToTable(e.clientX, e.clientY)
      if (!pt) return
      e.stopPropagation()
      onLockRef.current(true)
      dom.style.cursor = 'grabbing'
      dragRef.current = {
        id: pid,
        offsetX: rig.root.position.x - pt.x,
        offsetZ: rig.root.position.z - pt.z,
        downX: e.clientX,
        downY: e.clientY,
        moved: false,
        lastX: rig.root.position.x,
        lastZ: rig.root.position.z,
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      if (!drag.moved && Math.hypot(e.clientX - drag.downX, e.clientY - drag.downY) > 5) {
        drag.moved = true
      }
      if (!drag.moved) return
      const pt = rayToTable(e.clientX, e.clientY)
      if (!pt) return
      const rig = rigsRef.current.get(drag.id)
      if (!rig) return
      const fp = PROP_FOOTPRINT_3D[drag.id]
      const nx = Math.max(-58 + fp.radius, Math.min(58 - fp.radius, pt.x + drag.offsetX))
      const nz = Math.max(-32 + fp.radius, Math.min(32 - fp.radius, pt.z + drag.offsetZ))
      drag.lastX = nx
      drag.lastZ = nz
      rig.root.position.set(nx, 1.4, nz)
    }

    const endDrag = () => {
      const drag = dragRef.current
      if (!drag) return
      dragRef.current = null
      onLockRef.current(false)
      dom.style.cursor = 'auto'
      const rig = rigsRef.current.get(drag.id)
      if (!rig) return

      if (!drag.moved) {
        // Click action: roll dice or toggle candle flame
        if (rig.isDie) {
          const nextFace = rollFace(drag.id, rig.face) ?? 1
          rig.roll(nextFace, false)
          onUpdateRef.current((cur) =>
            cur.map((p) => (p.id === drag.id ? { ...p, face: nextFace } : p)),
          )
        } else if (rig.onClick) {
          rig.onClick()
        }
        return
      }

      // Drop onto tabletop (or onto coaster if tea mug)
      const coaster = propsRef.current.find((p) => p.id === 'coaster')
      let finalX = drag.lastX
      let finalZ = drag.lastZ
      let baseY = 0
      if (drag.id === 'tea' && coaster && Math.hypot(finalX - coaster.x3d, finalZ - coaster.z3d) < 5.5) {
        finalX = coaster.x3d
        finalZ = coaster.z3d
        baseY = COASTER_H
      }
      rig.root.position.set(finalX, baseY, finalZ)
      if (rig.isDie) {
        const nextFace = rollFace(drag.id, rig.face) ?? 1
        rig.roll(nextFace, true)
        onUpdateRef.current((cur) =>
          cur.map((p) => (p.id === drag.id ? { ...p, x3d: finalX, z3d: finalZ, face: nextFace } : p)),
        )
      } else {
        rig.settle()
        onUpdateRef.current((cur) =>
          cur.map((p) => (p.id === drag.id ? { ...p, x3d: finalX, z3d: finalZ } : p)),
        )
      }
    }

    const onWheel = (e: WheelEvent) => {
      const pid = dragRef.current?.id ?? (e.shiftKey ? hitProp(e.clientX, e.clientY) : null)
      if (!pid) return
      e.preventDefault()
      e.stopPropagation()
      const step = Math.sign(e.deltaY) * 12
      const rig = rigsRef.current.get(pid)
      if (rig) {
        rig.root.rotation.y += THREE.MathUtils.degToRad(step)
      }
      onUpdateRef.current((cur) =>
        cur.map((p) => (p.id === pid ? { ...p, rot: (p.rot + step) % 360 } : p)),
      )
    }

    dom.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    dom.addEventListener('wheel', onWheel, { passive: false, capture: true })
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      dom.removeEventListener('wheel', onWheel, true)
    }
  }, [gl, camera])

  useFrame((_, delta) => {
    if (!visible) return
    const dt = Math.min(delta, 0.05)
    for (const rig of rigsRef.current.values()) {
      rig.update(dt)
    }
  })

  return <group ref={groupRef} visible={visible} name="desk-props-group" />
}
