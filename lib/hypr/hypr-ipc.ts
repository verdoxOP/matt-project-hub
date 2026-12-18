// A browser-side stand-in for Hyprland's IPC: `hyprctl -j` shaped JSON and a
// socket2-style event stream. The desktop shell (lib/plasma) publishes its window
// state here, so tools written against real Hyprland (the inspector, CyberPet's
// fullscreen check) keep working unchanged.

const MONITOR = { name: "WEB-1", description: "Browser viewport" } as const;

export interface HyprWorkspaceRef {
  id: number;
  name: string;
}

export interface HyprClient {
  address: string;
  mapped: boolean;
  hidden: boolean;
  at: [number, number];
  size: [number, number];
  workspace: HyprWorkspaceRef;
  floating: boolean;
  pseudo: boolean;
  monitor: number;
  class: string;
  title: string;
  initialClass: string;
  initialTitle: string;
  pid: number;
  xwayland: boolean;
  pinned: boolean;
  fullscreen: number;
  fullscreenClient: number;
  grouped: string[];
  tags: string[];
  swallowing: string;
  focusHistoryID: number;
}

export interface HyprMonitor {
  id: number;
  name: string;
  description: string;
  make: string;
  model: string;
  width: number;
  height: number;
  refreshRate: number;
  x: number;
  y: number;
  activeWorkspace: HyprWorkspaceRef;
  specialWorkspace: HyprWorkspaceRef;
  reserved: [number, number, number, number];
  scale: number;
  transform: number;
  focused: boolean;
  dpmsStatus: boolean;
  vrr: boolean;
  disabled: boolean;
}

export interface HyprWorkspace {
  id: number;
  name: string;
  monitor: string;
  monitorID: number;
  windows: number;
  hasfullscreen: boolean;
  lastwindow: string;
  lastwindowtitle: string;
}

export interface HyprSnapshot {
  clients: HyprClient[];
  monitors: HyprMonitor[];
  workspaces: HyprWorkspace[];
  active: HyprClient | Record<string, never>;
}

// What the compositor publishes after every layout change
export interface HyprCompositorState {
  clients: HyprClient[];
  activeWorkspace: number;
  activeAddress: string | null;
  viewport: { width: number; height: number };
  /** space taken by panels: top, bottom, left, right (hyprctl's reserved is t,b,l,r) */
  reserved: [number, number, number, number];
}

let compositorState: HyprCompositorState = {
  clients: [],
  activeWorkspace: 1,
  activeAddress: null,
  viewport: { width: 0, height: 0 },
  reserved: [0, 0, 0, 0],
};

const eventListeners = new Set<(line: string) => void>();

export function publishCompositorState(next: HyprCompositorState): void {
  compositorState = next;
}

export function getCompositorState(): HyprCompositorState {
  return compositorState;
}

// socket2 line format: EVENT>>DATA. Delivered after the current render commits, so a
// listener that refreshes on an event (like hyprctl after socket2) sees the new state.
export function emitHyprEvent(event: string, data: string): void {
  const line = `${event}>>${data}`;
  setTimeout(() => eventListeners.forEach((listener) => listener(line)), 0);
}

export function subscribeHyprEvents(listener: (line: string) => void): () => void {
  eventListeners.add(listener);
  return () => eventListeners.delete(listener);
}

// Stable fake address per window id, formatted like Hyprland's 0x55… pointers
export function addressFor(windowId: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < windowId.length; i++) {
    hash ^= windowId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `0x55${hash.toString(16).padStart(8, "0")}${(windowId.length * 4099).toString(16).padStart(4, "0")}`;
}

export function workspaceRef(id: number): HyprWorkspaceRef {
  return { id, name: String(id) };
}

// Equivalent of: hyprctl -j clients / monitors / workspaces / activewindow
export function getHyprSnapshot(): HyprSnapshot {
  const { clients, activeWorkspace, activeAddress, viewport, reserved } = compositorState;
  const { name, description } = MONITOR;

  const monitor: HyprMonitor = {
    id: 0,
    name,
    description,
    make: "Web",
    model: "Viewport",
    width: viewport.width,
    height: viewport.height,
    refreshRate: 60,
    x: 0,
    y: 0,
    activeWorkspace: workspaceRef(activeWorkspace),
    specialWorkspace: { id: 0, name: "" },
    reserved,
    scale: typeof window === "undefined" ? 1 : window.devicePixelRatio,
    transform: 0,
    focused: true,
    dpmsStatus: true,
    vrr: false,
    disabled: false,
  };

  const workspaceIds = new Set<number>([activeWorkspace]);
  clients.forEach((client) => workspaceIds.add(client.workspace.id));

  const workspaces: HyprWorkspace[] = [...workspaceIds]
    .sort((a, b) => a - b)
    .map((id) => {
      const onWorkspace = clients
        .filter((c) => c.workspace.id === id)
        .sort((a, b) => a.focusHistoryID - b.focusHistoryID);
      const last = onWorkspace[0];
      return {
        id,
        name: String(id),
        monitor: name,
        monitorID: 0,
        windows: onWorkspace.length,
        hasfullscreen: onWorkspace.some((c) => c.fullscreen > 0),
        lastwindow: last?.address ?? "0x0",
        lastwindowtitle: last?.title ?? "",
      };
    });

  const active = clients.find((c) => c.address === activeAddress) ?? {};

  return { clients, monitors: [monitor], workspaces, active };
}
