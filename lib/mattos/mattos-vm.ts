import type { Terminal } from "@xterm/xterm";
import type { openpty } from "xterm-pty";

/*
 * Runs the real mattOS ISO in the browser with QEMU compiled to WebAssembly
 * (github.com/ktock/qemu-wasm). mattOS mirrors its console to COM1 and reads
 * keys from COM1, so QEMU's serial port is wired to an xterm.js terminal.
 *
 * The VM is a singleton for the lifetime of the page: QEMU Wasm reserves a large
 * shared memory block and can't be torn down cleanly, so closing the window only
 * detaches the terminal and reopening it attaches the same running machine.
 */

export type MattOSVmStatus =
  | "idle"
  | "downloading"
  | "booting"
  | "running"
  | "unsupported"
  | "error";

export interface MattOSVmState {
  status: MattOSVmStatus;
  message?: string;
}

const QEMU_BASE = "/qemu/";
const ISO_FILE = "mattos.iso";

// -nographic puts COM1 on stdio (the pty). Its escape key moves from Ctrl-A to Ctrl-] so
// Ctrl-A still reaches mattOS. Plain "-serial stdio" stalls input in this QEMU Wasm build.
const QEMU_ARGS = [
  "-nographic",
  "-echr", "0x1d",
  "-M", "pc",
  "-m", "128M",
  "-accel", "tcg,tb-size=256",
  "-nic", "none",
  "-L", "/pack-rom/",
  "-cdrom", "/pack-iso/mattos.iso",
  "-boot", "d",
];

// Emscripten module config shared by out.js and load-rom.js (which reads window.Module)
interface EmscriptenModuleConfig {
  arguments: string[];
  locateFile: (path: string) => string;
  mainScriptUrlOrBlob: string;
  pty: Slave;
  preRun: Array<(mod: EmscriptenModule) => void>;
  TTY?: EmscriptenTTY;
}

interface EmscriptenModule {
  FS: {
    mkdir: (path: string) => void;
    writeFile: (path: string, data: Uint8Array) => void;
  };
}

interface EmscriptenTTY {
  stream_ops: {
    poll: (stream: unknown, timeout: number) => number;
  };
}

type ModuleFactory = (config: EmscriptenModuleConfig) => Promise<unknown>;

type Slave = ReturnType<typeof openpty>["slave"];

let state: MattOSVmState = { status: "idle" };
let terminal: Terminal | null = null;
let terminalHost: HTMLDivElement | null = null;
const listeners = new Set<(state: MattOSVmState) => void>();

function setState(next: MattOSVmState) {
  state = next;
  listeners.forEach((listener) => listener(state));
}

export function getMattOSVmState(): MattOSVmState {
  return state;
}

export function subscribeMattOSVm(listener: (state: MattOSVmState) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getMattOSTerminal(): { terminal: Terminal; host: HTMLDivElement } | null {
  return terminal && terminalHost ? { terminal, host: terminalHost } : null;
}

function loadClassicScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.appendChild(script);
  });
}

// Imported at runtime from /public so the bundler never touches the Emscripten output
function importExternalModule<T>(url: string): Promise<T> {
  const dynamicImport = new Function("url", "return import(url)") as (url: string) => Promise<T>;
  return dynamicImport(url);
}

async function fetchIso(): Promise<Uint8Array> {
  const response = await fetch(QEMU_BASE + ISO_FILE);
  if (!response.ok) {
    throw new Error(`could not download ${ISO_FILE} (${response.status})`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

const TERMINAL_COLS = 80;
const TERMINAL_ROWS = 25;
const LINE_HEIGHT = 1.2;
const MIN_FONT_SIZE = 9;
const MAX_FONT_SIZE = 18;

let fontFamily = "ui-monospace, SFMono-Regular, Menlo, monospace";
let charWidthEm = 0.6;

// xterm needs a real family name (not a CSS var) and the font loaded before it measures glyphs
async function resolveTerminalFont(container: HTMLElement): Promise<void> {
  const geistMono = getComputedStyle(container).getPropertyValue("--font-geist-mono").trim();
  if (geistMono) {
    fontFamily = `${geistMono}, ${fontFamily}`;
    await document.fonts.load(`16px ${geistMono}`).catch(() => undefined);
  }
  const context = document.createElement("canvas").getContext("2d");
  if (context) {
    context.font = `100px ${fontFamily}`;
    charWidthEm = context.measureText("M").width / 100;
  }
}

// Largest font size that still shows all 80x25 cells inside width x height
export function fitMattOSTerminal(width: number, height: number): void {
  if (!terminal || width <= 0 || height <= 0) {
    return;
  }
  const byWidth = width / (TERMINAL_COLS * charWidthEm);
  const byHeight = height / (TERMINAL_ROWS * LINE_HEIGHT);
  const size = Math.floor(Math.min(byWidth, byHeight));
  const clamped = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, size));
  if (terminal.options.fontSize !== clamped) {
    terminal.options.fontSize = clamped;
  }
}

async function createTerminal(container: HTMLElement): Promise<{ terminal: Terminal; pty: Slave }> {
  const [{ Terminal }, { openpty }] = await Promise.all([
    import("@xterm/xterm"),
    import("xterm-pty"),
    resolveTerminalFont(container),
  ]);

  // mattOS draws an 80x25 vga screen, so the terminal stays exactly that size
  const term = new Terminal({
    cols: TERMINAL_COLS,
    rows: TERMINAL_ROWS,
    cursorBlink: true,
    fontFamily,
    fontSize: 13,
    lineHeight: LINE_HEIGHT,
    scrollback: 2000,
    theme: {
      background: "#0a0a0b",
      foreground: "#d4d4d8",
      cursor: "#ededed",
      cursorAccent: "#0a0a0b",
      selectionBackground: "rgba(255, 255, 255, 0.18)",
      black: "#18181b",
      red: "#e5484d",
      green: "#46a758",
      yellow: "#f5d90a",
      blue: "#3e63dd",
      magenta: "#8e4ec6",
      cyan: "#12a594",
      white: "#d4d4d8",
      brightBlack: "#52525b",
      brightRed: "#ff6369",
      brightGreen: "#63c174",
      brightYellow: "#ffe629",
      brightBlue: "#849dff",
      brightMagenta: "#bf7af0",
      brightCyan: "#0bd8b6",
      brightWhite: "#fafafa",
    },
  });

  // xterm measures glyphs when it opens, so the host must already be in the document
  const host = document.createElement("div");
  host.className = "h-full w-full";
  container.appendChild(host);
  term.open(host);
  terminalHost = host;

  const { master, slave } = openpty();
  term.loadAddon(master);
  return { terminal: term, pty: slave };
}

export async function startMattOSVm(container: HTMLElement): Promise<void> {
  if (state.status !== "idle") {
    return;
  }

  if (typeof window === "undefined" || !window.crossOriginIsolated) {
    setState({
      status: "unsupported",
      message: "This browser can't run the emulator here (needs cross-origin isolation).",
    });
    return;
  }

  try {
    setState({ status: "downloading", message: "Downloading emulator and ISO…" });

    const created = await createTerminal(container);
    terminal = created.terminal;
    const pty = created.pty;

    const iso = await fetchIso();

    const config: EmscriptenModuleConfig = {
      arguments: QEMU_ARGS,
      locateFile: (path) => QEMU_BASE + path,
      mainScriptUrlOrBlob: QEMU_BASE + "out.js",
      pty,
      preRun: [
        (mod) => {
          mod.FS.mkdir("/pack-iso");
          mod.FS.writeFile("/pack-iso/mattos.iso", iso);
        },
      ],
    };

    // load-rom.js is Emscripten's file_packager output; it registers the BIOS files on window.Module
    (window as unknown as { Module: EmscriptenModuleConfig }).Module = config;
    await loadClassicScript(QEMU_BASE + "load-rom.js");

    const firstOutput = terminal.onWriteParsed(() => {
      firstOutput.dispose();
      setState({ status: "running" });
    });

    setState({ status: "booting", message: "Booting mattOS…" });
    const { default: createQemu } = await importExternalModule<{ default: ModuleFactory }>(
      QEMU_BASE + "out.js"
    );
    await createQemu(config);

    // Without this, QEMU's stdio poll blocks the pty and keystrokes stall (same fix as the qemu-wasm demos)
    const tty = config.TTY;
    if (tty) {
      const originalPoll = tty.stream_ops.poll;
      tty.stream_ops.poll = (stream, timeout) => {
        if (!pty.readable) {
          return (pty.readable ? 1 : 0) | (pty.writable ? 4 : 0);
        }
        return originalPoll.call(tty.stream_ops, stream, timeout);
      };
    }
  } catch (error) {
    setState({
      status: "error",
      message: error instanceof Error ? error.message : "The emulator failed to start.",
    });
  }
}
