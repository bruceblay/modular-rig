import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import knobsWoodUrl from '../assets/knobs-wood.webp'
import { buildStudioRoom, type StudioRoomRig } from './buildStudioRoom'
import { DeskPropsLayer } from './DeskPropsLayer.tsx'
import {
  createContactShadowTexture,
  createStudioEnvironment,
  createStudioFloorTexture,
  createWoodTablePbrMaps,
} from './studioMaterials'
import { ArturiaRackBrute6U } from '../components3d/ArturiaRackBrute6U.tsx'
import { RenderModeContext } from '../components3d/materials.ts'
import type { ModuleSpec } from '../schema/module.ts'
import type {
  CableKind,
  JackRef,
  PatchCable,
  PatchValidationResult,
  PatchWarningBanner,
} from '../schema/patchCables.ts'
import type { RackPlacement } from '../schema/rackLayout.ts'
import { bootFrameDrawn, bootWith3DTextures } from '../ui/boot'
import type { PlacedProp } from '../ui/deskProps.ts'

export type CameraPreset = 'desk' | 'front' | 'buchla' | 'low' | 'rear'
export type SurfaceMode = 'studio' | 'wood'

function createRoundedTopPlane(w: number, d: number, r: number, segs = 8): THREE.ShapeGeometry {
  const hw = w / 2
  const hd = d / 2
  const cr = Math.min(r, hw, hd)
  const s = new THREE.Shape()
  s.moveTo(-hw + cr, -hd)
  s.lineTo(hw - cr, -hd)
  s.quadraticCurveTo(hw, -hd, hw, -hd + cr)
  s.lineTo(hw, hd - cr)
  s.quadraticCurveTo(hw, hd, hw - cr, hd)
  s.lineTo(-hw + cr, hd)
  s.quadraticCurveTo(-hw, hd, -hw, hd - cr)
  s.lineTo(-hw, -hd + cr)
  s.quadraticCurveTo(-hw, -hd, -hw + cr, -hd)
  const geo = new THREE.ShapeGeometry(s, segs)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const uvs = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + hw) / w
    uvs[i * 2 + 1] = 1 - (pos.getZ(i) + hd) / d
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  return geo
}

function getCameraPose(
  preset: CameraPreset,
  aspect: number,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const narrow = aspect < 1 ? 1.42 : aspect < 1.35 ? 1.15 : 1.0

  if (preset === 'front') {
    return {
      pos: new THREE.Vector3(0, 22.0, 62 * narrow),
      target: new THREE.Vector3(0, 18.0, -2.5),
    }
  }
  if (preset === 'buchla') {
    return {
      pos: new THREE.Vector3(-0.4, 30 * narrow, 38 * narrow),
      target: new THREE.Vector3(-0.4, 4.0, 11.4),
    }
  }
  if (preset === 'low') {
    return {
      pos: new THREE.Vector3(34 * narrow, 18.5, 62 * narrow),
      target: new THREE.Vector3(-1, 13.5, 0.5),
    }
  }
  if (preset === 'rear') {
    return {
      pos: new THREE.Vector3(-28 * narrow, 32, -64 * narrow),
      target: new THREE.Vector3(0, 14, -2),
    }
  }
  // 'desk' hero POV: frames RackBrute 6U, Buchla 296t, desk props, and surrounding studio room
  return {
    pos: new THREE.Vector3(21 * narrow, 42 * narrow, 78 * narrow),
    target: new THREE.Vector3(0, 13.5, 1.0),
  }
}

/**
 * Applies phosphor-green wireframe rendering across EVERY visible mesh in the entire scene
 * (both the studio room, workbench, props AND the RackBrute + modules + patch cables),
 * while leaving invisible raycast hit-targets untouched so all controls & patching keep working!
 */
function SceneWireframeController({ wireframeMode }: { wireframeMode: boolean }) {
  const { scene } = useThree()

  const wireMats = useMemo(() => {
    return {
      gear: new THREE.MeshBasicMaterial({
        color: '#00ff66',
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      }),
      room: new THREE.MeshBasicMaterial({
        color: '#00cc55',
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      }),
    }
  }, [])

  useEffect(() => {
    return () => {
      wireMats.gear.dispose()
      wireMats.room.dispose()
    }
  }, [wireMats])

  const isInvisibleHelper = (mat: THREE.Material | THREE.Material[]): boolean => {
    const first = Array.isArray(mat) ? mat[0] : mat
    if (!first) return true
    if (first.colorWrite === false) return true
    if (first.transparent && first.opacity <= 0.02) return true
    return false
  }

  const isRoomObject = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj
    while (cur) {
      if (cur.userData.isRoomSurface || cur.name === 'knobs-wood-table') return true
      cur = cur.parent
    }
    return false
  }

  const syncScene = (active: boolean) => {
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      if (obj.userData.isContactShadow) {
        obj.visible = !active
        return
      }
      if (active) {
        if (obj.userData.__wireApplied) return
        if (isInvisibleHelper(obj.material)) return
        obj.userData.__origMat = obj.material
        obj.userData.__wireApplied = true
        obj.material = isRoomObject(obj) ? wireMats.room : wireMats.gear
      } else if (obj.userData.__wireApplied) {
        if (obj.userData.__origMat) {
          obj.material = obj.userData.__origMat
        }
        delete obj.userData.__origMat
        delete obj.userData.__wireApplied
      }
    })
  }

  useEffect(() => {
    syncScene(wireframeMode)
    return () => {
      if (wireframeMode) syncScene(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wireframeMode, scene, wireMats])

  // Catch lazily-mounted GLBs, toggled desk props, or newly plugged patch cables while wireframe is active
  useFrame(() => {
    if (wireframeMode) syncScene(true)
  })

  return null
}

function StudioEnvironmentAndRoom({
  surface,
  nightOn,
  wireframeMode,
  onToggleNight,
}: {
  surface: SurfaceMode
  nightOn: boolean
  wireframeMode: boolean
  onToggleNight: () => void
}) {
  const { gl, scene, camera } = useThree()
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)
  const rimRef = useRef<THREE.DirectionalLight>(null)
  const nightLevelRef = useRef(nightOn ? 1 : 0)
  const nightTargetRef = useRef(nightOn ? 1 : 0)
  nightTargetRef.current = nightOn ? 1 : 0

  const fogNight = useMemo(() => new THREE.Color(0x0a0d18), [])
  const fogWire = useMemo(() => new THREE.Color(0x040806), [])
  const fogMix = useMemo(() => new THREE.Color(), [])

  const envs = useMemo(() => {
    return {
      studio: createStudioEnvironment(gl, 'studio'),
      wood: createStudioEnvironment(gl, 'wood'),
    }
  }, [gl])

  useEffect(() => {
    return () => {
      envs.studio.dispose()
      envs.wood.dispose()
    }
  }, [envs])

  const roomAssets = useMemo(() => {
    const studioRoom: StudioRoomRig = buildStudioRoom()
    studioRoom.group.userData.isRoomSurface = true
    const floorTex = createStudioFloorTexture()
    const woodMaps = createWoodTablePbrMaps(knobsWoodUrl)
    const contactTex = createContactShadowTexture()

    const studioFloorGroup = new THREE.Group()
    studioFloorGroup.userData.isRoomSurface = true
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.18,
      }),
    )
    studioFloor.receiveShadow = true
    studioFloorGroup.add(studioFloor)

    const surround = new THREE.Mesh(
      new THREE.RingGeometry(150, 900, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4),
      new THREE.MeshStandardMaterial({
        color: '#d8d4cb',
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.18,
      }),
    )
    surround.position.y = -0.02
    studioFloorGroup.add(surround)

    const TABLE_W = 128
    const TABLE_D = 72
    const TABLE_H = 3.6
    const woodTableGroup = new THREE.Group()
    woodTableGroup.name = 'knobs-wood-table'
    woodTableGroup.userData.isRoomSurface = true

    const slabEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xa4927f,
      map: woodMaps.edgeMap,
      roughness: 0.84,
      metalness: 0,
      envMapIntensity: 0.16,
    })
    const slabBody = new THREE.Mesh(
      new RoundedBoxGeometry(TABLE_W, TABLE_H, TABLE_D, 4, 0.24),
      slabEdgeMat,
    )
    slabBody.position.set(0, -TABLE_H / 2 - 0.015, 0)
    slabBody.castShadow = true
    slabBody.receiveShadow = true
    woodTableGroup.add(slabBody)

    const slabTopMat = new THREE.MeshStandardMaterial({
      color: 0xcdc0b2,
      map: woodMaps.map,
      normalMap: woodMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: woodMaps.roughnessMap,
      roughness: 1.0,
      metalness: 0,
      envMapIntensity: 0.2,
    })
    const slabTop = new THREE.Mesh(
      createRoundedTopPlane(TABLE_W - 0.34, TABLE_D - 0.34, 0.22, 8),
      slabTopMat,
    )
    slabTop.position.set(0, 0.001, 0)
    slabTop.receiveShadow = true
    woodTableGroup.add(slabTop)

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x191817,
      roughness: 0.68,
      metalness: 0.35,
    })
    const apron = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W - 12, 2.4, TABLE_D - 12), steelMat)
    apron.position.set(0, -TABLE_H - 1.2, 0)
    woodTableGroup.add(apron)

    const legH = 66.4
    const legGeo = new THREE.BoxGeometry(2.0, legH, 2.0)
    for (const lx of [-(TABLE_W / 2 - 8), TABLE_W / 2 - 8]) {
      for (const lz of [-(TABLE_D / 2 - 8), TABLE_D / 2 - 8]) {
        const leg = new THREE.Mesh(legGeo, steelMat)
        leg.position.set(lx, -TABLE_H - legH * 0.5, lz)
        woodTableGroup.add(leg)
      }
    }

    // Soft grounded contact shadows directly beneath RackBrute 6U feet & Buchla 296t
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
    const contactShadows = new THREE.Group()
    const rackShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 26).rotateX(-Math.PI / 2),
      contactShadowMat,
    )
    rackShadow.position.set(0, 0.025, -4.5)
    rackShadow.userData.isContactShadow = true
    contactShadows.add(rackShadow)

    const buchlaShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(31, 17).rotateX(-Math.PI / 2),
      contactShadowMat,
    )
    buchlaShadow.position.set(-0.42, 0.025, 11.6)
    buchlaShadow.userData.isContactShadow = true
    contactShadows.add(buchlaShadow)

    return {
      studioRoom,
      studioFloorGroup,
      woodTableGroup,
      contactShadows,
      dispose() {
        studioRoom.dispose()
        floorTex.dispose()
        woodMaps.dispose()
        contactTex.dispose()
        contactShadowMat.dispose()
        slabEdgeMat.dispose()
        slabTopMat.dispose()
        steelMat.dispose()
      },
    }
  }, [])

  useEffect(() => {
    return () => roomAssets.dispose()
  }, [roomAssets])

  const lightBaseRef = useRef({ hemi: 0.45, key: 1.15, fill: 0.34, rim: 0.5, env: 0.8, fog: 0x26211c })
  useEffect(() => {
    const isWood = surface === 'wood'
    scene.environment = isWood ? envs.wood.texture : envs.studio.texture
    const bgHex = wireframeMode ? 0x040806 : isWood ? 0x26211c : 0xdfdcd4
    scene.background = new THREE.Color(bgHex)
    scene.fog = new THREE.Fog(
      bgHex,
      wireframeMode ? 115 : isWood ? 190 : 105,
      wireframeMode ? 330 : isWood ? 440 : 240,
    )
    lightBaseRef.current = {
      hemi: isWood ? 0.45 : 0.42,
      key: isWood ? 1.15 : 1.1,
      fill: isWood ? 0.34 : 0.32,
      rim: isWood ? 0.5 : 0.45,
      env: isWood ? 0.8 : 0.78,
      fog: isWood ? 0x26211c : 0xdfdcd4,
    }
    if (hemiRef.current) {
      hemiRef.current.color.setHex(isWood ? 0xfff1e2 : 0xfdfbf7)
      hemiRef.current.groundColor.setHex(isWood ? 0x735d49 : 0xbdb7ab)
    }
    if (keyRef.current) {
      keyRef.current.color.setHex(isWood ? 0xfff1e4 : 0xfffaf0)
    }
  }, [surface, wireframeMode, envs, scene])

  // Clickable 3D light switch on the studio wall behind the rig (secret day/night Easter egg!)
  useEffect(() => {
    const dom = gl.domElement
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    let downX = 0
    let downY = 0
    const onDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }
    const onUp = (e: PointerEvent) => {
      if (surface !== 'wood') return
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
      const rect = dom.getBoundingClientRect()
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      if (raycaster.intersectObject(roomAssets.studioRoom.lightSwitch, true).length > 0) {
        onToggleNight()
      }
    }
    dom.addEventListener('pointerdown', onDown)
    dom.addEventListener('pointerup', onUp)
    return () => {
      dom.removeEventListener('pointerdown', onDown)
      dom.removeEventListener('pointerup', onUp)
    }
  }, [gl, camera, surface, roomAssets, onToggleNight])

  useFrame((_, delta) => {
    bootFrameDrawn()
    if (wireframeMode) {
      if (scene.background instanceof THREE.Color) scene.background.copy(fogWire)
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(fogWire)
      return
    }
    const isWood = surface === 'wood'
    const target = isWood ? nightTargetRef.current : 0
    const dt = Math.min(delta, 0.05)
    nightLevelRef.current += (target - nightLevelRef.current) * Math.min(1, dt * 2.6)
    if (Math.abs(target - nightLevelRef.current) < 0.002) {
      nightLevelRef.current = target
    }
    const n = nightLevelRef.current
    const level = n * n * (3 - 2 * n)
    const base = lightBaseRef.current
    const room = 1 - 0.86 * level
    if (hemiRef.current) hemiRef.current.intensity = base.hemi * room
    if (keyRef.current) keyRef.current.intensity = base.key * room
    if (fillRef.current) fillRef.current.intensity = base.fill * room
    if (rimRef.current) rimRef.current.intensity = base.rim * room
    scene.environmentIntensity = base.env * (1 - 0.74 * level)
    fogMix.setHex(base.fog).lerp(fogNight, level)
    if (scene.background instanceof THREE.Color) scene.background.copy(fogMix)
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(fogMix)
    roomAssets.studioRoom.setNight(level)
  })

  const isWood = surface === 'wood'

  return (
    <>
      <hemisphereLight ref={hemiRef} args={[0xfff1e2, 0x735d49, 0.45]} />
      {/* Key: warm softbox up and to the front-left */}
      <directionalLight
        ref={keyRef}
        position={[-26, 34, 42]}
        intensity={1.15}
        color={0xfff1e4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={8}
        shadow-camera-far={160}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={45}
        shadow-camera-bottom={-35}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={8}
      />
      {/* Fill: cool light from the front-right so shadows stay open */}
      <directionalLight ref={fillRef} position={[32, 12, 26]} intensity={0.34} color={0xdfe6ff} />
      {/* Rim: warm light from behind to separate the case and cables from the room */}
      <directionalLight ref={rimRef} position={[0, 26, -42]} intensity={0.5} color={0xffc896} />
      <primitive object={roomAssets.studioFloorGroup} visible={!isWood} />
      <primitive object={roomAssets.woodTableGroup} visible={isWood} />
      <primitive object={roomAssets.studioRoom.group} visible={isWood} />
      <primitive object={roomAssets.contactShadows} visible={!wireframeMode} />
    </>
  )
}

function CameraRig({
  preset,
  presetNonce,
  surface,
  cameraLocked,
}: {
  preset: CameraPreset
  presetNonce: number
  surface: SurfaceMode
  cameraLocked: boolean
}) {
  const { camera, size } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const goalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const initDoneRef = useRef(false)

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const pose = getCameraPose(preset, aspect)
    if (!initDoneRef.current) {
      initDoneRef.current = true
      camera.position.copy(pose.pos)
      if (controlsRef.current) {
        controlsRef.current.target.copy(pose.target)
        controlsRef.current.update()
      }
      return
    }
    goalRef.current = pose
  }, [preset, presetNonce, camera, size.width, size.height])

  useFrame((_, delta) => {
    const ctrl = controlsRef.current
    if (!ctrl || !goalRef.current) return
    const dt = Math.min(delta, 0.05)
    const alpha = 1 - Math.exp(-6.5 * dt)
    camera.position.lerp(goalRef.current.pos, alpha)
    ctrl.target.lerp(goalRef.current.target, alpha)
    ctrl.update()
    if (
      camera.position.distanceTo(goalRef.current.pos) < 0.08 &&
      ctrl.target.distanceTo(goalRef.current.target) < 0.08
    ) {
      goalRef.current = null
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!cameraLocked}
      enableDamping
      dampingFactor={0.08}
      minDistance={16}
      maxDistance={surface === 'wood' ? 115 : 140}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI * 0.475}
      onStart={() => {
        goalRef.current = null
      }}
    />
  )
}

export interface ModularStudioSceneProps {
  modules: ModuleSpec[]
  placements: RackPlacement[]
  patchCables: PatchCable[]
  cablesVisible: boolean
  arrangeMode: boolean
  surface: SurfaceMode
  nightOn: boolean
  wireframeMode: boolean
  propsOn: boolean
  deskProps: PlacedProp[]
  cameraLocked: boolean
  cameraPreset: CameraPreset
  cameraPresetNonce: number
  activeCableColor: string
  onToggleNight: () => void
  onUpdateProps: (updater: (cur: PlacedProp[]) => PlacedProp[]) => void
  onSetCameraLocked: (locked: boolean) => void
  onCommitPlacements: (next: RackPlacement[]) => void
  onAddPatchCable: (
    from: JackRef,
    to: JackRef,
    validation: PatchValidationResult,
    override?: { kind: CableKind; color: string },
  ) => void
  onRemovePatchCable: (cableId: string) => void
  onPatchWarning: (banner: PatchWarningBanner) => void
}

export function ModularStudioScene({
  modules,
  placements,
  patchCables,
  cablesVisible,
  arrangeMode,
  surface,
  nightOn,
  wireframeMode,
  propsOn,
  deskProps,
  cameraLocked,
  cameraPreset,
  cameraPresetNonce,
  activeCableColor,
  onToggleNight,
  onUpdateProps,
  onSetCameraLocked,
  onCommitPlacements,
  onAddPatchCable,
  onRemovePatchCable,
  onPatchWarning,
}: ModularStudioSceneProps) {
  useEffect(() => {
    bootWith3DTextures()
  }, [])

  return (
    <div className="studio3d-canvas">
      <Canvas
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ fov: 32, near: 1.5, far: 480, position: [21, 42, 78] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 1.12,
        }}
      >
        <RenderModeContext.Provider value="realistic">
          <StudioEnvironmentAndRoom
            surface={surface}
            nightOn={nightOn}
            wireframeMode={wireframeMode}
            onToggleNight={onToggleNight}
          />

          {/* 1:1 cm scale (0.1 * mm): Arturia RackBrute 6U feet (y = -179.25 mm) & Buchla 296t rest DEAD FLUSH at y = 0.000 cm! */}
          <group position={[0, 17.925, -4]} scale={0.1}>
            <Suspense fallback={null}>
              <ArturiaRackBrute6U
                modules={modules}
                placements={placements}
                xrayMode={false}
                showScrews
                showDepthLimits={false}
                useReferenceTexture
                tilted
                arrangeMode={arrangeMode}
                patchMode={!arrangeMode}
                patchCables={cablesVisible ? patchCables : []}
                activeCableKind="standard"
                activeCableColor={activeCableColor}
                cableOpacity={1.0}
                showGaps={arrangeMode}
                deskFloorY={-179.25}
                onCommitPlacements={onCommitPlacements}
                onAddPatchCable={onAddPatchCable}
                onRemovePatchCable={onRemovePatchCable}
                onPatchWarning={onPatchWarning}
              />
            </Suspense>
          </group>

          {/* Interactive 3D studio desk clutter props (same props as cds.bruceblay.com / mcp-2000) */}
          <DeskPropsLayer
            visible={propsOn}
            deskProps={deskProps}
            onUpdateProps={onUpdateProps}
            onSetCameraLocked={onSetCameraLocked}
          />

          <SceneWireframeController wireframeMode={wireframeMode} />

          <CameraRig
            preset={cameraPreset}
            presetNonce={cameraPresetNonce}
            surface={surface}
            cameraLocked={cameraLocked}
          />
        </RenderModeContext.Provider>
      </Canvas>
    </div>
  )
}
