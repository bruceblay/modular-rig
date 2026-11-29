import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import knobsWoodUrl from '../assets/knobs-wood.webp'
import { buildStudioRoom, type StudioRoomRig } from './buildStudioRoom'
import {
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
  // Normalize UVs cleanly across [0..1] to match the 16:9 walnut slab map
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
      pos: new THREE.Vector3(0, 24.5, 62 * narrow),
      target: new THREE.Vector3(0, 20.5, -2.5),
    }
  }
  if (preset === 'buchla') {
    return {
      pos: new THREE.Vector3(-0.4, 30 * narrow, 38 * narrow),
      target: new THREE.Vector3(-0.4, 4.5, 11.4),
    }
  }
  if (preset === 'low') {
    return {
      pos: new THREE.Vector3(34 * narrow, 21, 62 * narrow),
      target: new THREE.Vector3(-1, 16, 0.5),
    }
  }
  if (preset === 'rear') {
    return {
      pos: new THREE.Vector3(-28 * narrow, 34, -64 * narrow),
      target: new THREE.Vector3(0, 16, -2),
    }
  }
  // 'desk' hero POV: editorial studio framing showing full RackBrute 6U, Buchla 296t on walnut desk, and room props
  return {
    pos: new THREE.Vector3(21 * narrow, 44 * narrow, 78 * narrow),
    target: new THREE.Vector3(0, 15.5, 1.0),
  }
}

function StudioEnvironmentAndRoom({
  surface,
  nightOn,
  onToggleNight,
}: {
  surface: SurfaceMode
  nightOn: boolean
  onToggleNight: () => void
}) {
  const { gl, scene, camera } = useThree()
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)
  const nightLevelRef = useRef(nightOn ? 1 : 0)
  const nightTargetRef = useRef(nightOn ? 1 : 0)
  nightTargetRef.current = nightOn ? 1 : 0

  const fogNight = useMemo(() => new THREE.Color(0x0a0d18), [])
  const fogMix = useMemo(() => new THREE.Color(), [])

  // Dual PMREM studio softbox environments (exact match with cds.bruceblay.com / mcp-2000)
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

  // Build exact mid-century studio room + solid oiled-walnut workbench + pale studio floor
  const roomAssets = useMemo(() => {
    const studioRoom: StudioRoomRig = buildStudioRoom()
    const floorTex = createStudioFloorTexture()
    const woodMaps = createWoodTablePbrMaps(knobsWoodUrl)

    const studioFloorGroup = new THREE.Group()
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

    return {
      studioRoom,
      studioFloorGroup,
      woodTableGroup,
      dispose() {
        studioRoom.dispose()
        floorTex.dispose()
        woodMaps.dispose()
        slabEdgeMat.dispose()
        slabTopMat.dispose()
        steelMat.dispose()
      },
    }
  }, [])

  useEffect(() => {
    return () => roomAssets.dispose()
  }, [roomAssets])

  // Apply studio vs wood theme cleanly
  const lightBaseRef = useRef({ hemi: 0.54, key: 1.65, fill: 0.48, env: 0.92, fog: 0x26211c })
  useEffect(() => {
    const isWood = surface === 'wood'
    scene.environment = isWood ? envs.wood.texture : envs.studio.texture
    const bgHex = isWood ? 0x26211c : 0xdfdcd4
    scene.background = new THREE.Color(bgHex)
    scene.fog = new THREE.Fog(bgHex, isWood ? 190 : 105, isWood ? 440 : 240)
    lightBaseRef.current = {
      hemi: isWood ? 0.54 : 0.4,
      key: isWood ? 1.68 : 1.58,
      fill: isWood ? 0.48 : 0.44,
      env: isWood ? 0.92 : 0.88,
      fog: bgHex,
    }
    if (hemiRef.current) {
      hemiRef.current.color.setHex(isWood ? 0xfff8ee : 0xfdfbf7)
      hemiRef.current.groundColor.setHex(isWood ? 0x735d49 : 0xbdb7ab)
    }
    if (keyRef.current) {
      keyRef.current.color.setHex(isWood ? 0xfff4e2 : 0xfffaf0)
    }
  }, [surface, envs, scene])

  // Clickable 3D light switch on the studio wall (exact same interaction as te-cd-player!)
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

  // Smooth after-hours Day/Night light transition + boot progress frame hook
  useFrame((_, delta) => {
    bootFrameDrawn()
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
    scene.environmentIntensity = base.env * (1 - 0.74 * level)
    fogMix.setHex(base.fog).lerp(fogNight, level)
    if (scene.background instanceof THREE.Color) scene.background.copy(fogMix)
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(fogMix)
    roomAssets.studioRoom.setNight(level)
  })

  const isWood = surface === 'wood'

  return (
    <>
      <hemisphereLight ref={hemiRef} args={[0xfff8ee, 0x735d49, 0.54]} />
      <directionalLight
        ref={keyRef}
        position={[-24, 42, 26]}
        intensity={1.68}
        color={0xfff4e2}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-near={8}
        shadow-camera-far={150}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={45}
        shadow-camera-bottom={-35}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      <directionalLight ref={fillRef} position={[28, 22, -18]} intensity={0.48} color={0xdbe6f8} />
      <primitive object={roomAssets.studioFloorGroup} visible={!isWood} />
      <primitive object={roomAssets.woodTableGroup} visible={isWood} />
      <primitive object={roomAssets.studioRoom.group} visible={isWood} />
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
  cameraLocked: boolean
  cameraPreset: CameraPreset
  cameraPresetNonce: number
  activeCableColor: string
  onToggleNight: () => void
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
  cameraLocked,
  cameraPreset,
  cameraPresetNonce,
  activeCableColor,
  onToggleNight,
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
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ fov: 32, near: 1.5, far: 480, position: [21, 44, 78] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <RenderModeContext.Provider value="realistic">
          <StudioEnvironmentAndRoom
            surface={surface}
            nightOn={nightOn}
            onToggleNight={onToggleNight}
          />

          {/* 1:1 cm scale (0.1 * mm): Arturia RackBrute 6U + Buchla 296t resting dead flush on y = 0 walnut desk! */}
          <group position={[0, 20.325, -4]} scale={0.1}>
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
                deskFloorY={-203.25}
                onCommitPlacements={onCommitPlacements}
                onAddPatchCable={onAddPatchCable}
                onRemovePatchCable={onRemovePatchCable}
                onPatchWarning={onPatchWarning}
              />
            </Suspense>
          </group>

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
