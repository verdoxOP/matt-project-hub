"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useWindowManager, getAppIdFromWindowId } from "@/lib/window-context";
import { getAppById } from "@/lib/app-config";
import { HYPR_CONFIG } from "./hypr-config";
import {
  enterImmersive,
  exitImmersive,
  isImmersiveFullscreen,
  isModPressed,
  releaseKeyboardLock,
} from "./immersive";
import {
  computeLayout,
  insertLeaf,
  leafIds,
  neighbourInDirection,
  removeLeaf,
  swapLeaves,
  toggleSplit,
  type DwindleNode,
  type FocusDirection,
  type Rect,
} from "./dwindle";
import {
  addressFor,
  emitHyprEvent,
  publishCompositorState,
  workspaceRef,
  type HyprClient,
} from "./hypr-ipc";

// =============================================================================
// Types
// =============================================================================

export interface HyprWindowFrame {
  rect: Rect;
  offsetX: number; // slide offset for windows on other workspaces
  isOnActiveWorkspace: boolean;
  isFloating: boolean;
  isFullscreen: boolean;
}

export interface HyprWorkspaceInfo {
  id: number;
  windowCount: number;
}

interface LayoutState {
  assignments: Record<string, number>; // window id -> workspace id
  trees: Record<number, DwindleNode | null>;
  floating: Record<string, Rect>; // tiled-capable windows toggled to floating
  fullscreen: Record<number, string | null>;
}

interface HyprContextValue {
  activeWorkspace: number;
  workspaces: HyprWorkspaceInfo[];
  focusedId: string | null;
  windowsOnActiveWorkspace: string[];
  isLauncherOpen: boolean;
  isHotkeysOpen: boolean;
  setLauncherOpen: (open: boolean) => void;
  setHotkeysOpen: (open: boolean) => void;
  /** fullscreen page (immersive mode) */
  isImmersive: boolean;
  /** keyboard lock active: the Windows/Super key works as $mainMod */
  isKeyboardLocked: boolean;
  toggleImmersive: () => void;
  isTiledApp: (windowId: string) => boolean;
  getFrame: (windowId: string) => HyprWindowFrame | null;
  focusWindowById: (windowId: string) => void;
  closeWindowById: (windowId: string) => void;
  switchWorkspace: (workspace: number) => void;
  moveFloating: (windowId: string, rect: Rect) => void;
  launchApp: (appId: string) => void;
  titleFor: (windowId: string) => string;
}

const HyprContext = createContext<HyprContextValue | null>(null);

const { general, bar, workspaces: workspaceConfig } = HYPR_CONFIG;
const NATIVE_FLOATING: readonly string[] = HYPR_CONFIG.nativeFloatingApps;

const EMPTY_LAYOUT: LayoutState = { assignments: {}, trees: {}, floating: {}, fullscreen: {} };

// =============================================================================
// Helpers
// =============================================================================

function isMultiWindowId(windowId: string): boolean {
  return getAppIdFromWindowId(windowId) !== windowId;
}

function isNativeFloating(windowId: string): boolean {
  return NATIVE_FLOATING.includes(getAppIdFromWindowId(windowId));
}

function tilingArea(viewport: { width: number; height: number }): Rect {
  return {
    x: general.gapsOut,
    y: bar.height + general.gapsOut,
    width: Math.max(0, viewport.width - general.gapsOut * 2),
    height: Math.max(0, viewport.height - bar.height - general.gapsOut * 2),
  };
}

function defaultFloatRect(windowId: string, viewport: { width: number; height: number }): Rect {
  const app = getAppById(getAppIdFromWindowId(windowId));
  const width = Math.min(app?.defaultSize.width ?? 720, viewport.width - 80);
  const height = Math.min(app?.defaultSize.height ?? 480, viewport.height - bar.height - 80);
  return {
    x: Math.round((viewport.width - width) / 2),
    y: Math.round(bar.height + (viewport.height - bar.height - height) / 2),
    width,
    height,
  };
}

function useViewportSize() {
  const [size, setSize] = useState({ width: 1440, height: 900 });
  useEffect(() => {
    const update = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

// Digit1..Digit9 -> 1..9 (e.code, so it works on any keyboard layout)
function digitFromCode(code: string): number | null {
  const match = /^Digit([1-9])$/.exec(code);
  return match ? Number(match[1]) : null;
}

// =============================================================================
// Provider
// =============================================================================

interface HyprProviderProps {
  children: React.ReactNode;
  onLaunchApp: (appId: string) => void;
}

export function HyprProvider({ children, onLaunchApp }: HyprProviderProps) {
  const { state, focusWindow, focusMultiWindow, closeWindow, closeMultiWindow } =
    useWindowManager();
  const viewport = useViewportSize();

  const [layout, setLayout] = useState<LayoutState>(EMPTY_LAYOUT);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const [activeWorkspace, setActiveWorkspace] = useState(1);
  const activeWorkspaceRef = useRef(1);
  const [isLauncherOpen, setLauncherOpen] = useState(false);
  const [isHotkeysOpen, setHotkeysOpen] = useState(false);
  const [isImmersive, setImmersive] = useState(false);
  const [isKeyboardLocked, setKeyboardLocked] = useState(false);

  const knownIdsRef = useRef<Set<string>>(new Set());
  const lastFocusByWorkspaceRef = useRef<Record<number, string>>({});
  const focusHistoryRef = useRef<string[]>([]);
  const previousFocusRef = useRef<string | null>(null);

  const area = useMemo(() => tilingArea(viewport), [viewport]);

  const titleFor = useCallback(
    (windowId: string) => {
      const app = getAppById(getAppIdFromWindowId(windowId));
      const name = app?.name ?? windowId;
      if (!isMultiWindowId(windowId)) {
        return name;
      }
      const index = Number(windowId.split("-").pop());
      return Number.isFinite(index) ? `${name} ${index + 1}` : name;
    },
    []
  );

  // --- workspace switching (emits workspace/workspacev2 like socket2)
  const switchWorkspace = useCallback(
    (workspace: number) => {
      if (workspace < 1 || workspace > workspaceConfig.count) {
        return;
      }
      if (activeWorkspaceRef.current === workspace) {
        return;
      }
      activeWorkspaceRef.current = workspace;
      setActiveWorkspace(workspace);
      emitHyprEvent("workspace", String(workspace));
      emitHyprEvent("workspacev2", `${workspace},${workspace}`);
      emitHyprEvent("focusedmon", `${HYPR_CONFIG.monitor.name},${workspace}`);
    },
    []
  );

  // --- Sync with the window manager: new windows tile into the active workspace
  useEffect(() => {
    const visible = Object.values(state.windows)
      .filter((w) => w.isOpen && !w.isMinimized)
      .sort((a, b) => a.zIndex - b.zIndex);
    const visibleIds = new Set(visible.map((w) => w.id));
    const known = knownIdsRef.current;

    const added = visible.filter((w) => !known.has(w.id)).map((w) => w.id);
    const removed = [...known].filter((id) => !visibleIds.has(id));
    if (added.length === 0 && removed.length === 0) {
      return;
    }
    knownIdsRef.current = visibleIds;

    setLayout((previous) => {
      const next: LayoutState = {
        assignments: { ...previous.assignments },
        trees: { ...previous.trees },
        floating: { ...previous.floating },
        fullscreen: { ...previous.fullscreen },
      };
      for (const id of removed) {
        const workspace = next.assignments[id];
        delete next.assignments[id];
        delete next.floating[id];
        if (workspace !== undefined) {
          next.trees[workspace] = removeLeaf(next.trees[workspace] ?? null, id);
          if (next.fullscreen[workspace] === id) {
            next.fullscreen[workspace] = null;
          }
        }
      }
      for (const id of added) {
        next.assignments[id] = activeWorkspace;
        if (!isNativeFloating(id)) {
          const target = lastFocusByWorkspaceRef.current[activeWorkspace] ?? null;
          next.trees[activeWorkspace] = insertLeaf(
            next.trees[activeWorkspace] ?? null,
            id,
            target,
            area,
            general.gapsIn
          );
        }
      }
      return next;
    });

    for (const id of removed) {
      emitHyprEvent("closewindow", addressFor(id).slice(2));
      focusHistoryRef.current = focusHistoryRef.current.filter((h) => h !== id);
    }
    for (const id of added) {
      const appId = getAppIdFromWindowId(id);
      emitHyprEvent(
        "openwindow",
        `${addressFor(id).slice(2)},${activeWorkspace},${appId},${titleFor(id)}`
      );
    }
  }, [state.windows, activeWorkspace, area, titleFor]);

  // --- Focus tracking: follow focus to its workspace (focus_on_activate) and emit activewindow
  const rawFocusedId = state.focusedWindowId;
  useEffect(() => {
    if (!rawFocusedId || rawFocusedId === previousFocusRef.current) {
      return;
    }
    const workspace = layout.assignments[rawFocusedId];
    if (workspace === undefined) {
      // just opened: handle it once the sync effect has given it a workspace
      return;
    }
    previousFocusRef.current = rawFocusedId;
    lastFocusByWorkspaceRef.current[workspace] = rawFocusedId;
    focusHistoryRef.current = [
      rawFocusedId,
      ...focusHistoryRef.current.filter((id) => id !== rawFocusedId),
    ];
    if (!isNativeFloating(rawFocusedId)) {
      switchWorkspace(workspace);
    }
    emitHyprEvent("activewindow", `${getAppIdFromWindowId(rawFocusedId)},${titleFor(rawFocusedId)}`);
    emitHyprEvent("activewindowv2", addressFor(rawFocusedId).slice(2));
  }, [rawFocusedId, layout.assignments, switchWorkspace, titleFor]);

  // Focus only counts while its window is on the visible workspace (pinned floaters always are)
  const focusedId =
    rawFocusedId &&
    (layout.assignments[rawFocusedId] === activeWorkspace || isNativeFloating(rawFocusedId))
      ? rawFocusedId
      : null;

  // --- Layout per workspace
  const layouts = useMemo(() => {
    const result: Record<number, Map<string, Rect>> = {};
    Object.entries(layout.trees).forEach(([workspace, tree]) => {
      const floatingIds = new Set(Object.keys(layout.floating));
      const tiledOnly = leafIds(tree).filter((id) => !floatingIds.has(id));
      let tiledTree = tree;
      leafIds(tree)
        .filter((id) => !tiledOnly.includes(id))
        .forEach((id) => {
          tiledTree = removeLeaf(tiledTree, id);
        });
      result[Number(workspace)] = computeLayout(tiledTree, area, general.gapsIn);
    });
    return result;
  }, [layout.trees, layout.floating, area]);

  const getFrame = useCallback(
    (windowId: string): HyprWindowFrame | null => {
      const workspace = layout.assignments[windowId];
      if (workspace === undefined) {
        return null;
      }
      const isFullscreen = layout.fullscreen[workspace] === windowId;
      const floatRect = layout.floating[windowId];
      const tiledRect = layouts[workspace]?.get(windowId);
      const rect = isFullscreen
        ? { x: 0, y: bar.height, width: viewport.width, height: viewport.height - bar.height }
        : floatRect ?? tiledRect;
      if (!rect) {
        return null;
      }
      return {
        rect,
        offsetX: (workspace - activeWorkspace) * viewport.width,
        isOnActiveWorkspace: workspace === activeWorkspace,
        isFloating: Boolean(floatRect),
        isFullscreen,
      };
    },
    [layout, layouts, activeWorkspace, viewport]
  );

  // --- Publish hyprctl-shaped state for IPC consumers (inspector)
  useEffect(() => {
    const history = focusHistoryRef.current;
    const clients: HyprClient[] = Object.entries(layout.assignments).map(([id, workspace]) => {
      const appId = getAppIdFromWindowId(id);
      const native = isNativeFloating(id);
      const windowState = state.windows[id];
      const frame = getFrame(id);
      const rect: Rect = native && windowState
        ? { x: windowState.position.x, y: windowState.position.y, ...windowState.size }
        : frame?.rect ?? { x: 0, y: 0, width: 0, height: 0 };
      const historyIndex = history.indexOf(id);
      return {
        address: addressFor(id),
        mapped: true,
        hidden: false,
        at: [Math.round(rect.x), Math.round(rect.y)],
        size: [Math.round(rect.width), Math.round(rect.height)],
        workspace: workspaceRef(workspace),
        floating: native || Boolean(layout.floating[id]),
        pseudo: false,
        monitor: 0,
        class: appId,
        title: titleFor(id),
        initialClass: appId,
        initialTitle: titleFor(id),
        pid: 1000 + Object.keys(layout.assignments).indexOf(id),
        xwayland: false,
        pinned: native,
        fullscreen: layout.fullscreen[workspace] === id ? 2 : 0,
        fullscreenClient: layout.fullscreen[workspace] === id ? 2 : 0,
        grouped: [],
        tags: [],
        swallowing: "0x0",
        focusHistoryID: historyIndex === -1 ? history.length : historyIndex,
      };
    });
    publishCompositorState({
      clients,
      activeWorkspace,
      activeAddress: focusedId ? addressFor(focusedId) : null,
      viewport,
    });
  }, [layout, activeWorkspace, focusedId, viewport, getFrame, state.windows, titleFor]);

  // --- Window manager bridges
  const focusWindowById = useCallback(
    (windowId: string) => {
      if (isMultiWindowId(windowId)) {
        focusMultiWindow(windowId);
      } else {
        focusWindow(windowId);
      }
    },
    [focusWindow, focusMultiWindow]
  );

  const closeWindowById = useCallback(
    (windowId: string) => {
      if (isMultiWindowId(windowId)) {
        closeMultiWindow(windowId);
      } else {
        closeWindow(windowId);
      }
    },
    [closeWindow, closeMultiWindow]
  );

  const launchApp = useCallback(
    (appId: string) => {
      setLauncherOpen(false);
      onLaunchApp(appId);
    },
    [onLaunchApp]
  );

  const moveFloating = useCallback((windowId: string, rect: Rect) => {
    setLayout((previous) =>
      previous.floating[windowId]
        ? { ...previous, floating: { ...previous.floating, [windowId]: rect } }
        : previous
    );
  }, []);

  // --- Dispatchers (hyprctl dispatch equivalents)
  const windowsOnActiveWorkspace = useMemo(
    () =>
      Object.entries(layout.assignments)
        .filter(([, workspace]) => workspace === activeWorkspace)
        .map(([id]) => id),
    [layout.assignments, activeWorkspace]
  );

  const togglefloating = useCallback(
    (windowId: string) => {
      if (isNativeFloating(windowId)) {
        return;
      }
      const isFloating = Boolean(layoutRef.current.floating[windowId]);
      setLayout((previous) => {
        const floating = { ...previous.floating };
        if (isFloating) {
          delete floating[windowId];
        } else {
          floating[windowId] = defaultFloatRect(windowId, viewport);
        }
        return { ...previous, floating };
      });
      emitHyprEvent("changefloatingmode", `${addressFor(windowId).slice(2)},${isFloating ? 0 : 1}`);
    },
    [viewport]
  );

  const fullscreen = useCallback((windowId: string) => {
    const workspace = layoutRef.current.assignments[windowId];
    if (workspace === undefined) {
      return;
    }
    const isFullscreen = layoutRef.current.fullscreen[workspace] === windowId;
    setLayout((previous) => ({
      ...previous,
      fullscreen: { ...previous.fullscreen, [workspace]: isFullscreen ? null : windowId },
    }));
    emitHyprEvent("fullscreen", isFullscreen ? "0" : "1");
  }, []);

  const togglesplit = useCallback((windowId: string) => {
    setLayout((previous) => {
      const workspace = previous.assignments[windowId];
      if (workspace === undefined) {
        return previous;
      }
      return {
        ...previous,
        trees: { ...previous.trees, [workspace]: toggleSplit(previous.trees[workspace] ?? null, windowId) },
      };
    });
  }, []);

  const movefocus = useCallback(
    (direction: FocusDirection) => {
      const rects = layouts[activeWorkspace];
      if (!rects || rects.size === 0) {
        return;
      }
      const from = focusedId && rects.has(focusedId) ? focusedId : [...rects.keys()][0];
      const target = from === focusedId ? neighbourInDirection(rects, from, direction) : from;
      if (target) {
        focusWindowById(target);
      }
    },
    [layouts, activeWorkspace, focusedId, focusWindowById]
  );

  const swapwindow = useCallback(
    (direction: FocusDirection) => {
      const rects = layouts[activeWorkspace];
      if (!focusedId || !rects?.has(focusedId)) {
        return;
      }
      const target = neighbourInDirection(rects, focusedId, direction);
      if (!target) {
        return;
      }
      setLayout((previous) => ({
        ...previous,
        trees: {
          ...previous.trees,
          [activeWorkspace]: swapLeaves(previous.trees[activeWorkspace] ?? null, focusedId, target),
        },
      }));
      emitHyprEvent("movewindow", `${addressFor(focusedId).slice(2)},${activeWorkspace}`);
    },
    [layouts, activeWorkspace, focusedId]
  );

  const movetoworkspace = useCallback(
    (windowId: string, workspace: number) => {
      setLayout((previous) => {
        const from = previous.assignments[windowId];
        if (from === undefined || from === workspace) {
          return previous;
        }
        const next: LayoutState = {
          assignments: { ...previous.assignments, [windowId]: workspace },
          trees: { ...previous.trees },
          floating: previous.floating,
          fullscreen: { ...previous.fullscreen },
        };
        if (next.fullscreen[from] === windowId) {
          next.fullscreen[from] = null;
        }
        if (!isNativeFloating(windowId)) {
          next.trees[from] = removeLeaf(next.trees[from] ?? null, windowId);
          next.trees[workspace] = insertLeaf(
            next.trees[workspace] ?? null,
            windowId,
            lastFocusByWorkspaceRef.current[workspace] ?? null,
            area,
            general.gapsIn
          );
        }
        return next;
      });
      lastFocusByWorkspaceRef.current[workspace] = windowId;
      emitHyprEvent("movewindow", `${addressFor(windowId).slice(2)},${workspace}`);
      emitHyprEvent("movewindowv2", `${addressFor(windowId).slice(2)},${workspace},${workspace}`);
      switchWorkspace(workspace);
    },
    [area, switchWorkspace]
  );

  // Keep something focused on the visible workspace: the most recently focused window
  // there, like Hyprland does after a workspace switch or after the focused window leaves
  useEffect(() => {
    const assignments = layout.assignments;
    // a window that just opened is focused before it's assigned a workspace: leave it be
    const focusIsPending = rawFocusedId !== null && assignments[rawFocusedId] === undefined;
    if (focusedId || focusIsPending) {
      return;
    }
    const onWorkspace = (id: string) =>
      assignments[id] === activeWorkspace && !isNativeFloating(id);
    const candidate =
      focusHistoryRef.current.find(onWorkspace) ?? Object.keys(assignments).find(onWorkspace);
    if (candidate) {
      focusWindowById(candidate);
    }
  }, [focusedId, rawFocusedId, activeWorkspace, layout.assignments, focusWindowById]);

  // --- Immersive mode (fullscreen + keyboard lock)
  useEffect(() => {
    const sync = () => {
      const active = isImmersiveFullscreen();
      setImmersive(active);
      if (!active) {
        // leaving fullscreen (button, held Esc, F11) also drops the lock
        releaseKeyboardLock();
        setKeyboardLocked(false);
      }
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleImmersive = useCallback(() => {
    if (isImmersiveFullscreen()) {
      exitImmersive().catch(() => {});
      return;
    }
    enterImmersive()
      .then((locked) => setKeyboardLocked(locked))
      .catch(() => {
        // fullscreen refused (iframe policy, no user gesture): stay windowed
      });
  }, []);

  // --- Keybinds. $mainMod is Alt, plus the Windows key in immersive mode.
  // e.code keeps binds working with any keyboard layout
  useEffect(() => {
    const directionFor: Record<string, FocusDirection> = {
      KeyH: "left",
      KeyJ: "down",
      KeyK: "up",
      KeyL: "right",
      ArrowLeft: "left",
      ArrowDown: "down",
      ArrowUp: "up",
      ArrowRight: "right",
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // A lone Alt tap focuses the browser menu bar on Windows, which then eats
      // the next key. A lone Windows key (when locked) would open the Start menu.
      if ((e.key === "Alt" && !e.ctrlKey) || (e.key === "Meta" && isKeyboardLocked)) {
        e.preventDefault();
        return;
      }
      if (!isModPressed(e, isKeyboardLocked) || isLauncherOpen) {
        return;
      }
      const run = (action: () => void) => {
        e.preventDefault();
        e.stopPropagation();
        action();
      };

      const digit = digitFromCode(e.code);
      if (digit !== null) {
        if (e.shiftKey) {
          if (focusedId) {
            run(() => movetoworkspace(focusedId, digit));
          }
        } else {
          run(() => switchWorkspace(digit));
        }
        return;
      }

      const direction = directionFor[e.code];
      if (direction) {
        run(() => (e.shiftKey ? swapwindow(direction) : movefocus(direction)));
        return;
      }

      if (e.shiftKey) {
        if (e.code === "Slash") {
          run(() => setHotkeysOpen((open) => !open));
        }
        return;
      }

      switch (e.code) {
        case "KeyR":
        case "KeyD":
          run(() => setLauncherOpen(true));
          break;
        case "KeyQ":
          run(() => launchApp(HYPR_CONFIG.terminalAppId));
          break;
        case "KeyE":
          run(() => launchApp(HYPR_CONFIG.fileManagerAppId));
          break;
        case "KeyC":
          if (focusedId) {
            run(() => closeWindowById(focusedId));
          }
          break;
        case "KeyV":
          if (focusedId) {
            run(() => togglefloating(focusedId));
          }
          break;
        case "KeyF":
          if (focusedId) {
            run(() => fullscreen(focusedId));
          }
          break;
        case "KeyT":
          if (focusedId) {
            run(() => togglesplit(focusedId));
          }
          break;
        // Alt+Tab belongs to the OS outside immersive mode, so ` cycles too
        case "Tab":
        case "Backquote":
          run(() => {
            const ids = windowsOnActiveWorkspace;
            if (ids.length === 0) {
              return;
            }
            const index = focusedId ? ids.indexOf(focusedId) : -1;
            focusWindowById(ids[(index + 1) % ids.length]);
          });
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [
    focusedId,
    isLauncherOpen,
    isKeyboardLocked,
    windowsOnActiveWorkspace,
    movetoworkspace,
    switchWorkspace,
    swapwindow,
    movefocus,
    launchApp,
    closeWindowById,
    togglefloating,
    fullscreen,
    togglesplit,
    focusWindowById,
  ]);

  const workspaces = useMemo<HyprWorkspaceInfo[]>(() => {
    const counts = new Map<number, number>();
    Object.values(layout.assignments).forEach((workspace) =>
      counts.set(workspace, (counts.get(workspace) ?? 0) + 1)
    );
    const ids = new Set<number>([activeWorkspace, ...counts.keys()]);
    for (let i = 1; i <= workspaceConfig.persistent; i++) {
      ids.add(i);
    }
    return [...ids].sort((a, b) => a - b).map((id) => ({ id, windowCount: counts.get(id) ?? 0 }));
  }, [layout.assignments, activeWorkspace]);

  const value = useMemo<HyprContextValue>(
    () => ({
      activeWorkspace,
      workspaces,
      focusedId,
      windowsOnActiveWorkspace,
      isLauncherOpen,
      isHotkeysOpen,
      setLauncherOpen,
      setHotkeysOpen,
      isImmersive,
      isKeyboardLocked,
      toggleImmersive,
      isTiledApp: (windowId: string) => !isNativeFloating(windowId),
      getFrame,
      focusWindowById,
      closeWindowById,
      switchWorkspace,
      moveFloating,
      launchApp,
      titleFor,
    }),
    [
      activeWorkspace,
      workspaces,
      focusedId,
      windowsOnActiveWorkspace,
      isLauncherOpen,
      isHotkeysOpen,
      isImmersive,
      isKeyboardLocked,
      toggleImmersive,
      getFrame,
      focusWindowById,
      closeWindowById,
      switchWorkspace,
      moveFloating,
      launchApp,
      titleFor,
    ]
  );

  return <HyprContext.Provider value={value}>{children}</HyprContext.Provider>;
}

export function useHypr(): HyprContextValue {
  const context = useContext(HyprContext);
  if (!context) {
    throw new Error("useHypr must be used within a HyprProvider");
  }
  return context;
}
