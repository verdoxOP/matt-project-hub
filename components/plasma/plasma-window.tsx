"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useWindowManager } from "@/lib/window-context";
import { WindowFocusProvider } from "@/lib/window-focus-context";
import { getAppById } from "@/lib/app-config";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { PLASMA_CONFIG, THEME } from "@/lib/plasma/plasma-config";
import {
  clampWindowPosition,
  maximizedRect,
  quickTileRect,
  resizeRect,
  snapTargetFor,
  type Rect,
  type ResizeEdge,
  type TileSide,
} from "@/lib/plasma/geometry";
import { isModPressed } from "@/lib/shell/immersive";
import type { Position, Size, WindowState } from "@/types/window";
import { cn } from "@/lib/utils";
import "./plasma.css";

interface ControlledWindowHandlers {
  closeWindow: () => void;
  focusWindow: () => void;
  moveWindow: (position: Position) => void;
  resizeWindow: (size: Size, position?: Position) => void;
  minimizeWindow: () => void;
  toggleMaximize: () => void;
}

// Same props as components/desktop/window.tsx so desktop.tsx can swap it in 1:1
interface PlasmaWindowProps {
  appId: string;
  children: React.ReactNode;
  onFocus?: () => void;
  zIndexOverride?: number;
  keepMountedWhenMinimized?: boolean;
  windowStateOverride?: WindowState;
  controlledHandlers?: ControlledWindowHandlers;
}

const { window: windowConfig } = PLASMA_CONFIG;
const noop = () => {};

const RESIZE_HANDLES: { edge: ResizeEdge; className: string }[] = [
  { edge: "n", className: "left-3 right-3 -top-1 h-2 cursor-ns-resize" },
  { edge: "s", className: "left-3 right-3 -bottom-1 h-2 cursor-ns-resize" },
  { edge: "w", className: "top-3 bottom-3 -left-1 w-2 cursor-ew-resize" },
  { edge: "e", className: "top-3 bottom-3 -right-1 w-2 cursor-ew-resize" },
  { edge: "nw", className: "-left-1 -top-1 h-3 w-3 cursor-nwse-resize" },
  { edge: "ne", className: "-right-1 -top-1 h-3 w-3 cursor-nesw-resize" },
  { edge: "sw", className: "-bottom-1 -left-1 h-3 w-3 cursor-nesw-resize" },
  { edge: "se", className: "-bottom-1 -right-1 h-3 w-3 cursor-nwse-resize" },
];

function TitleBarButton({
  label,
  onClick,
  variant = "default",
  children,
}: {
  label: string;
  onClick: () => void;
  variant?: "default" | "close";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex h-[18px] w-[18px] items-center justify-center rounded-full text-[#fcfcfc] transition-colors duration-100",
        variant === "close"
          ? "can-hover:hover:bg-[#da4453] can-hover:hover:text-white"
          : "can-hover:hover:bg-white/15"
      )}
    >
      {children}
    </button>
  );
}

// Breeze-style glyphs, drawn so they stay crisp at 18px
const MinimizeGlyph = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M1.5 3.5 5 7l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const MaximizeGlyph = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M1.5 6.5 5 3l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const RestoreGlyph = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M5 1.5 8.5 5 5 8.5 1.5 5Z" strokeLinejoin="round" />
  </svg>
);
const CloseGlyph = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="m2 2 6 6M8 2 2 8" strokeLinecap="round" />
  </svg>
);

export function PlasmaWindow({
  appId,
  children,
  onFocus,
  keepMountedWhenMinimized = false,
  windowStateOverride,
  controlledHandlers,
}: PlasmaWindowProps) {
  const { getWindow } = useWindowManager();
  const {
    viewport,
    activeWindowId,
    isOnActiveDesktop,
    titleFor,
    focusWindowById,
    closeWindowById,
    minimizeWindowById,
    toggleMaximizeById,
    moveWindowById,
    resizeWindowById,
    quickTile,
    isKeyboardLocked,
  } = usePlasma();
  const innerRef = useRef<HTMLDivElement>(null);
  // geometry while dragging/resizing: committed to the window manager on release
  const [liveRect, setLiveRect] = useState<Rect | null>(null);
  const [snapPreview, setSnapPreview] = useState<TileSide | null>(null);

  const windowState = windowStateOverride ?? getWindow(appId);
  if (!windowState?.isOpen) {
    return null;
  }

  const windowId = windowState.id;
  const isFocused = activeWindowId === windowId;
  const isHidden = windowState.isMinimized || !isOnActiveDesktop(windowId);
  if (isHidden && !keepMountedWhenMinimized) {
    return null;
  }

  const app = getAppById(appId);
  const isMaximized = windowState.isMaximized;
  const rect: Rect =
    liveRect ??
    (isMaximized
      ? maximizedRect(viewport)
      : { x: windowState.position.x, y: windowState.position.y, ...windowState.size });

  const focus = () => {
    if (controlledHandlers) controlledHandlers.focusWindow();
    else focusWindowById(windowId);
    onFocus?.();
  };
  const close = controlledHandlers?.closeWindow ?? (() => closeWindowById(windowId));
  const minimize = controlledHandlers?.minimizeWindow ?? (() => minimizeWindowById(windowId));
  const toggleMaximize = controlledHandlers?.toggleMaximize ?? (() => toggleMaximizeById(windowId));
  const commitRect = (next: Rect) => {
    if (controlledHandlers) {
      controlledHandlers.resizeWindow({ width: next.width, height: next.height }, { x: next.x, y: next.y });
    } else {
      resizeWindowById(windowId, { width: next.width, height: next.height }, { x: next.x, y: next.y });
    }
  };
  const commitPosition = (position: Position) => {
    if (controlledHandlers) controlledHandlers.moveWindow(position);
    else moveWindowById(windowId, position);
  };

  // Move: drag the title bar, or Mod+drag anywhere in the window (KWin's Alt/Meta+drag)
  const startMove = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);

    const startX = e.clientX;
    const startY = e.clientY;
    let start = rect;
    let restoredFromMaximized = false;
    let moved = false;
    let latest = start;
    let snap: TileSide | null = null;

    const onMove = (event: PointerEvent) => {
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      moved = true;

      // Dragging a maximized window restores it under the cursor, keeping the grab point
      if (isMaximized && !restoredFromMaximized) {
        restoredFromMaximized = true;
        const restored = windowState.size;
        const ratio = (startX - rect.x) / rect.width;
        start = {
          x: startX - restored.width * ratio,
          y: 0,
          width: restored.width,
          height: restored.height,
        };
        toggleMaximize();
      }

      const position = clampWindowPosition(
        { x: start.x + dx, y: start.y + dy },
        { width: start.width, height: start.height },
        viewport
      );
      latest = { ...start, ...position };
      setLiveRect(latest);
      snap = snapTargetFor({ x: event.clientX, y: event.clientY }, viewport);
      setSnapPreview(snap);
    };

    const onUp = () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      setSnapPreview(null);
      setLiveRect(null);
      if (!moved) return;
      if (snap && !controlledHandlers) {
        commitPosition({ x: latest.x, y: latest.y });
        quickTile(windowId, snap);
        return;
      }
      commitPosition({ x: latest.x, y: latest.y });
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  const startResize = (edge: ResizeEdge) => (e: React.PointerEvent) => {
    if (e.button !== 0 || isMaximized) return;
    e.preventDefault();
    e.stopPropagation();
    focus();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const start = rect;
    let latest = start;

    const onMove = (event: PointerEvent) => {
      latest = resizeRect(start, edge, event.clientX - startX, event.clientY - startY, viewport);
      setLiveRect(latest);
    };
    const onUp = () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      setLiveRect(null);
      commitRect(latest);
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  const handleModDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isModPressed(e, isKeyboardLocked) && e.button === 0) {
      e.stopPropagation();
      startMove(e);
    }
  };

  const radius = isMaximized ? 0 : windowConfig.radius;
  const snapRect = snapPreview ? quickTileRect(snapPreview, viewport) : null;

  return (
    <>
      {snapRect && (
        <div
          aria-hidden
          className="plasma-snap-preview pointer-events-none fixed rounded-lg"
          style={{
            left: snapRect.x + 6,
            top: snapRect.y + 6,
            width: snapRect.width - 12,
            height: snapRect.height - 12,
            zIndex: windowState.zIndex + 1,
          }}
        />
      )}
      <div
        data-plasma-window={windowId}
        className={cn("plasma-ui plasma-window-enter absolute left-0 top-0", isMaximized && "plasma-window-maximized")}
        style={{
          width: rect.width,
          height: rect.height,
          transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
          visibility: isHidden ? "hidden" : "visible",
          zIndex: windowState.zIndex,
        }}
        onPointerDownCapture={(e) => {
          if (e.button === 0 || e.button === 2) focus();
        }}
        onPointerDown={handleModDrag}
      >
        <div
          className="flex h-full w-full flex-col overflow-hidden"
          style={{
            borderRadius: radius,
            border: `1px solid ${isFocused ? "rgba(255, 255, 255, 0.14)" : THEME.border}`,
            backgroundColor: THEME.window,
            boxShadow: isFocused
              ? "0 22px 60px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(0, 0, 0, 0.4)"
              : "0 12px 32px -12px rgba(0, 0, 0, 0.55)",
          }}
        >
          {/* Breeze title bar */}
          <div
            className="relative flex shrink-0 select-none items-center px-2"
            style={{
              height: windowConfig.titleBarHeight,
              backgroundColor: isFocused ? THEME.header : THEME.headerInactive,
              color: isFocused ? THEME.text : THEME.textMuted,
              borderBottom: `1px solid ${THEME.border}`,
            }}
            onPointerDown={startMove}
            onDoubleClick={toggleMaximize}
          >
            {app?.icon && (
              <Image src={app.icon} alt="" width={16} height={16} className="relative z-10 shrink-0" draggable={false} />
            )}
            <span className="pointer-events-none absolute inset-x-24 truncate text-center text-[13px]">
              {titleFor(windowId)}
            </span>
            <div className="relative z-10 ml-auto flex items-center gap-1.5">
              <TitleBarButton label="Minimize" onClick={minimize}>
                <MinimizeGlyph />
              </TitleBarButton>
              <TitleBarButton label={isMaximized ? "Restore" : "Maximize"} onClick={toggleMaximize}>
                {isMaximized ? <RestoreGlyph /> : <MaximizeGlyph />}
              </TitleBarButton>
              <TitleBarButton label="Close" onClick={close} variant="close">
                <CloseGlyph />
              </TitleBarButton>
            </div>
          </div>

          <div ref={innerRef} className={cn("relative min-h-0 flex-1", liveRect && "pointer-events-none")}>
            <WindowFocusProvider
              isFocused={!isHidden && isFocused}
              appId={appId}
              closeWindow={close}
              minimizeWindow={minimize}
              toggleMaximize={toggleMaximize}
              isMaximized={isMaximized}
              onDragStart={noop}
              dialogContainerRef={innerRef}
            >
              {children}
            </WindowFocusProvider>
          </div>
        </div>

        {!isMaximized &&
          RESIZE_HANDLES.map(({ edge, className }) => (
            <div
              key={edge}
              aria-hidden
              className={cn("absolute z-20", className)}
              onPointerDown={startResize(edge)}
            />
          ))}
      </div>
    </>
  );
}
