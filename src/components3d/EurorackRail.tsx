import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { EURORACK_STANDARDS } from '../schema/components.ts';
import { resolveMaterialProps, useRenderMode } from './materials.ts';

const RAIL_TILE_URL = '/models/bricks/eurorack_rail_1hp.glb';
useGLTF.preload(RAIL_TILE_URL);

export type RailFinish = 'slate' | 'silver' | 'black';

export interface EurorackRailProps {
  /** Number of 1 HP (5.08 mm) M3 threaded mounting holes along the rail */
  hp: number;
  position?: [number, number, number];
  finish?: RailFinish;
}

function getRailHousingStyle(finish: RailFinish) {
  switch (finish) {
    case 'black':
      return { color: '#1b1f27', metalness: 0.55, roughness: 0.42 };
    case 'silver':
      return { color: '#a8b0bc', metalness: 0.82, roughness: 0.3 };
    case 'slate':
    default:
      return { color: '#22272e', metalness: 0.38, roughness: 0.5 };
  }
}

function EurorackRailInner({ hp, position = [0, 0, 0], finish = 'slate' }: EurorackRailProps) {
  const mode = useRenderMode();
  const { nodes } = useGLTF(RAIL_TILE_URL);

  const extMesh = nodes.rail_extrusion as THREE.Mesh | undefined;
  const stripMesh = nodes.rail_strip as THREE.Mesh | undefined;
  const boreMesh = nodes.rail_bore as THREE.Mesh | undefined;

  const extRef = useRef<THREE.InstancedMesh | null>(null);
  const stripRef = useRef<THREE.InstancedMesh | null>(null);
  const boreRef = useRef<THREE.InstancedMesh | null>(null);

  const housing = useMemo(() => getRailHousingStyle(finish), [finish]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const totalW = hp * EURORACK_STANDARDS.HP_MM;
    const startX = -totalW / 2 + EURORACK_STANDARDS.HP_MM / 2;

    for (let i = 0; i < hp; i++) {
      // Because parent group has rotation={[Math.PI / 2, 0, 0]}, X remains X in tile space!
      dummy.position.set(startX + i * EURORACK_STANDARDS.HP_MM, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      extRef.current?.setMatrixAt(i, dummy.matrix);
      stripRef.current?.setMatrixAt(i, dummy.matrix);
      boreRef.current?.setMatrixAt(i, dummy.matrix);
    }

    if (extRef.current) extRef.current.instanceMatrix.needsUpdate = true;
    if (stripRef.current) stripRef.current.instanceMatrix.needsUpdate = true;
    if (boreRef.current) boreRef.current.instanceMatrix.needsUpdate = true;
  }, [hp, extMesh, stripMesh, boreMesh]);

  return (
    <group position={position}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {extMesh && (
          <instancedMesh
            ref={extRef}
            args={[extMesh.geometry, undefined, hp]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...resolveMaterialProps(mode, housing)} />
          </instancedMesh>
        )}
        {stripMesh && (
          <instancedMesh ref={stripRef} args={[stripMesh.geometry, undefined, hp]} receiveShadow>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#d6ccb4',
                metalness: 0.86,
                roughness: 0.28,
              })}
            />
          </instancedMesh>
        )}
        {boreMesh && (
          <instancedMesh ref={boreRef} args={[boreMesh.geometry, undefined, hp]}>
            <meshStandardMaterial
              {...resolveMaterialProps(mode, {
                color: '#080a0e',
                metalness: 0.1,
                roughness: 0.95,
              })}
            />
          </instancedMesh>
        )}
      </group>
    </group>
  );
}

/**
 * Reusable CAD Eurorack mounting rail with instanced 1 HP (5.08 mm) M3 threaded holes.
 * Renders any case width (26 HP, 58 HP, 88 HP, 104 HP, ...) in 3 draw calls total.
 */
export function EurorackRail(props: EurorackRailProps) {
  return (
    <Suspense fallback={null}>
      <EurorackRailInner {...props} />
    </Suspense>
  );
}
