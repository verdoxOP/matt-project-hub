"use client";

import { useRef, useState } from "react";
import { useWindowManager } from "@/lib/window-context";
import { WindowFocusProvider } from "@/lib/window-focus-context";
import { useHypr } from "@/lib/hypr/hypr-context";
import { isModPressed } from "@/lib/hypr/immersive";
import { HYPR_CONFIG } from "@/lib/hypr/hypr-config";
import type { Position, Size, WindowState } from "@/types/window";
import { cn } from "@/lib/utils";
import "./shell.css";

interface ControlledWindowHandlers {
  closeWindow: () => void;
  focusWindow: () => void;
  moveWindow: (position: Position) => void;
  resizeWindow: (size: Size, position?: Position) => void;
  minimizeWindow: () => void;
  toggleMaximize: () => void;
}

// Same props as components/desktop/window.tsx so desktop.tsx can swap it in 1:1
interface HyprWindowProps {
  appId: string;
  children: React.ReactNode;
  onFocus?: () => void;
  zIndexOverride?: number;
  keepMountedWhenMinimized?: boolean;
  windowStateOverride?: WindowState;
  controlledHandlers?: ControlledWindowHandlers;
}

const { general, decoration, animation } = HYPR_CONFIG;
const noop = () => {};

export function HyprWindow({
  appId,
  children,
  onFocus,
  keepMountedWhenMinimized = false,
  windowStateOverride,
  controlledHandlers,
}: HyprWindowProps) {
  const { getWindow, minimizeWindow } = useWindowManager();
  const { getFrame, focusedId, focusWindowById, closeWindowById, moveFloating, isKeyboardLocked } =
    useHypr();
  const innerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const windowState = windowStateOverride ?? getWindow(appId);
  if (!windowState?.isOpen) {
    return null;
  }

  const windowId = windowState.id;
  const frame = getFrame(windowId);
  const isFocused = focusedId === windowId;
  const isHidden = windowState.isMinimized || !frame;

  if (isHidden && !keepMountedWhenMinimized) {
    return null;
  }

  const focus = () => {
    if (controlledHandlers) {
      controlledHandlers.focusWindow();
    } else {
      focusWindowById(windowId);
    }
    onFocus?.();
  };

  const close = controlledHandlers ? controlledHandlers.closeWindow : () => closeWindowById(windowId);
  const minimize = controlledHandlers ? controlledHandlers.minimizeWindow : () => minimizeWindow(appId);

  // bindm = $mainMod, mouse:272, movewindow — Mod+drag moves floating windows
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!frame?.isFloating || !isModPressed(e, isKeyboardLocked) || e.button !== 0) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const start = frame.rect;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const onMove = (event: PointerEvent) => {
      moveFloating(windowId, {
        ...start,
        x: start.x + event.clientX - startX,
        y: Math.max(HYPR_CONFIG.bar.height, start.y + event.clientY - startY),
      });
    };
    const onUp = () => {
      setIsDragging(false);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
  };

  const rect = frame?.rect;
  const radius = frame?.isFullscreen ? 0 : decoration.rounding;
  const borderSize = frame?.isFullscreen ? 0 : general.borderSize;

  return (
    <div
      data-hypr-window={windowId}
      className="absolute left-0 top-0 will-change-transform"
      style={{
        width: rect?.width ?? 0,
        height: rect?.height ?? 0,
        transform: rect ? `translate3d(${rect.x + frame.offsetX}px, ${rect.y}px, 0)` : undefined,
        transition: isDragging
          ? "none"
          : `transform ${animation.durationMs}ms ${animation.easing}, width ${animation.durationMs}ms ${animation.easing}, height ${animation.durationMs}ms ${animation.easing}`,
        visibility: isHidden || !frame?.isOnActiveWorkspace ? "hidden" : "visible",
        zIndex: frame?.isFullscreen ? 5 : frame?.isFloating ? (isFocused ? 4 : 3) : isFocused ? 2 : 1,
      }}
      onMouseDownCapture={focus}
      onPointerDownCapture={handlePointerDown}
    >
      {/* border: gradient fill behind the content, inset by border_size (col.active_border) */}
      <div
        className="shell-enter absolute inset-0"
        style={{
          borderRadius: radius,
          background: isFocused ? general.activeBorder : general.inactiveBorder,
          padding: borderSize,
          boxShadow: frame?.isFloating
            ? "0 28px 70px -12px rgba(0, 0, 0, 0.75)"
            : "0 12px 32px -14px rgba(0, 0, 0, 0.55)",
        }}
      >
        <div
          ref={innerRef}
          className="flex h-full w-full flex-col overflow-hidden bg-zinc-950"
          style={{ borderRadius: Math.max(0, radius - borderSize) }}
        >
          <div className={cn("min-h-0 flex-1", !isFocused && "[&_*]:!cursor-default")}>
            <WindowFocusProvider
              isFocused={!isHidden && isFocused}
              appId={appId}
              closeWindow={close}
              minimizeWindow={minimize}
              toggleMaximize={noop}
              isMaximized={Boolean(frame?.isFullscreen)}
              onDragStart={noop}
              dialogContainerRef={innerRef}
            >
              {children}
            </WindowFocusProvider>
          </div>
        </div>
      </div>
    </div>
  );
}
