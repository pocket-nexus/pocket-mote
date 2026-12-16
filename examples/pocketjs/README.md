# PocketJS Firmware Examples

These examples embed Three.js scenes baked by Mote inside Solid TSX pages and
build device firmware with `pocket build` and `@pocketjs/targets`. Board BSPs,
display drivers, touch controllers and host runtime loops live in
`@pocketjs/targets`; this repository provides the TSX apps, Three.js scenes
and Mote native renderer modules.

| Config | App | Board target | Display path | Native modules |
| --- | --- | --- | --- | --- |
| [`sf32lb57.config.ts`](sf32lb57.config.ts) | [Ocean Atlas](app/OceanAtlas.tsx) | `@pocketjs/targets/sifli-sf32lb57-mosaicox` | 480×480 CO5300 with EPIC scaling | `mote3dModule` |
| [`stopwatch.config.ts`](stopwatch.config.ts) | [Ocean Atlas](app/OceanAtlas.tsx) | `@pocketjs/targets/m5stack-stopwatch` | 466×466 CO5300 with software scaling and DMA | `mote3dModule` |
| [`stopwatch-dial.config.ts`](stopwatch-dial.config.ts) | [Mote Dial](dial/DialApp.tsx) | `@pocketjs/targets/m5stack-stopwatch` | 466×466 CO5300 with software scaling and DMA | `mote3dModule`, `stopwatchDialModule` |

## Prerequisites

1. A [PocketJS](https://github.com/pocket-nexus/pocketjs) checkout with Mote
   and external host target support (tracked in
   [pocket-nexus/pocketjs#817](https://github.com/pocket-nexus/pocketjs/pull/817)).
   Set `POCKETJS_ROOT` if that checkout is outside `../pocketjs`.
2. Device toolchain for the target you build:
   - **ESP32-S3 StopWatch**: ESP-IDF (`IDF_PATH`, `export.sh`, or `~/esp/esp-idf`)
     and the Espressif Rust toolchain (`esp`).
   - **SF32LB57 MosaicoX**: SiFli SDK (`SIFLI_SDK_PATH`, `RTT_ROOT`, or
     `~/Documents/OpenSiFli/SiFli-SDK`), Arm GCC (`arm-none-eabi-gcc`), and Rust
     target `thumbv8m.main-none-eabihf`.

## Build and flash

Run commands from the `pocket-mote` root. `bun run pocket` wraps
`$POCKETJS_ROOT/tools/pocket.ts` and sets `POCKET_MOTE_ROOT` to this checkout.

```sh
export POCKETJS_ROOT=/path/to/pocketjs
bun install --frozen-lockfile
(cd "$POCKETJS_ROOT" && bun install --frozen-lockfile)

# Compile a .pkb bundle without a device SDK
bun run pocket compile --config examples/pocketjs/stopwatch.config.ts

# Build firmware images (.pocket-build/...)
bun run pocket build --config examples/pocketjs/stopwatch.config.ts
bun run pocket build --config examples/pocketjs/stopwatch-dial.config.ts
bun run pocket build --config examples/pocketjs/sf32lb57.config.ts
```

Pass `--deploy` to flash the resulting image (`esptool` via `idf.py` on
StopWatch; `sftool` on SF32LB57). Extra arguments after `--` pass through to the
target's flash adapter:

```sh
# ESP32-S3 StopWatch
bun run pocket build --config examples/pocketjs/stopwatch.config.ts \
  --deploy -- --port /dev/cu.usbmodemXXXX

# SF32LB57 MosaicoX (pass --dry-run to inspect the sftool command without flashing)
bun run pocket build --config examples/pocketjs/sf32lb57.config.ts \
  --deploy -- --port /dev/cu.usbserial-XXXX
```

With `POCKETJS_ROOT` set, `bun run test` validates the Mote binary headers and
dependency graph produced by PocketJS's scene baker for both `app` and `dial`.
The standalone `bun run firmware` and `bun run preview` commands have no
PocketJS dependency.

## Native module composition

- [`native/mote.ts`](native/mote.ts) defines `mote3dModule`, a cross-platform
  `NativeModule` consumed by both ESP-IDF (`native/esp-idf/mote_plugin`) and
  SiFli SCons (`native/sifli/mote_plugin.c` + `sram.ld`). It contributes the
  `ui.mote` host capability, registers `mote_bridge_install` in `onGuestReady`
  and runs `mote_bridge_render_dirty` in `beforePresent`.
- [`native/stopwatch_dial.ts`](native/stopwatch_dial.ts) defines
  `stopwatchDialModule`, an ESP-IDF module that mounts StopWatch hardware
  (BMI270 IMU, AXP2101 battery, DRV2605L haptics, piezo chime, and KEYA/KEYB
  buttons) onto `globalThis.__stopwatch` via `onGuestReady` and `onTick`.

## Embed a scene

Put `mote.json` next to the TSX entry. A path is relative to that file.
The `mote:` prefix resolves from `POCKET_MOTE_ROOT`. Ocean Atlas uses
[`mote:examples/swim.ts`](app/mote.json) from this checkout.

```json
{ "reef": "./reef.ts" }
```

In `reef.ts`, import `three` and export a `THREE.Scene` as `scene` or
`default`. Export a `PerspectiveCamera` as `camera` or add one to the scene.
Export an `AnimationClip` as `clip` or use one entry in `scene.animations`.
Install `three` where the scene module resolves it. Keep the Three.js imports
in the host module. The TSX bundle refers to the compiled scene by name.

```tsx
import { createSignal } from "solid-js";
import { View } from "@pocketjs/framework/components";
import { Canvas, useScene } from "@pocketjs/framework/mote";

export function Reef() {
  const [yaw, turn] = createSignal(0);
  const scene = useScene("reef", { yaw });
  return (
    <View style={{ width: 256, height: 256 }} onPress={() => turn(a => a + 0.2)}>
      <Canvas scene={scene} style={{ width: 256, height: 256 }} />
    </View>
  );
}
```

`pitch` and `yaw` are accessors in radians. `play()`, `pause()` and
`seek(seconds)` control a loop. `time()` and `duration` are in seconds.
`playing()` reports playback state. Animated clips start on mount unless
`autoplay: false` is set. Canvases bound to the same scene share one texture.
Removing the last canvas releases the native scene and texture.
