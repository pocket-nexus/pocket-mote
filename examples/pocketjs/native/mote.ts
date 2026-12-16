import { resolve } from "node:path";
import { defineNativeModule } from "@pocketjs/targets/core";

export const MOTE_ROOT = resolve(import.meta.dir, "../../..");

// Expose POCKET_MOTE_ROOT to PocketJS compiler's `bakeMoteScenes()` before compilation starts.
process.env.POCKET_MOTE_ROOT ??= MOTE_ROOT;

/**
 * Cross-platform Mote 3D scene renderer and QuickJS bindings (`@pocketjs/framework/mote`).
 * Composes into both ESP-IDF (CMake) and SiFli SDK (SCons) board targets via `.compose()`.
 */
export const mote3dModule = defineNativeModule({
  id: "pocket-mote-3d",
  root: import.meta.dir,
  description: "Mote 3D binary scene renderer and QuickJS bindings",
  capabilities: ["ui.mote"],
  hooks: {
    headers: ["mote_plugin.h"],
    onGuestReady: "mote_plugin_on_guest_ready",
    beforePresent: "mote_plugin_before_present",
  },
  espIdf: {
    components: ["esp-idf/mote_plugin"],
    requires: ["mote_plugin"],
    env: { POCKET_MOTE_ROOT: MOTE_ROOT },
  },
  sifli: {
    sources: ["sifli/mote_plugin.c"],
    includeDirs: ["sifli"],
    projConf: ["CONFIG_POCKETJS_MOTE=y", "CONFIG_POCKETJS_EPIC_BGR565=y"],
    linkerOrderFile: "sifli/sram.ld",
    env: { POCKET_MOTE_ROOT: MOTE_ROOT },
  },
});
