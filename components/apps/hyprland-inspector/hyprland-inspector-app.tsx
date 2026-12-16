"use client";

import { useEffect, useRef } from "react";
import { useWindowFocus } from "@/lib/window-focus-context";
import { getHyprSnapshot, subscribeHyprEvents } from "@/lib/hypr/hypr-ipc";
import { mountInspector } from "./inspector";
import "./inspector.css";

// The real inspector UI, pointed at the web compositor's hyprctl/socket2 stand-in
export function HyprlandInspectorApp() {
  const rootRef = useRef<HTMLDivElement>(null);
  const windowFocus = useWindowFocus();
  const closeRef = useRef<() => void>(() => {});
  const minimizeRef = useRef<() => void>(() => {});

  useEffect(() => {
    closeRef.current = windowFocus?.closeWindow ?? (() => {});
    minimizeRef.current = windowFocus?.minimizeWindow ?? (() => {});
  }, [windowFocus]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    return mountInspector(root, {
      snapshot: getHyprSnapshot,
      subscribe: subscribeHyprEvents,
      close: () => closeRef.current(),
      minimize: () => minimizeRef.current(),
    });
  }, []);

  return <div ref={rootRef} className="hyprland-inspector h-full overflow-hidden" />;
}
