// Browser port of the CyberPet Rust backend (github.com/verdoxOP/deskimon src-tauri):
//   config.rs  -> Config + defaults, persisted in localStorage instead of config.toml
//   state.rs   -> the same priority state machine: typing > music > sleep > wander
//   input      -> keydown/pointer events on this page instead of /dev/input (evdev)
//   media.rs   -> the site's Music app instead of playerctl
//   hyprland.rs-> the web compositor's fullscreen state instead of hyprctl
// Voice chat (pactl) has no browser equivalent, so the vc state never fires here.

import { getCompositorState } from "@/lib/hypr/hypr-ipc";
import type { TauriBridge, Unlisten } from "./tauri-bridge";

export interface PetConfig {
  activePokemonId: number;
  wanderEnabled: boolean;
  typingEnabled: boolean;
  musicEnabled: boolean;
  vcEnabled: boolean;
  hideOnFullscreen: boolean;
  sleepAfterSecs: number;
  typingDecayMs: number;
  pollIntervalMs: number;
  walkSpeed: number;
  scale: number;
  vcApps: string[];
  wanderBounds: [number, number, number, number] | null;
}

export type PetState = "wander" | "sleep" | "typing" | "dance" | "vc";

export interface StatePayload {
  state: PetState;
  meta?: { track?: string; vcApp?: string };
}

const STORAGE_KEY = "cyberpet:config";
const ENABLED_KEY = "cyberpet:enabled";

export const DEFAULT_CONFIG: PetConfig = {
  // Pikachu: electric type, fits a cyberpunk rice.
  activePokemonId: 25,
  wanderEnabled: true,
  typingEnabled: true,
  musicEnabled: true,
  vcEnabled: false,
  hideOnFullscreen: true,
  sleepAfterSecs: 180,
  typingDecayMs: 1800,
  pollIntervalMs: 500,
  walkSpeed: 40,
  scale: 100,
  vcApps: [],
  wanderBounds: null,
};

type Listener = (payload: unknown) => void;

export interface PetUiHandlers {
  showContextMenu: (x: number, y: number) => void;
  openSettings: () => void;
  openRegionPicker: () => void;
  closeRegionPicker: () => void;
}

class PetBackend {
  private loadedConfig: PetConfig | null = null;
  private lastKeyAt = 0;
  private lastInputAt = Date.now();
  private music: { playing: boolean; track: string | null } = { playing: false, track: null };
  private lastState: StatePayload = { state: "wander" };
  private hidden = false;
  private listeners = new Map<string, Set<Listener>>();
  private timer: number | null = null;
  private ui: PetUiHandlers | null = null;
  private lastPointer = { x: 0, y: 0 };

  private get config(): PetConfig {
    if (!this.loadedConfig) {
      this.loadedConfig = this.loadConfig();
    }
    return this.loadedConfig;
  }

  // "Quit CyberPet" from the menu hides the pet until its settings app is opened again
  isEnabled(): boolean {
    try {
      return localStorage.getItem(ENABLED_KEY) !== "0";
    } catch {
      return true;
    }
  }

  setEnabled(enabled: boolean) {
    try {
      localStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
    } catch {
      // storage unavailable: applies to this session only
    }
    this.emit("pet://enabled", { enabled });
  }

  start(ui: PetUiHandlers): () => void {
    this.ui = ui;

    const onKey = () => {
      const now = Date.now();
      this.lastKeyAt = now;
      this.lastInputAt = now;
    };
    const onPointer = (e: PointerEvent) => {
      this.lastInputAt = Date.now();
      this.lastPointer = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    this.schedule();

    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      if (this.timer !== null) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
      this.ui = null;
    };
  }

  setMusic(playing: boolean, track: string | null) {
    this.music = { playing, track };
  }

  isHidden(): boolean {
    return this.hidden;
  }

  // state.rs compute(): highest priority wins
  private compute(): StatePayload {
    const cfg = this.config;
    const now = Date.now();

    if (cfg.typingEnabled && this.lastKeyAt > 0 && now - this.lastKeyAt < cfg.typingDecayMs) {
      return { state: "typing" };
    }
    if (cfg.musicEnabled && this.music.playing) {
      return { state: "dance", meta: { track: this.music.track ?? undefined } };
    }
    const idleTooLong = now - this.lastInputAt > cfg.sleepAfterSecs * 1000;
    return { state: !cfg.wanderEnabled || idleTooLong ? "sleep" : "wander" };
  }

  private tick = () => {
    const next = this.compute();
    const changed =
      next.state !== this.lastState.state || next.meta?.track !== this.lastState.meta?.track;
    if (changed) {
      this.lastState = next;
      this.emit("pet://state", next);
    }

    // hyprland.rs: hide while a window is truly fullscreen on the visible workspace
    const compositor = getCompositorState();
    const fullscreen = compositor.clients.some(
      (c) => c.fullscreen > 0 && c.workspace.id === compositor.activeWorkspace
    );
    const hidden = this.config.hideOnFullscreen && fullscreen;
    if (hidden !== this.hidden) {
      this.hidden = hidden;
      this.emit("pet://visibility", { hidden });
    }
  };

  private schedule() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
    }
    if (this.ui) {
      this.timer = window.setInterval(this.tick, this.config.pollIntervalMs);
    }
  }

  private loadConfig(): PetConfig {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_CONFIG, ...(JSON.parse(saved) as Partial<PetConfig>) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  }

  private saveConfig(next: PetConfig) {
    this.loadedConfig = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable: keep it for this session only
    }
    this.schedule();
    this.emit("pet://config", next);
    this.tick();
  }

  private emit(event: string, payload: unknown) {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }

  // commands.rs, as invoke() targets
  async invoke<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
    switch (command) {
      case "get_config":
        return { ...this.config } as T;
      case "set_config":
        this.saveConfig(args.newConfig as PetConfig);
        return undefined as T;
      case "get_state":
        return this.compute() as T;
      case "show_context_menu":
        this.ui?.showContextMenu(this.lastPointer.x, this.lastPointer.y);
        return undefined as T;
      case "open_settings":
        this.ui?.openSettings();
        return undefined as T;
      case "open_region_picker":
        this.ui?.openRegionPicker();
        return undefined as T;
      case "close_region_picker":
        this.ui?.closeRegionPicker();
        return undefined as T;
      case "set_wander_bounds":
        this.ui?.closeRegionPicker();
        this.saveConfig({
          ...this.config,
          wanderBounds: args.bounds as [number, number, number, number],
        });
        return undefined as T;
      case "get_monitor_size":
        return [window.innerWidth, window.innerHeight] as T;
      default:
        throw new Error(`cyberpet: unknown command ${command}`);
    }
  }

  async listen<T>(event: string, handler: (event: { payload: T }) => void): Promise<Unlisten> {
    const listener: Listener = (payload) => handler({ payload: payload as T });
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
    return () => this.listeners.get(event)?.delete(listener);
  }
}

export const petBackend = new PetBackend();

// invoke/listen for the ported frontends; per-window commands can be layered on top
export function createPetBridge(
  windowCommands: Record<string, (args: Record<string, unknown>) => unknown> = {}
): TauriBridge {
  return {
    invoke: async <T,>(command: string, args: Record<string, unknown> = {}) => {
      const local = windowCommands[command];
      if (local) {
        return local(args) as T;
      }
      return petBackend.invoke<T>(command, args);
    },
    listen: (event, handler) => petBackend.listen(event, handler),
  };
}
