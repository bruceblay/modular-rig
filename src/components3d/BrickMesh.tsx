import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { BRICK_CATALOG, type BrickParams, type BrickType } from '../schema/components.ts';
import {
  formatHardwareValue,
  useHardwareInteraction,
} from './interaction.ts';
import {
  createOledTexture,
  getAutoContrastIndicatorColor,
  getFinishMaterial,
  resolveMaterialProps,
  useRenderMode,
  type ArenaRenderMode,
} from './materials.ts';

const GLB_URLS = {
  jack_thonkiconn_hex: '/models/bricks/jack_thonkiconn_hex.glb',
  jack_thonkiconn_slotted: '/models/bricks/jack_thonkiconn_slotted.glb?v=2',
  jack_thonkiconn_knurled: '/models/bricks/jack_thonkiconn_knurled.glb',
  jack_tiptop_buchla: '/models/bricks/jack_tiptop_buchla.glb',
  jack_quarter_inch: '/models/bricks/jack_quarter_inch.glb',
  jack_xlr_combo: '/models/bricks/jack_xlr_combo.glb?v=2',
  jack_dc_barrel: '/models/bricks/jack_dc_barrel.glb',
  knob_davies_1900h: '/models/bricks/knob_davies_1900h.glb',
  knob_rogan: '/models/bricks/knob_rogan.glb',
  knob_rogan_large: '/models/bricks/knob_rogan_large.glb',
  knob_intellijel: '/models/bricks/knob_intellijel.glb',
  knob_roland: '/models/bricks/knob_roland.glb',
  knob_buchla: '/models/bricks/knob_buchla.glb?v=2',
  knob_doepfer: '/models/bricks/knob_doepfer.glb',
  knob_encoder_cap: '/models/bricks/knob_encoder_cap.glb',
  knob_befaco: '/models/bricks/knob_befaco.glb',
  knob_aluminum: '/models/bricks/knob_aluminum.glb',
  knob_trimpot: '/models/bricks/knob_trimpot.glb',
  switch_toggle_mini: '/models/bricks/switch_toggle_mini.glb',
  switch_slide_mini: '/models/bricks/switch_slide_mini.glb',
  button_tactile: '/models/bricks/button_tactile.glb',
  button_round_cap: '/models/bricks/button_round_cap.glb',
  button_rect: '/models/bricks/button_rect.glb',
  fader_sifam: '/models/bricks/fader_sifam.glb',
  fader_intellijel: '/models/bricks/fader_intellijel.glb',
  fader_roland: '/models/bricks/fader_roland.glb',
  fader_roland_500: '/models/bricks/fader_roland_500.glb',
  fader_led_pill: '/models/bricks/fader_led_pill.glb?v=2',
  led_3mm: '/models/bricks/led_3mm.glb',
  led_5mm: '/models/bricks/led_5mm.glb',
  oled_bezel: '/models/bricks/oled_bezel.glb',
  sd_card_slot: '/models/bricks/sd_card_slot.glb',
  screw_knurlie: '/models/bricks/screw_knurlie.glb',
  screw_m3: '/models/bricks/screw_m3.glb',
} as const;

for (const url of Object.values(GLB_URLS)) {
  useGLTF.preload(url);
}

export interface BrickMeshProps {
  type: BrickType;
  params?: BrickParams;
  position?: [number, number, number];
  /** Enable direct 3D pointer interaction (turn knobs, slide faders, press buttons, flip switches). Default: true. */
  interactive?: boolean;
  /** Optional display label shown in hover/drag HUD readout (e.g. "MORPH", "DENSITY") */
  label?: string;
  /** Optional parent module name shown in HUD readout (e.g. "Multigrain") */
  moduleName?: string;
  /** Controlled value callback. When omitted, BrickMesh manages interactive value locally (uncontrolled). */
  onValueChange?: (value: number) => void;
  onClick?: () => void;
}

/**
 * Maps a normalized 0..1 potentiometer value to standard 270° knob rotation in radians.
 * 0.0 => +135° (7:30 o'clock), 0.5 => 0° (12 o'clock), 1.0 => -135° (4:30 o'clock)
 */
function valueToKnobRotationZ(value: number, endless = false): number {
  if (endless) {
    return -value * Math.PI * 2;
  }
  const clamped = Math.max(0, Math.min(1, value));
  return THREE.MathUtils.degToRad(135 - clamped * 270);
}

const INTERACTIVE_CATEGORIES = new Set(['knob', 'fader', 'button', 'switch']);

/**
 * Renders any standardized Eurorack "Lego brick" at exact 1:1 millimeter scale.
 * Local origin sits on the faceplate surface (z = 0), protruding into +Z.
 * Supports controlled & uncontrolled direct 3D manipulation at the component level:
 * - Knobs: vertical drag (Shift = fine, double-click = reset)
 * - Faders: screen-projected drag along exact 3D travel axis (works vertical & horizontal!)
 * - Buttons: spring-loaded physical depression + toggle
 * - Switches: smooth animated 2-way / 3-way snap
 */
export function BrickMesh({
  type,
  params,
  position = [0, 0, 0],
  interactive = true,
  label,
  moduleName,
  onValueChange,
  onClick,
}: BrickMeshProps) {
  const mode = useRenderMode();
  const entry = BRICK_CATALOG[type];
  const merged = { ...entry.defaultParams, ...params };
  const scale = merged.scale ?? 1;
  const defaultValue = params?.value ?? entry.defaultParams.value;
  const isInteractive = interactive && INTERACTIVE_CATEGORIES.has(entry.category);
  const isControlled = Boolean(onValueChange);

  const [localValue, setLocalValue] = useState<number>(defaultValue);
  const [isPressed, setIsPressed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Sync uncontrolled state when the brick type or explicit external prop changes
  useEffect(() => {
    setLocalValue(defaultValue);
  }, [type, defaultValue]);

  const currentValue = isControlled ? merged.value : localValue;
  const valueRef = useRef(currentValue);
  valueRef.current = currentValue;

  const groupRef = useRef<THREE.Group | null>(null);
  const { camera, gl } = useThree();
  const { setCameraLocked, setActiveControl } = useHardwareInteraction();

  const displayLabel = label || entry.name;

  const commitValue = useCallback(
    (next: number) => {
      if (!isControlled) {
        setLocalValue(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const publishHud = useCallback(
    (val: number, state: 'hover' | 'active') => {
      setActiveControl({
        label: displayLabel,
        moduleName,
        brickType: type,
        category: entry.category,
        value: val,
        formattedValue: formatHardwareValue(entry.category, type, val, merged.positions),
        state,
      });
    },
    [setActiveControl, displayLabel, moduleName, type, entry.category, merged.positions],
  );

  // Cleanup cursor / camera lock if unmounted mid-interaction
  useEffect(() => {
    return () => {
      if (isDragging) {
        setCameraLocked(false);
        document.body.style.cursor = 'auto';
      }
    };
  }, [isDragging, setCameraLocked]);

  const hoverCursor =
    entry.category === 'knob'
      ? 'ns-resize'
      : entry.category === 'fader'
        ? 'grab'
        : 'pointer';

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!isInteractive) return;
      e.stopPropagation();
      if (!isDragging) {
        document.body.style.cursor = hoverCursor;
        publishHud(valueRef.current, 'hover');
      }
    },
    [isInteractive, isDragging, hoverCursor, publishHud],
  );

  const handlePointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!isInteractive) return;
      e.stopPropagation();
      if (!isDragging) {
        document.body.style.cursor = 'auto';
        setActiveControl(null);
      }
    },
    [isInteractive, isDragging, setActiveControl],
  );

  const handleDoubleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!isInteractive) return;
      if (entry.category !== 'knob' && entry.category !== 'fader') return;
      e.stopPropagation();
      commitValue(defaultValue);
      publishHud(defaultValue, 'hover');
    },
    [isInteractive, entry.category, commitValue, defaultValue, publishHud],
  );

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!isInteractive || e.button !== 0) return;
      e.stopPropagation();
      setCameraLocked(true);

      // 1. BUTTON: physical spring depression on press, release + toggle on pointerup
      if (entry.category === 'button') {
        setIsPressed(true);
        setIsDragging(true);
        const toggled = valueRef.current >= 0.5 ? 0 : 1;
        commitValue(toggled);
        publishHud(toggled, 'active');

        const onUp = () => {
          setIsPressed(false);
          setIsDragging(false);
          setCameraLocked(false);
          document.body.style.cursor = 'auto';
          setActiveControl(null);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return;
      }

      // 2. SWITCH: instant crisp snap to next 2-way or 3-way position
      if (entry.category === 'switch') {
        const isTwoPos = type === 'switch_slide_mini' || merged.positions === 2;
        const cur = valueRef.current;
        const next = isTwoPos
          ? cur >= 0.5
            ? 0
            : 1
          : cur < 0.25
            ? 0.5
            : cur < 0.75
              ? 1
              : 0;
        commitValue(next);
        publishHud(next, 'active');
        const onUp = () => {
          setCameraLocked(false);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return;
      }

      // 3. KNOB: smooth vertical drag (Shift = fine precision; endless encoder wraps cleanly)
      if (entry.category === 'knob') {
        setIsDragging(true);
        document.body.style.cursor = 'ns-resize';
        const isEndless = type === 'knob_encoder_cap';
        let lastY = e.clientY;
        let accum = valueRef.current;
        publishHud(accum, 'active');

        const onMove = (ev: PointerEvent) => {
          const dy = lastY - ev.clientY;
          lastY = ev.clientY;
          const pixelsPerFullTurn = ev.shiftKey ? 520 : 155;
          accum += dy / pixelsPerFullTurn;
          if (!isEndless) {
            accum = Math.max(0, Math.min(1, accum));
          }
          commitValue(accum);
          publishHud(accum, 'active');
        };
        const onUp = () => {
          setIsDragging(false);
          setCameraLocked(false);
          document.body.style.cursor = 'auto';
          setActiveControl(null);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return;
      }

      // 4. FADER: project exact 3D travel vector onto screen pixels (works vertical, horizontal & tilted!)
      if (entry.category === 'fader') {
        setIsDragging(true);
        document.body.style.cursor = 'grabbing';
        const travelMm = merged.travelMm ?? 30;
        const half = travelMm / 2;

        // Compute screen-space pixel vector from fader 0 -> fader 1
        let axisPxX = 0;
        let axisPxY = -120;
        if (groupRef.current) {
          groupRef.current.updateWorldMatrix(true, false);
          const rect = gl.domElement.getBoundingClientRect();
          const p0 = new THREE.Vector3(0, -half, 0).applyMatrix4(groupRef.current.matrixWorld).project(camera);
          const p1 = new THREE.Vector3(0, half, 0).applyMatrix4(groupRef.current.matrixWorld).project(camera);
          const dxPx = ((p1.x - p0.x) * rect.width) / 2;
          const dyPx = (-(p1.y - p0.y) * rect.height) / 2;
          if (Math.hypot(dxPx, dyPx) > 4) {
            axisPxX = dxPx;
            axisPxY = dyPx;
          }
        }
        const axisLenSq = axisPxX * axisPxX + axisPxY * axisPxY;

        let lastX = e.clientX;
        let lastY = e.clientY;
        let accum = valueRef.current;
        publishHud(accum, 'active');

        const onMove = (ev: PointerEvent) => {
          const dx = ev.clientX - lastX;
          const dy = ev.clientY - lastY;
          lastX = ev.clientX;
          lastY = ev.clientY;
          const fineMul = ev.shiftKey ? 0.3 : 1.0;
          const deltaVal = ((dx * axisPxX + dy * axisPxY) / axisLenSq) * fineMul;
          accum = Math.max(0, Math.min(1, accum + deltaVal));
          commitValue(accum);
          publishHud(accum, 'active');
        };
        const onUp = () => {
          setIsDragging(false);
          setCameraLocked(false);
          document.body.style.cursor = 'auto';
          setActiveControl(null);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      }
    },
    [
      isInteractive,
      entry.category,
      type,
      merged.positions,
      merged.travelMm,
      camera,
      gl,
      setCameraLocked,
      setActiveControl,
      commitValue,
      publishHud,
    ],
  );

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, 0, THREE.MathUtils.degToRad(merged.rotationDeg ?? 0)]}
      scale={
        type === 'fader_sifam' ||
        type === 'fader_intellijel' ||
        type === 'fader_roland' ||
        type === 'fader_roland_500' ||
        type === 'fader_led_pill' ||
        type === 'oled_screen'
          ? [1, 1, 1]
          : type === 'knob_davies_1900h'
            ? [scale, scale, Math.min(scale, 1.1)]
            : [scale, scale, scale]
      }
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      <Suspense fallback={null}>
        {type === 'jack_thonkiconn_hex' && (
          <JackGltf url={GLB_URLS.jack_thonkiconn_hex} finish={merged.finish} mode={mode} />
        )}
        {type === 'jack_thonkiconn_slotted' && (
          <JackGltf
            url={GLB_URLS.jack_thonkiconn_slotted}
            finish={merged.finish}
            anodizedColor={params?.color}
            mode={mode}
          />
        )}
        {type === 'jack_thonkiconn_knurled' && (
          <JackGltf url={GLB_URLS.jack_thonkiconn_knurled} finish={merged.finish} mode={mode} />
        )}
        {type === 'jack_tiptop_buchla' && (
          <JackTiptopBuchlaGltf color={merged.color} mode={mode} />
        )}
        {type === 'jack_quarter_inch' && (
          <JackGltf url={GLB_URLS.jack_quarter_inch} finish={merged.finish} mode={mode} />
        )}
        {type === 'jack_xlr_combo' && <JackXlrComboGltf mode={mode} />}
        {type === 'jack_dc_barrel' && (
          <JackGltf url={GLB_URLS.jack_dc_barrel} finish={merged.finish} mode={mode} />
        )}
        {type === 'knob_davies_1900h' && (
          <KnobGltf
            url={GLB_URLS.knob_davies_1900h}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            roughness={0.16}
            metalness={0.04}
            zLift={0.2}
            mode={mode}
          />
        )}
        {type === 'knob_rogan' && (
          <KnobGltf
            url={GLB_URLS.knob_rogan}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            roughness={0.52}
            metalness={0.04}
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_rogan_large' && (
          <KnobGltf
            url={GLB_URLS.knob_rogan_large}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            roughness={0.52}
            metalness={0.04}
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_intellijel' && (
          <KnobThreePartGltf
            url={GLB_URLS.knob_intellijel}
            bodyColor={merged.color}
            capColor={params?.capColor ?? '#f0f2f6'}
            pointerColor={merged.accentColor}
            value={currentValue}
            bodyRoughness={0.50}
            metallicCap={false}
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_roland' && (
          <KnobThreePartGltf
            url={GLB_URLS.knob_roland}
            bodyColor={merged.color}
            capColor={params?.capColor ?? '#dde3ec'}
            pointerColor={merged.accentColor}
            value={currentValue}
            bodyRoughness={0.20}
            metallicCap
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_buchla' && (
          <KnobThreePartGltf
            url={GLB_URLS.knob_buchla}
            bodyColor={merged.color}
            capColor={params?.capColor ?? '#dce1e8'}
            pointerColor={merged.accentColor}
            value={currentValue}
            bodyRoughness={0.28}
            metallicCap
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_doepfer' && (
          <KnobGltf
            url={GLB_URLS.knob_doepfer}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            roughness={0.34}
            metalness={0.04}
            zLift={0.18}
            mode={mode}
          />
        )}
        {type === 'knob_encoder_cap' && (
          <KnobGltf
            url={GLB_URLS.knob_encoder_cap}
            indicatorNodeName="knob_cap"
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            endless
            roughness={0.48}
            metalness={0.04}
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'knob_befaco' && (
          <KnobGltf
            url={GLB_URLS.knob_befaco}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            roughness={0.18}
            metalness={0.04}
            zLift={0.2}
            mode={mode}
          />
        )}
        {type === 'knob_aluminum' && (
          <KnobAluminumGltf
            finish={merged.finish}
            accentColor={
              params?.accentColor ??
              (merged.finish === 'black' ? '#f5f6f8' : '#14161a')
            }
            value={currentValue}
            mode={mode}
          />
        )}
        {type === 'knob_trimpot' && (
          <KnobGltf
            url={GLB_URLS.knob_trimpot}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            roughness={0.28}
            metalness={0.04}
            zLift={0.15}
            mode={mode}
          />
        )}
        {type === 'switch_toggle_mini' && (
          <SwitchToggleGltf
            finish={merged.finish}
            leverColor={params?.color}
            value={currentValue}
            positions={merged.positions ?? 3}
            mode={mode}
          />
        )}
        {type === 'switch_slide_mini' && (
          <SwitchSlideGltf color={merged.color} value={currentValue} mode={mode} />
        )}
        {type === 'button_tactile' && (
          <ButtonTactileGltf
            url={GLB_URLS.button_tactile}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            pressed={isPressed}
            illuminated={merged.illuminated ?? true}
            bezelDark={false}
            mode={mode}
          />
        )}
        {type === 'button_round_cap' && (
          <ButtonTactileGltf
            url={GLB_URLS.button_round_cap}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            pressed={isPressed}
            illuminated={merged.illuminated ?? false}
            bezelDark
            mode={mode}
          />
        )}
        {type === 'button_rect' && (
          <ButtonTactileGltf
            url={GLB_URLS.button_rect}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            pressed={isPressed}
            illuminated={merged.illuminated ?? false}
            bezelDark
            mode={mode}
          />
        )}
        {type === 'fader_sifam' && (
          <FaderGltf
            url={GLB_URLS.fader_sifam}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            travelMm={merged.travelMm ?? 30}
            translucentIndicator
            illuminated={merged.illuminated ?? false}
            hideTicks={merged.hideTicks ?? false}
            mode={mode}
          />
        )}
        {type === 'fader_intellijel' && (
          <FaderGltf
            url={GLB_URLS.fader_intellijel}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            travelMm={merged.travelMm ?? 45}
            translucentIndicator={false}
            illuminated={false}
            hideTicks={merged.hideTicks ?? false}
            capRoughness={0.22}
            mode={mode}
          />
        )}
        {type === 'fader_roland' && (
          <FaderGltf
            url={GLB_URLS.fader_roland}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            travelMm={merged.travelMm ?? 30}
            translucentIndicator={false}
            illuminated={false}
            hideTicks={merged.hideTicks ?? false}
            mode={mode}
          />
        )}
        {type === 'fader_roland_500' && (
          <FaderGltf
            url={GLB_URLS.fader_roland_500}
            color={merged.color}
            accentColor={params?.accentColor ?? getAutoContrastIndicatorColor(merged.color)}
            value={currentValue}
            travelMm={merged.travelMm ?? 20}
            translucentIndicator={false}
            illuminated={false}
            hideTicks={merged.hideTicks ?? false}
            capRoughness={0.38}
            mode={mode}
          />
        )}
        {type === 'fader_led_pill' && (
          <FaderGltf
            url={GLB_URLS.fader_led_pill}
            color={merged.color}
            accentColor={merged.accentColor}
            value={currentValue}
            travelMm={merged.travelMm ?? 45}
            translucentIndicator
            illuminated={merged.illuminated ?? true}
            hideTicks={merged.hideTicks ?? false}
            capRoughness={0.16}
            mode={mode}
          />
        )}
        {type === 'led_3mm' && (
          <LedGltf
            url={GLB_URLS.led_3mm}
            color={merged.color}
            value={merged.value}
            finish={merged.finish}
            metallicBezel={false}
            mode={mode}
          />
        )}
        {type === 'led_5mm' && (
          <LedGltf
            url={GLB_URLS.led_5mm}
            color={merged.color}
            value={merged.value}
            finish={merged.finish}
            metallicBezel
            mode={mode}
          />
        )}
        {type === 'oled_screen' && (
          <OledScreenGltf
            widthMm={(merged.screenWidthMm ?? 28) * scale}
            heightMm={(merged.screenHeightMm ?? 16) * scale}
            accentColor={merged.accentColor}
            displayText={merged.displayText ?? 'OSC A  440Hz'}
            screenStyle={merged.screenStyle ?? 'waveform'}
            flushBezel={merged.flushBezel ?? false}
            mode={mode}
          />
        )}
        {type === 'sd_card_slot' && (
          <SdCardSlotGltf finish={merged.finish} mode={mode} />
        )}
        {type === 'screw_knurlie' && (
          <ScrewGltf url={GLB_URLS.screw_knurlie} finish={merged.finish} mode={mode} />
        )}
        {type === 'screw_m3' && (
          <ScrewGltf url={GLB_URLS.screw_m3} finish={merged.finish} mode={mode} />
        )}
      </Suspense>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  JACKS                                                                     */
/* -------------------------------------------------------------------------- */

function JackGltf({
  url,
  finish,
  anodizedColor,
  mode,
}: {
  url: string;
  finish: 'silver' | 'black' | 'gold' | 'brass';
  anodizedColor?: string;
  mode: ArenaRenderMode;
}) {
  const finishMetal = getFinishMaterial(finish);
  const nutMetal = anodizedColor
    ? { color: anodizedColor, metalness: 0.78, roughness: 0.22 }
    : finishMetal;
  const { nodes } = useGLTF(url);
  const nutMesh = nodes.jack_nut as THREE.Mesh | undefined;
  const metalMesh = nodes.jack_metal as THREE.Mesh | undefined;
  const boreMesh = nodes.jack_bore as THREE.Mesh | undefined;

  return (
    <group position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
      {nutMesh && (
        <mesh geometry={nutMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial {...resolveMaterialProps(mode, nutMetal)} />
        </mesh>
      )}
      {metalMesh && (
        <mesh geometry={metalMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, nutMesh ? finishMetal : nutMetal)}
          />
        </mesh>
      )}
      {boreMesh && (
        <mesh geometry={boreMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#06070a', metalness: 0.05, roughness: 0.95 })}
          />
        </mesh>
      )}
    </group>
  );
}

function JackTiptopBuchlaGltf({
  color,
  mode,
}: {
  color: string;
  mode: ArenaRenderMode;
}) {
  const { nodes } = useGLTF(GLB_URLS.jack_tiptop_buchla);
  const collarMesh = nodes.jack_collar as THREE.Mesh | undefined;
  const metalMesh = nodes.jack_metal as THREE.Mesh | undefined;
  const boreMesh = nodes.jack_bore as THREE.Mesh | undefined;

  return (
    <group position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
      {collarMesh && (
        <mesh geometry={collarMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color, metalness: 0.05, roughness: 0.34 })}
          />
        </mesh>
      )}
      {metalMesh && (
        <mesh geometry={metalMesh.geometry} castShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#dce2ea', metalness: 0.92, roughness: 0.2 })}
          />
        </mesh>
      )}
      {boreMesh && (
        <mesh geometry={boreMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#06070a', metalness: 0.05, roughness: 0.95 })}
          />
        </mesh>
      )}
    </group>
  );
}

function JackXlrComboGltf({ mode }: { mode: ArenaRenderMode }) {
  const { nodes } = useGLTF(GLB_URLS.jack_xlr_combo);
  const bodyMesh = nodes.xlr_body as THREE.Mesh | undefined;
  const latchMesh = nodes.xlr_latch as THREE.Mesh | undefined;
  const screwsMesh = nodes.xlr_screws as THREE.Mesh | undefined;
  const contactsMesh = nodes.xlr_contacts as THREE.Mesh | undefined;
  const boreMesh = nodes.xlr_bore as THREE.Mesh | undefined;

  return (
    <group position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
      {bodyMesh && (
        <mesh geometry={bodyMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#232730', metalness: 0.08, roughness: 0.50 })}
          />
        </mesh>
      )}
      {latchMesh && (
        <mesh geometry={latchMesh.geometry} castShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#e8edf5', metalness: 0.94, roughness: 0.16 })}
          />
        </mesh>
      )}
      {screwsMesh && (
        <mesh geometry={screwsMesh.geometry} castShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#14171e', metalness: 0.70, roughness: 0.34 })}
          />
        </mesh>
      )}
      {contactsMesh && (
        <mesh geometry={contactsMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#e4b53c', metalness: 0.94, roughness: 0.20 })}
          />
        </mesh>
      )}
      {boreMesh && (
        <mesh geometry={boreMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#050608', metalness: 0.03, roughness: 0.97 })}
          />
        </mesh>
      )}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  KNOBS                                                                     */
/* -------------------------------------------------------------------------- */

function KnobGltf({
  url,
  indicatorNodeName = 'knob_indicator',
  color,
  accentColor,
  value,
  endless = false,
  roughness,
  metalness,
  zLift,
  mode,
}: {
  url: string;
  indicatorNodeName?: string;
  color: string;
  accentColor: string;
  value: number;
  endless?: boolean;
  roughness: number;
  metalness: number;
  zLift: number;
  mode: ArenaRenderMode;
}) {
  const rotZ = valueToKnobRotationZ(value, endless);
  const { nodes } = useGLTF(url);
  const bodyMesh = nodes.knob_body as THREE.Mesh | undefined;
  const indicatorMesh = nodes[indicatorNodeName] as THREE.Mesh | undefined;

  return (
    <group rotation={[0, 0, rotZ]}>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, zLift]}>
        {bodyMesh && (
          <mesh
            geometry={bodyMesh.geometry}
            position={bodyMesh.position}
            rotation={bodyMesh.rotation}
            scale={bodyMesh.scale}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color, metalness, roughness })}
            />
          </mesh>
        )}
        {indicatorMesh && (
          <mesh
            geometry={indicatorMesh.geometry}
            position={indicatorMesh.position}
            rotation={indicatorMesh.rotation}
            scale={indicatorMesh.scale}
            castShadow
          >
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: accentColor, metalness: 0.02, roughness: 0.3 })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function KnobThreePartGltf({
  url,
  bodyColor,
  capColor,
  pointerColor,
  value,
  bodyRoughness,
  metallicCap,
  zLift,
  mode,
}: {
  url: string;
  bodyColor: string;
  capColor: string;
  pointerColor: string;
  value: number;
  bodyRoughness: number;
  metallicCap: boolean;
  zLift: number;
  mode: ArenaRenderMode;
}) {
  const rotZ = valueToKnobRotationZ(value);
  const { nodes } = useGLTF(url);
  const bodyMesh = nodes.knob_body as THREE.Mesh | undefined;
  const capMesh = nodes.knob_cap as THREE.Mesh | undefined;
  const pointerMesh = nodes.knob_pointer as THREE.Mesh | undefined;

  return (
    <group rotation={[0, 0, rotZ]}>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, zLift]}>
        {bodyMesh && (
          <mesh geometry={bodyMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: bodyColor,
                metalness: 0.05,
                roughness: bodyRoughness,
              })}
            />
          </mesh>
        )}
        {capMesh && (
          <mesh geometry={capMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(
                mode,
                metallicCap
                  ? { color: capColor, metalness: 0.88, roughness: 0.24 }
                  : { color: capColor, metalness: 0.03, roughness: 0.34 },
              )}
            />
          </mesh>
        )}
        {pointerMesh && (
          <mesh geometry={pointerMesh.geometry}>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: pointerColor,
                metalness: 0.02,
                roughness: 0.28,
              })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function KnobAluminumGltf({
  finish,
  accentColor,
  value,
  mode,
}: {
  finish: 'silver' | 'black' | 'gold' | 'brass';
  accentColor: string;
  value: number;
  mode: ArenaRenderMode;
}) {
  const rotZ = valueToKnobRotationZ(value);
  const metal = getFinishMaterial(finish);
  const { nodes } = useGLTF(GLB_URLS.knob_aluminum);
  const bodyMesh = nodes.knob_body as THREE.Mesh | undefined;
  const indicatorMesh = nodes.knob_indicator as THREE.Mesh | undefined;

  return (
    <group rotation={[0, 0, rotZ]}>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.2]}>
        {bodyMesh && (
          <mesh geometry={bodyMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial {...resolveMaterialProps(mode, metal)} />
          </mesh>
        )}
        {indicatorMesh && (
          <mesh
            geometry={indicatorMesh.geometry}
            position={indicatorMesh.position}
            rotation={indicatorMesh.rotation}
            scale={indicatorMesh.scale}
          >
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: accentColor, metalness: 0.05, roughness: 0.4 })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  SWITCHES, BUTTONS, FADERS                                                 */
/* -------------------------------------------------------------------------- */

function SwitchToggleGltf({
  finish,
  leverColor,
  value,
  positions,
  mode,
}: {
  finish: 'silver' | 'black' | 'gold' | 'brass';
  leverColor?: string;
  value: number;
  positions: 2 | 3;
  mode: ArenaRenderMode;
}) {
  const metal = getFinishMaterial(finish);
  const { nodes } = useGLTF(GLB_URLS.switch_toggle_mini);
  const baseMesh = nodes.toggle_base as THREE.Mesh | undefined;
  const socketMesh = nodes.toggle_socket as THREE.Mesh | undefined;
  const leverMesh = nodes.toggle_lever as THREE.Mesh | undefined;

  let targetTiltDeg = 0;
  if (positions === 2) {
    targetTiltDeg = value >= 0.5 ? -24 : 24;
  } else {
    if (value < 0.33) targetTiltDeg = 24;
    else if (value > 0.66) targetTiltDeg = -24;
    else targetTiltDeg = 0;
  }

  const leverGroupRef = useRef<THREE.Group | null>(null);
  const targetRad = THREE.MathUtils.degToRad(targetTiltDeg);
  useFrame((_, delta) => {
    if (!leverGroupRef.current) return;
    leverGroupRef.current.rotation.x = THREE.MathUtils.damp(
      leverGroupRef.current.rotation.x,
      targetRad,
      24,
      Math.min(delta, 0.05),
    );
  });

  return (
    <group>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {baseMesh && (
          <mesh geometry={baseMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial {...resolveMaterialProps(mode, metal)} />
          </mesh>
        )}
        {socketMesh && (
          <mesh geometry={socketMesh.geometry}>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#08090c', metalness: 0.1, roughness: 0.9 })}
            />
          </mesh>
        )}
      </group>
      {/* Bat handle pivots smoothly around its bushing seat at z = 3.45 mm */}
      <group ref={leverGroupRef} position={[0, 0, 3.45]} rotation={[targetRad, 0, 0]}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          {leverMesh && (
            <mesh geometry={leverMesh.geometry} castShadow>
              <meshStandardMaterial
                {...resolveMaterialProps(
                  mode,
                  leverColor
                    ? { color: leverColor, metalness: 0.06, roughness: 0.3 }
                    : { color: '#eef2f7', metalness: 0.96, roughness: 0.12 },
                )}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

function SwitchSlideGltf({
  color,
  value,
  mode,
}: {
  color: string;
  value: number;
  mode: ArenaRenderMode;
}) {
  const targetSlideX = value >= 0.5 ? 1.55 : -1.55;
  const sliderGroupRef = useRef<THREE.Group | null>(null);
  useFrame((_, delta) => {
    if (!sliderGroupRef.current) return;
    sliderGroupRef.current.position.x = THREE.MathUtils.damp(
      sliderGroupRef.current.position.x,
      targetSlideX,
      26,
      Math.min(delta, 0.05),
    );
  });

  const { nodes } = useGLTF(GLB_URLS.switch_slide_mini);
  const bezelMesh = nodes.switch_bezel as THREE.Mesh | undefined;
  const cavityMesh = nodes.switch_cavity as THREE.Mesh | undefined;
  const sliderMesh = nodes.switch_slider as THREE.Mesh | undefined;

  return (
    <group>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {bezelMesh && (
          <mesh geometry={bezelMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#1a1d23', metalness: 0.45, roughness: 0.48 })}
            />
          </mesh>
        )}
        {cavityMesh && (
          <mesh geometry={cavityMesh.geometry}>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#050608', metalness: 0.05, roughness: 0.96 })}
            />
          </mesh>
        )}
      </group>
      <group ref={sliderGroupRef} position={[targetSlideX, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {sliderMesh && (
          <mesh geometry={sliderMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color, metalness: 0.06, roughness: 0.36 })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function ButtonTactileGltf({
  url,
  color,
  accentColor,
  value,
  pressed = false,
  illuminated,
  bezelDark,
  mode,
}: {
  url: string;
  color: string;
  accentColor: string;
  value: number;
  pressed?: boolean;
  illuminated: boolean;
  bezelDark: boolean;
  mode: ArenaRenderMode;
}) {
  const clamped = Math.max(0, Math.min(1, value));
  // Physical spring plunge (-0.95mm while actively held, or gentle -0.35mm latched seat when toggled ON)
  const targetZ = pressed ? -0.95 : -clamped * 0.32;
  const glow = illuminated ? 0.28 + clamped * 1.45 + (pressed ? 0.45 : 0) : 0;

  const capGroupRef = useRef<THREE.Group | null>(null);
  useFrame((_, delta) => {
    if (!capGroupRef.current) return;
    capGroupRef.current.position.z = THREE.MathUtils.damp(
      capGroupRef.current.position.z,
      targetZ,
      30,
      Math.min(delta, 0.05),
    );
  });

  const { nodes } = useGLTF(url);
  const bezelMesh = nodes.button_bezel as THREE.Mesh | undefined;
  const capMesh = nodes.button_cap as THREE.Mesh | undefined;

  return (
    <group>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {bezelMesh && (
          <mesh geometry={bezelMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(
                mode,
                bezelDark
                  ? {
                      color: '#0e1014',
                      metalness: 0.12,
                      roughness: 0.85,
                    }
                  : {
                      color: '#252932',
                      metalness: 0.65,
                      roughness: 0.34,
                    },
              )}
            />
          </mesh>
        )}
      </group>
      <group ref={capGroupRef} position={[0, 0, targetZ]} rotation={[Math.PI / 2, 0, 0]}>
        {capMesh && (
          <mesh geometry={capMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color,
                metalness: 0.03,
                roughness: bezelDark ? 0.24 : 0.32,
                emissive: accentColor,
                emissiveIntensity: glow,
              })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function FaderGltf({
  url,
  color,
  accentColor,
  value,
  travelMm,
  translucentIndicator,
  illuminated,
  hideTicks = false,
  capRoughness = 0.44,
  mode,
}: {
  url: string;
  color: string;
  accentColor: string;
  value: number;
  travelMm: number;
  translucentIndicator: boolean;
  illuminated: boolean;
  hideTicks?: boolean;
  capRoughness?: number;
  mode: ArenaRenderMode;
}) {
  const clamped = Math.max(0, Math.min(1, value));
  const halfTravel = travelMm / 2;
  const capY = -halfTravel + clamped * travelMm;
  const trackHeight = travelMm + (hideTicks ? 6.5 : 8);
  const ticks = useMemo(() => Array.from({ length: 11 }, (_, i) => i / 10), []);

  const { nodes } = useGLTF(url);
  const stemMesh = nodes.fader_stem as THREE.Mesh | undefined;
  const capMesh = nodes.fader_cap as THREE.Mesh | undefined;
  const indicatorMesh = nodes.fader_indicator as THREE.Mesh | undefined;

  return (
    <group>
      {/* Recessed dark slot bezel (slimmed cleanly when panel art already prints real slot) */}
      <mesh position={[0, 0, hideTicks ? 0.14 : 0.22]} receiveShadow>
        <boxGeometry args={[hideTicks ? 2.5 : 4.4, trackHeight, hideTicks ? 0.28 : 0.44]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, { color: '#111318', metalness: 0.2, roughness: 0.85 })}
        />
      </mesh>
      {/* Narrow dust slot */}
      <mesh position={[0, 0, hideTicks ? 0.30 : 0.46]}>
        <boxGeometry args={[1.45, travelMm + 3, 0.12]} />
        <meshStandardMaterial
          {...resolveMaterialProps(mode, { color: '#040507', metalness: 0.1, roughness: 0.96 })}
        />
      </mesh>
      {/* Printed scale tick marks left & right of slot (hidden when panel art prints its own) */}
      {!hideTicks &&
        ticks.map((t, i) => {
        const y = -halfTravel + t * travelMm;
        const isMajor = i === 0 || i === 5 || i === 10;
        const tickW = isMajor ? 2.1 : 1.2;
        return (
          <group key={i} position={[0, y, 0.08]}>
            <mesh position={[-4.5 - tickW / 2, 0, 0]}>
              <boxGeometry args={[tickW, isMajor ? 0.42 : 0.28, 0.08]} />
              <meshStandardMaterial
                {...resolveMaterialProps(mode, { color: '#9ca3af', roughness: 0.6 })}
              />
            </mesh>
            <mesh position={[4.5 + tickW / 2, 0, 0]}>
              <boxGeometry args={[tickW, isMajor ? 0.42 : 0.28, 0.08]} />
              <meshStandardMaterial
                {...resolveMaterialProps(mode, { color: '#9ca3af', roughness: 0.6 })}
              />
            </mesh>
          </group>
        );
      })}
      {/* Blender CAD fader cap sliding cleanly along Y */}
      <group position={[0, capY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {stemMesh && (
          <mesh geometry={stemMesh.geometry}>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#cbd5e1', metalness: 0.9, roughness: 0.24 })}
            />
          </mesh>
        )}
        {capMesh && (
          <mesh geometry={capMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color, metalness: 0.05, roughness: capRoughness })}
            />
          </mesh>
        )}
        {indicatorMesh && (
          <mesh
            geometry={indicatorMesh.geometry}
            position={indicatorMesh.position}
            rotation={indicatorMesh.rotation}
            scale={indicatorMesh.scale}
          >
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: accentColor,
                roughness: translucentIndicator ? 0.28 : 0.35,
                metalness: 0.02,
                transparent: translucentIndicator && !illuminated,
                opacity: translucentIndicator && !illuminated ? 0.85 : 1,
                emissive: illuminated ? accentColor : '#000000',
                emissiveIntensity: illuminated ? 0.8 + clamped * 1.4 : 0,
              })}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  LEDS & DISPLAYS                                                           */
/* -------------------------------------------------------------------------- */

function LedGltf({
  url,
  color,
  value,
  finish,
  metallicBezel,
  mode,
}: {
  url: string;
  color: string;
  value: number;
  finish: 'silver' | 'black' | 'gold' | 'brass';
  metallicBezel: boolean;
  mode: ArenaRenderMode;
}) {
  const brightness = Math.max(0, Math.min(1, value));
  const metal = getFinishMaterial(finish);
  const { nodes } = useGLTF(url);
  const bezelMesh = nodes.led_bezel as THREE.Mesh | undefined;
  const lensMesh = nodes.led_lens as THREE.Mesh | undefined;

  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {bezelMesh && (
        <mesh geometry={bezelMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(
              mode,
              metallicBezel
                ? metal
                : { color: '#1b1e25', metalness: 0.25, roughness: 0.55 },
            )}
          />
        </mesh>
      )}
      {lensMesh && (
        <mesh geometry={lensMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, {
              color,
              metalness: 0.04,
              roughness: 0.14,
              emissive: color,
              emissiveIntensity: brightness * 2.2,
            })}
          />
        </mesh>
      )}
    </group>
  );
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function OledScreenGltf({
  widthMm,
  heightMm,
  accentColor,
  displayText,
  screenStyle = 'waveform',
  flushBezel = false,
  mode,
}: {
  widthMm: number;
  heightMm: number;
  accentColor: string;
  displayText: string;
  screenStyle?: 'waveform' | 'pamela_bpm' | 'sample_drum';
  flushBezel?: boolean;
  mode: ArenaRenderMode;
}) {
  const texture = useMemo(
    () => createOledTexture(accentColor, displayText, screenStyle),
    [accentColor, displayText, screenStyle],
  );
  useEffect(() => () => texture.dispose(), [texture]);

  // Flush rounded-rectangle window geometry (for panel-cutout OLEDs like ALM Pamela's NEW Workout)
  // Uses a TRUE HOLLOW perimeter bezel (no solid backplate coplanar with the glass!) so Z-fighting is impossible.
  const flushGeo = useMemo(() => {
    if (!flushBezel) return null;
    const cornerR = Math.min(1.25, heightMm * 0.17);
    const border = 0.45;
    // Outer thin dark cutout rim with a HOLLOW inner cutout matching the glass window
    const rimShape = createRoundedRectShape(widthMm + border * 2, heightMm + border * 2, cornerR + 0.15);
    const holeShape = createRoundedRectShape(widthMm - 0.12, heightMm - 0.12, Math.max(0.2, cornerR - 0.05));
    const holePath = new THREE.Path(holeShape.getPoints(12));
    rimShape.holes.push(holePath);

    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
      curveSegments: 12,
    });
    // Rounded glossy acrylic glass pane with normalized 0..1 UVs (zero overlapping geometry behind or in front!)
    const glassShape = createRoundedRectShape(widthMm, heightMm, cornerR);
    const glassGeo = new THREE.ShapeGeometry(glassShape, 12);
    const pos = glassGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + widthMm / 2) / widthMm;
      uvs[i * 2 + 1] = (pos.getY(i) + heightMm / 2) / heightMm;
    }
    glassGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return { rimGeo, glassGeo };
  }, [flushBezel, widthMm, heightMm]);

  useEffect(() => {
    return () => {
      flushGeo?.rimGeo.dispose();
      flushGeo?.glassGeo.dispose();
    };
  }, [flushGeo]);

  const { nodes } = useGLTF(GLB_URLS.oled_bezel);
  const bezelMesh = nodes.oled_bezel as THREE.Mesh | undefined;

  if (flushBezel && flushGeo) {
    return (
      <group>
        {/* Hollow perimeter panel-cutout bezel (z = 0.04 .. 0.34, open center — zero overlap with glass!) */}
        <mesh geometry={flushGeo.rimGeo} position={[0, 0, 0.04]}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, {
              color: '#1b1113',
              metalness: 0.35,
              roughness: 0.45,
            })}
          />
        </mesh>
        {/* Flush glossy ruby-tinted OLED glass pane sitting cleanly inside the hollow bezel at z = 0.22 */}
        <mesh geometry={flushGeo.glassGeo} position={[0, 0, 0.22]}>
          {mode === 'realistic' ? (
            <meshStandardMaterial
              map={texture}
              emissiveMap={texture}
              emissive="#ffffff"
              emissiveIntensity={1.2}
              roughness={0.07}
              metalness={0.14}
            />
          ) : (
            <meshStandardMaterial
              {...resolveMaterialProps(mode, { color: '#261418', roughness: 0.35 })}
            />
          )}
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Recessed beveled anodized frame scaled proportionally to target active window */}
      <group scale={[widthMm / 28, heightMm / 16, 1]} rotation={[Math.PI / 2, 0, 0]}>
        {bezelMesh && (
          <mesh geometry={bezelMesh.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#13161c',
                metalness: 0.65,
                roughness: 0.34,
              })}
            />
          </mesh>
        )}
      </group>
      {/* Recessed glossy OLED glass seated cleanly inside the chamfered reveal */}
      <mesh position={[0, 0, 0.42]}>
        <planeGeometry args={[widthMm, heightMm]} />
        {mode === 'realistic' ? (
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={1.15}
            roughness={0.1}
            metalness={0.18}
          />
        ) : (
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#181c24', roughness: 0.4 })}
          />
        )}
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  MOUNTING HARDWARE & SLOTS                                                 */
/* -------------------------------------------------------------------------- */

function SdCardSlotGltf({
  finish,
  mode,
}: {
  finish: 'silver' | 'black' | 'gold' | 'brass';
  mode: ArenaRenderMode;
}) {
  const metal = getFinishMaterial(finish);
  const { nodes } = useGLTF(GLB_URLS.sd_card_slot);
  const bezelMesh = nodes.slot_bezel as THREE.Mesh | undefined;
  const cavityMesh = nodes.slot_cavity as THREE.Mesh | undefined;
  const cardMesh = nodes.sd_card as THREE.Mesh | undefined;

  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {bezelMesh && (
        <mesh geometry={bezelMesh.geometry} receiveShadow>
          <meshStandardMaterial {...resolveMaterialProps(mode, metal)} />
        </mesh>
      )}
      {cavityMesh && (
        <mesh geometry={cavityMesh.geometry}>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#050608', metalness: 0.05, roughness: 0.96 })}
          />
        </mesh>
      )}
      {cardMesh && (
        <mesh geometry={cardMesh.geometry} castShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#1b1e24', metalness: 0.08, roughness: 0.42 })}
          />
        </mesh>
      )}
    </group>
  );
}

function ScrewGltf({
  url,
  finish,
  mode,
}: {
  url: string;
  finish: 'silver' | 'black' | 'gold' | 'brass';
  mode: ArenaRenderMode;
}) {
  const metal = getFinishMaterial(finish);
  const { nodes } = useGLTF(url);
  const washerMesh = nodes.screw_washer as THREE.Mesh | undefined;
  const metalMesh = nodes.screw_metal as THREE.Mesh | undefined;

  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {washerMesh && (
        <mesh geometry={washerMesh.geometry} receiveShadow>
          <meshStandardMaterial
            {...resolveMaterialProps(mode, { color: '#e5e7eb', metalness: 0.02, roughness: 0.65 })}
          />
        </mesh>
      )}
      {metalMesh && (
        <mesh geometry={metalMesh.geometry} castShadow receiveShadow>
          <meshStandardMaterial {...resolveMaterialProps(mode, metal)} />
        </mesh>
      )}
    </group>
  );
}
