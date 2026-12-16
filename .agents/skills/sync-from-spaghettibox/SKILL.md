---
name: sync-from-spaghettibox
description: >-
  Sync 3D hardware parts, GLB models, faceplate images, module specs, and
  lighting/rendering improvements from the main Spaghetti Box repo
  (/Users/bruceblay/web/modular-rack-planner) into this standalone
  modular.bruceblay.com mini-app (/Users/bruceblay/web/modular-rig).
  Use when checking for upstream updates to modules, faders, knobs, jacks,
  faceplate rendering, or scene lighting.
---

# Sync from Spaghetti Box (`modular-rack-planner`)

This repo (`modular-rig` / `modular.bruceblay.com`) is a standalone 3D studio showcase of Bruce's personal 16-module rig (Arturia RackBrute 6U + Buchla 296t on the desk). Ongoing hardware modeling, module spec fixes, faceplate texture enhancements, and lighting improvements happen first in the main monorepo:

- **Upstream source:** `/Users/bruceblay/web/modular-rack-planner` (`spaghettibox.app`)
- **Target mini-app:** `/Users/bruceblay/web/modular-rig` (`modular.bruceblay.com`)

Only sync assets and code for the modules and parts actually used by `src/data/bruceRig.ts` — do **not** pull in the full Spaghetti Box catalog or unrelated cases/parts.

## File Mapping

| Upstream (`modular-rack-planner`) | Target (`modular-rig`) | Notes |
| --- | --- | --- |
| `packages/catalog/src/data/arturiaRackBrute6U.ts` | `src/data/arturiaRackBrute6U.ts` | Strip/adjust `@spaghettibox/*` imports to relative `../schema/*` |
| `packages/catalog/src/data/benchmarkModules.ts` | `src/data/benchmarkModules.ts` | Check control coords, roles, params (`manualUrl` optional) |
| `packages/catalog/src/data/userRackModules.ts` | `src/data/userRackModules.ts` | Check control coords, roles, params |
| `packages/catalog/src/data/libraryModules.ts` | `src/data/libraryModules.ts` | Contains `tiptop-buchla-296t` and `befaco-instrument-interface-v2` |
| `packages/hardware/src/BrickMesh.tsx` | `src/components3d/BrickMesh.tsx` | Port only changes affecting parts used in `src/data/` |
| `packages/hardware/src/ModuleAssembly.tsx` | `src/components3d/ModuleAssembly.tsx` | Faceplate texture enhancement, rear PCB block, screw layout |
| `packages/hardware/src/ArturiaRackBrute6U.tsx` | `src/components3d/ArturiaRackBrute6U.tsx` | Case geometry/materials (keep local imports & props) |
| `packages/hardware/src/PatchCableSystem.tsx` | `src/components3d/PatchCableSystem.tsx` | Cable drape/plug materials |
| `packages/hardware/assets/models/{bricks,cases}/` | `public/models/{bricks,cases}/` | Copy only GLBs already present in `modular-rig` (or newly referenced by its modules) |
| `packages/catalog/assets/reference-images/{modules,cases}/` | `public/reference-images/{modules,cases}/` | Copy only images already present in `modular-rig` |
| `apps/web/components/Stage.tsx` | `src/scene3d/ModularStudioScene.tsx` | Tone mapping, 3-point lighting, shadow settings |

## Step-by-Step Sync Procedure

### 1. List the parts and modules currently used in `modular-rig`

```bash
rg -o "part: '[^']+'" /Users/bruceblay/web/modular-rig/src/data/ | cut -d: -f2- | sort -u
```

### 2. Diff GLB models and reference images

Compare only files that exist in `modular-rig` (ignore `Only in ...` lines from upstream):

```bash
UPSTREAM=/Users/bruceblay/web/modular-rack-planner
TARGET=/Users/bruceblay/web/modular-rig

diff -rq "$TARGET/public/models" "$UPSTREAM/packages/hardware/assets/models" | grep "^Files " || true
diff -rq "$TARGET/public/reference-images" "$UPSTREAM/packages/catalog/assets/reference-images" | grep "^Files " || true
```

Copy any differing GLBs or images from upstream into `$TARGET/public/...`. Whenever a GLB changes, check its corresponding `*Gltf` component in `$UPSTREAM/packages/hardware/src/BrickMesh.tsx` for node-name or material changes (e.g. `JackTiptopBuchlaGltf`, `FaderGltf`, `KnobThreePartGltf`).

### 3. Diff module data files

```bash
for f in arturiaRackBrute6U.ts benchmarkModules.ts userRackModules.ts libraryModules.ts; do
  echo "=== $f ==="
  diff -u "$TARGET/src/data/$f" "$UPSTREAM/packages/catalog/src/data/$f" || true
done
```

Port control position, scale, color, role, and `part` updates. Check whether any updated `part` requires a new GLB from `packages/hardware/assets/models/bricks/` and a new entry in `GLB_URLS` + `BrickMesh.tsx` + `src/schema/components.ts`.

### 4. Check hardware renderer & lighting changes

Inspect recent upstream commits touching shared 3D components and stage lighting:

```bash
git -C "$UPSTREAM" log --oneline -n 20 -- \
  packages/hardware/src/BrickMesh.tsx \
  packages/hardware/src/ModuleAssembly.tsx \
  packages/hardware/src/ArturiaRackBrute6U.tsx \
  packages/hardware/src/PatchCableSystem.tsx \
  apps/web/components/Stage.tsx
```

When porting changes:
- **Imports:** `modular-rack-planner` uses `@spaghettibox/catalog/*` and `@spaghettibox/hardware/*`; keep relative imports (`../schema/*`, `./*`) in `modular-rig`.
- **Day/night mode:** In `src/scene3d/ModularStudioScene.tsx`, any directional or hemisphere light added or tuned must stay wired into `lightBaseRef` and `useFrame`'s `nightLevelRef` dimmer so the wall light switch continues to dim the room smoothly.
- **No outboard/build-mode bloat:** Skip `OutboardBlockMesh` or Spaghetti Box-specific Build/Study UI props when syncing `ModuleAssembly.tsx`.

### 5. Verify

Run both typecheck and production build in `modular-rig`:

```bash
npm --prefix /Users/bruceblay/web/modular-rig run typecheck
npm --prefix /Users/bruceblay/web/modular-rig run build
```
