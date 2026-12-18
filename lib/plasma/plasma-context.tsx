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
import type { Position, Size, WindowState } from "@/types/window";
import {
  enterImmersive,
  exitImmersive,
  isImmersiveFullscreen,
  isModPressed,
  releaseKeyboardLock,
} from "@/lib/shell/immersive";
import {
  addressFor,
  emitHyprEvent,
  publishCompositorState,
  workspaceRef,
  type HyprClient,
} from "@/lib/hypr/hypr-ipc";
import { KDE_APP_NAMES, PLASMA_CONFIG } from "./plasma-config";
import { maximizedRect, quickTileRect, type TileSide } from "./geometry";

const { panel, virtualDesktops } = PLASMA_CONFIG;

export interface PlasmaTask {
  windowId: string;
  appId: string;
  title: string;
  isMinimized: boolean;
  isActive: boolean;
}

interface PlasmaContextValue {
  viewport: Size;
  activeDesktop: number;
  desktopCount: number;
  /** window count per desktop, index 0 = desktop 1 */
  desktopWindowCounts: number[];
  switchDesktop: (desktop: number) => void;
  /** open windows on the current desktop, in opening order */
  tasks: PlasmaTask[];
  activeWindowId: string | null;
  isOnActiveDesktop: (windowId: string) => boolean;
  displayName: (appId: string) => string;
  titleFor: (windowId: string) => string;

  focusWindowById: (windowId: string) => void;
  closeWindowById: (windowId: string) => void;
  minimizeWindowById: (windowId: string) => void;
  toggleMaximizeById: (windowId: string) => void;
  moveWindowById: (windowId: string, position: Position) => void;
  resizeWindowById: (windowId: string, size: Size, position?: Position) => void;
  quickTile: (windowId: string, side: TileSide) => void;
  /** taskbar click: restore, focus, or minimize when already active */
  activateTask: (windowId: string) => void;
  isShowingDesktop: boolean;
  toggleShowDesktop: () => void;
  launchApp: (appId: string) => void;

  isKickoffOpen: boolean;
  setKickoffOpen: (open: boolean) => void;
  isKRunnerOpen: boolean;
  setKRunnerOpen: (open: boolean) => void;
  isShortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  /** any shell popup that should own the keyboard */
  isOverlayOpen: boolean;

  isImmersive: boolean;
  /** keyboard lock active: the Windows/Meta key reaches the page */
  isKeyboardLocked: boolean;
  toggleImmersive: () => void;
}

const PlasmaContext = createContext<PlasmaContextValue | null>(null);

function isMultiWindowId(windowId: string): boolean {
  return getAppIdFromWindowId(windowId) !== windowId;
}

function useViewportSize(): Size {
  const [size, setSize] = useState<Size>({ width: 1280, height: 800 });
  useEffect(() => {
    const update = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

// F1..F4 -> 1..4 (e.code, so it works on any keyboard layout)
function desktopFromFunctionKey(code: string): number | null {
  const match = /^F([1-9])$/.exec(code);
  if (!match) return null;
  const desktop = Number(match[1]);
  return desktop <= virtualDesktops ? desktop : null;
}

interface PlasmaProviderProps {
  children: React.ReactNode;
  onLaunchApp: (appId: string) => void;
}

export function PlasmaProvider({ children, onLaunchApp }: PlasmaProviderProps) {
  const wm = useWindowManager();
  const { state } = wm;
  const viewport = useViewportSize();

  const [activeDesktop, setActiveDesktop] = useState(1);
  const activeDesktopRef = useRef(1);
  const [desktopOf, setDesktopOf] = useState<Record<string, number>>({});
  const desktopOfRef = useRef(desktopOf);
  desktopOfRef.current = desktopOf;
  const [isKickoffOpen, setKickoffOpenState] = useState(false);
  const [isKRunnerOpen, setKRunnerOpenState] = useState(false);
  const [isShortcutsOpen, setShortcutsOpen] = useState(false);
  const [isImmersive, setImmersive] = useState(false);
  const [isKeyboardLocked, setKeyboardLocked] = useState(false);
  const [shownDesktopIds, setShownDesktopIds] = useState<string[] | null>(null);
  const focusHistoryRef = useRef<string[]>([]);

  // only one launcher popup at a time
  const setKickoffOpen = useCallback((open: boolean) => {
    setKickoffOpenState(open);
    if (open) setKRunnerOpenState(false);
  }, []);
  const setKRunnerOpen = useCallback((open: boolean) => {
    setKRunnerOpenState(open);
    if (open) setKickoffOpenState(false);
  }, []);

  const displayName = useCallback(
    (appId: string) => KDE_APP_NAMES[appId] ?? getAppById(appId)?.name ?? appId,
    []
  );

  const titleFor = useCallback(
    (windowId: string) => {
      const name = displayName(getAppIdFromWindowId(windowId));
      if (!isMultiWindowId(windowId)) return name;
      const index = Number(windowId.split("-").pop());
      return Number.isFinite(index) ? `${name} ${index + 1}` : name;
    },
    [displayName]
  );

  const openWindows = useMemo(
    () => Object.values(state.windows).filter((w): w is WindowState => Boolean(w?.isOpen)),
    [state.windows]
  );

  // --- Virtual desktop membership: a window lives on the desktop it opened on
  useEffect(() => {
    const openIds = new Set(openWindows.map((w) => w.id));
    const previous = desktopOfRef.current;
    const added = [...openIds].filter((id) => previous[id] === undefined);
    const removed = Object.keys(previous).filter((id) => !openIds.has(id));
    if (added.length === 0 && removed.length === 0) return;

    const next = { ...previous };
    for (const id of removed) {
      delete next[id];
      focusHistoryRef.current = focusHistoryRef.current.filter((h) => h !== id);
      emitHyprEvent("closewindow", addressFor(id).slice(2));
    }
    for (const id of added) {
      next[id] = activeDesktopRef.current;
      emitHyprEvent(
        "openwindow",
        `${addressFor(id).slice(2)},${activeDesktopRef.current},${getAppIdFromWindowId(id)},${titleFor(id)}`
      );
    }
    setDesktopOf(next);
  }, [openWindows, titleFor]);

  const switchDesktop = useCallback((desktop: number) => {
    if (desktop < 1 || desktop > virtualDesktops || desktop === activeDesktopRef.current) return;
    activeDesktopRef.current = desktop;
    setActiveDesktop(desktop);
    setShownDesktopIds(null);
    emitHyprEvent("workspace", String(desktop));
    emitHyprEvent("workspacev2", `${desktop},${desktop}`);
  }, []);

  const isOnActiveDesktop = useCallback(
    (windowId: string) => (desktopOf[windowId] ?? activeDesktop) === activeDesktop,
    [desktopOf, activeDesktop]
  );

  // --- Activating a window on another desktop switches to that desktop (KWin default)
  const rawFocusedId = state.focusedWindowId;
  useEffect(() => {
    if (!rawFocusedId) return;
    const desktop = desktopOfRef.current[rawFocusedId];
    if (desktop !== undefined && desktop !== activeDesktopRef.current) {
      switchDesktop(desktop);
    }
    focusHistoryRef.current = [
      rawFocusedId,
      ...focusHistoryRef.current.filter((h) => h !== rawFocusedId),
    ];
    emitHyprEvent("activewindow", `${getAppIdFromWindowId(rawFocusedId)},${titleFor(rawFocusedId)}`);
    emitHyprEvent("activewindowv2", addressFor(rawFocusedId).slice(2));
  }, [rawFocusedId, switchDesktop, titleFor]);

  const activeWindowId = useMemo(() => {
    if (!rawFocusedId) return null;
    const windowState = state.windows[rawFocusedId];
    if (!windowState?.isOpen || windowState.isMinimized) return null;
    return isOnActiveDesktop(rawFocusedId) ? rawFocusedId : null;
  }, [rawFocusedId, state.windows, isOnActiveDesktop]);

  const tasks = useMemo<PlasmaTask[]>(
    () =>
      openWindows
        .filter((w) => isOnActiveDesktop(w.id))
        .map((w) => ({
          windowId: w.id,
          appId: w.appId,
          title: titleFor(w.id),
          isMinimized: w.isMinimized,
          isActive: w.id === activeWindowId,
        })),
    [openWindows, isOnActiveDesktop, titleFor, activeWindowId]
  );

  const desktopWindowCounts = useMemo(() => {
    const counts = Array.from({ length: virtualDesktops }, () => 0);
    for (const w of openWindows) {
      const desktop = desktopOf[w.id] ?? activeDesktop;
      counts[desktop - 1] += 1;
    }
    return counts;
  }, [openWindows, desktopOf, activeDesktop]);

  // --- Window manager bridges (single- and multi-window apps)
  const focusWindowById = useCallback(
    (windowId: string) => {
      const windowState = state.windows[windowId];
      if (isMultiWindowId(windowId)) {
        if (windowState?.isMinimized) wm.unminimizeMultiWindow(windowId);
        wm.focusMultiWindow(windowId);
      } else {
        if (windowState?.isMinimized) wm.unminimizeWindow(windowId);
        wm.focusWindow(windowId);
      }
    },
    [state.windows, wm]
  );

  const closeWindowById = useCallback(
    (windowId: string) =>
      isMultiWindowId(windowId) ? wm.closeMultiWindow(windowId) : wm.closeWindow(windowId),
    [wm]
  );

  const minimizeWindowById = useCallback(
    (windowId: string) =>
      isMultiWindowId(windowId) ? wm.minimizeMultiWindow(windowId) : wm.minimizeWindow(windowId),
    [wm]
  );

  const toggleMaximizeById = useCallback(
    (windowId: string) =>
      isMultiWindowId(windowId)
        ? wm.toggleMaximizeMultiWindow(windowId)
        : wm.toggleMaximize(windowId),
    [wm]
  );

  const moveWindowById = useCallback(
    (windowId: string, position: Position) =>
      isMultiWindowId(windowId)
        ? wm.moveMultiWindow(windowId, position)
        : wm.moveWindow(windowId, position),
    [wm]
  );

  const resizeWindowById = useCallback(
    (windowId: string, size: Size, position?: Position) =>
      isMultiWindowId(windowId)
        ? wm.resizeMultiWindow(windowId, size, position)
        : wm.resizeWindow(windowId, size, position),
    [wm]
  );

  const quickTile = useCallback(
    (windowId: string, side: TileSide) => {
      const windowState = state.windows[windowId];
      if (!windowState) return;
      if (side === "maximize") {
        if (!windowState.isMaximized) toggleMaximizeById(windowId);
        return;
      }
      if (windowState.isMaximized) toggleMaximizeById(windowId);
      const rect = quickTileRect(side, viewport);
      resizeWindowById(windowId, { width: rect.width, height: rect.height }, { x: rect.x, y: rect.y });
    },
    [state.windows, viewport, toggleMaximizeById, resizeWindowById]
  );

  const activateTask = useCallback(
    (windowId: string) => {
      const windowState = state.windows[windowId];
      if (!windowState) return;
      setShownDesktopIds(null);
      if (windowId === activeWindowId && !windowState.isMinimized) {
        minimizeWindowById(windowId);
        return;
      }
      focusWindowById(windowId);
    },
    [state.windows, activeWindowId, minimizeWindowById, focusWindowById]
  );

  // Peek at desktop: minimize everything on this desktop, the second click brings it back
  const toggleShowDesktop = useCallback(() => {
    if (shownDesktopIds) {
      shownDesktopIds.forEach((id) => {
        if (state.windows[id]?.isOpen) focusWindowById(id);
      });
      setShownDesktopIds(null);
      return;
    }
    const visible = openWindows
      .filter((w) => !w.isMinimized && isOnActiveDesktop(w.id))
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((w) => w.id);
    visible.forEach(minimizeWindowById);
    setShownDesktopIds(visible);
  }, [shownDesktopIds, state.windows, openWindows, isOnActiveDesktop, focusWindowById, minimizeWindowById]);

  const launchApp = useCallback(
    (appId: string) => {
      setKickoffOpenState(false);
      setKRunnerOpenState(false);
      setShownDesktopIds(null);
      onLaunchApp(appId);
    },
    [onLaunchApp]
  );

  const cycleWindows = useCallback(() => {
    const candidates = focusHistoryRef.current.filter(
      (id) => state.windows[id]?.isOpen && isOnActiveDesktop(id)
    );
    // most recently used first, like KWin's task switcher: Alt+` flips to the previous window
    const next = candidates.find((id) => id !== activeWindowId) ?? tasks[0]?.windowId;
    if (next) focusWindowById(next);
  }, [state.windows, isOnActiveDesktop, activeWindowId, tasks, focusWindowById]);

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

  // --- Keyboard shortcuts. e.code keeps them working with any keyboard layout.
  const metaTapRef = useRef(false);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // A lone Alt tap focuses the browser menu bar on Windows, which then eats
      // the next key; a lone Meta tap (when locked) would open the Start menu.
      if (e.key === "Alt" && !e.ctrlKey) {
        e.preventDefault();
        return;
      }
      if (e.key === "Meta") {
        if (isKeyboardLocked) {
          e.preventDefault();
          metaTapRef.current = true;
        }
        return;
      }
      metaTapRef.current = false;

      const run = (action: () => void) => {
        e.preventDefault();
        e.stopPropagation();
        action();
      };

      // Ctrl+F1..F4: switch desktop (KWin default)
      if (e.ctrlKey && !e.altKey && !e.metaKey) {
        const desktop = desktopFromFunctionKey(e.code);
        if (desktop !== null) run(() => switchDesktop(desktop));
        return;
      }

      if (!isModPressed(e, isKeyboardLocked)) return;
      const withMeta = isKeyboardLocked && e.metaKey;

      switch (e.code) {
        case "F1":
          run(() => setKickoffOpen(!isKickoffOpen));
          return;
        case "F2":
        case "Space":
          run(() => setKRunnerOpen(!isKRunnerOpen));
          return;
        case "Backquote":
        case "Tab":
          run(cycleWindows);
          return;
      }

      if (!withMeta || !activeWindowId) {
        if (withMeta && e.code === "KeyD") run(toggleShowDesktop);
        return;
      }
      switch (e.code) {
        case "ArrowUp":
          run(() => quickTile(activeWindowId, "maximize"));
          break;
        case "ArrowLeft":
          run(() => quickTile(activeWindowId, "left"));
          break;
        case "ArrowRight":
          run(() => quickTile(activeWindowId, "right"));
          break;
        case "ArrowDown":
          run(() => minimizeWindowById(activeWindowId));
          break;
        case "KeyD":
          run(toggleShowDesktop);
          break;
      }
    };

    // Meta pressed and released on its own opens the launcher, like Plasma
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Meta" && isKeyboardLocked && metaTapRef.current) {
        e.preventDefault();
        metaTapRef.current = false;
        setKickoffOpen(!isKickoffOpen);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("keyup", handleKeyUp, { capture: true });
    };
  }, [
    isKeyboardLocked,
    isKickoffOpen,
    isKRunnerOpen,
    activeWindowId,
    switchDesktop,
    setKickoffOpen,
    setKRunnerOpen,
    cycleWindows,
    quickTile,
    minimizeWindowById,
    toggleShowDesktop,
  ]);

  // --- Publish hyprctl-shaped state for IPC consumers (Hyprland Inspector, CyberPet)
  useEffect(() => {
    const history = focusHistoryRef.current;
    const clients: HyprClient[] = openWindows.map((w, index) => {
      const desktop = desktopOf[w.id] ?? activeDesktop;
      const rect = w.isMaximized
        ? maximizedRect(viewport)
        : { x: w.position.x, y: w.position.y, ...w.size };
      const historyIndex = history.indexOf(w.id);
      return {
        address: addressFor(w.id),
        mapped: true,
        hidden: w.isMinimized,
        at: [Math.round(rect.x), Math.round(rect.y)],
        size: [Math.round(rect.width), Math.round(rect.height)],
        workspace: workspaceRef(desktop),
        floating: true,
        pseudo: false,
        monitor: 0,
        class: w.appId,
        title: titleFor(w.id),
        initialClass: w.appId,
        initialTitle: titleFor(w.id),
        pid: 1000 + index,
        xwayland: false,
        pinned: false,
        // Hyprland's fullscreen mode 1 is "maximize"
        fullscreen: w.isMaximized && !w.isMinimized ? 1 : 0,
        fullscreenClient: w.isMaximized && !w.isMinimized ? 1 : 0,
        grouped: [],
        tags: [],
        swallowing: "0x0",
        focusHistoryID: historyIndex === -1 ? history.length : historyIndex,
      };
    });
    publishCompositorState({
      clients,
      activeWorkspace: activeDesktop,
      activeAddress: activeWindowId ? addressFor(activeWindowId) : null,
      viewport,
      reserved: [0, panel.height, 0, 0],
    });
  }, [openWindows, desktopOf, activeDesktop, activeWindowId, viewport, titleFor]);

  const isOverlayOpen = isKickoffOpen || isKRunnerOpen || isShortcutsOpen;

  const value = useMemo<PlasmaContextValue>(
    () => ({
      viewport,
      activeDesktop,
      desktopCount: virtualDesktops,
      desktopWindowCounts,
      switchDesktop,
      tasks,
      activeWindowId,
      isOnActiveDesktop,
      displayName,
      titleFor,
      focusWindowById,
      closeWindowById,
      minimizeWindowById,
      toggleMaximizeById,
      moveWindowById,
      resizeWindowById,
      quickTile,
      activateTask,
      isShowingDesktop: shownDesktopIds !== null,
      toggleShowDesktop,
      launchApp,
      isKickoffOpen,
      setKickoffOpen,
      isKRunnerOpen,
      setKRunnerOpen,
      isShortcutsOpen,
      setShortcutsOpen,
      isOverlayOpen,
      isImmersive,
      isKeyboardLocked,
      toggleImmersive,
    }),
    [
      viewport,
      activeDesktop,
      desktopWindowCounts,
      switchDesktop,
      tasks,
      activeWindowId,
      isOnActiveDesktop,
      displayName,
      titleFor,
      focusWindowById,
      closeWindowById,
      minimizeWindowById,
      toggleMaximizeById,
      moveWindowById,
      resizeWindowById,
      quickTile,
      activateTask,
      shownDesktopIds,
      toggleShowDesktop,
      launchApp,
      isKickoffOpen,
      setKickoffOpen,
      isKRunnerOpen,
      setKRunnerOpen,
      isShortcutsOpen,
      isOverlayOpen,
      isImmersive,
      isKeyboardLocked,
      toggleImmersive,
    ]
  );

  return <PlasmaContext.Provider value={value}>{children}</PlasmaContext.Provider>;
}

export function usePlasma(): PlasmaContextValue {
  const context = useContext(PlasmaContext);
  if (!context) {
    throw new Error("usePlasma must be used within a PlasmaProvider");
  }
  return context;
}
