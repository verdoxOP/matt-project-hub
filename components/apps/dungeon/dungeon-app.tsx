"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useWindowFocus } from "@/lib/window-focus-context";
import { useWindowManager } from "@/lib/window-context";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { shellFontVars } from "@/lib/shell/fonts";
import { cn } from "@/lib/utils";

const GAME_URL = "/dungeon/index.html";

type BuildStatus = "checking" | "loading" | "running" | "missing";

const STATUS_LABEL: Record<BuildStatus, string> = {
  checking: "Starting",
  loading: "Loading",
  running: "Running",
  missing: "Build not found",
};

// The game lives in a same-origin iframe, so while it has focus the shell's
// window-level keydown listeners never fire. Alt and Meta combos (and Ctrl+F1..F4)
// are the Plasma shell's shortcuts: forward them to the parent window and swallow
// them in the game only if the shell actually handled them. Everything else stays
// in the game.
function forwardAltKeys(frameWindow: Window): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    const isDesktopSwitch = event.ctrlKey && /^F[1-9]$/.test(event.code);
    if (!event.altKey && !event.metaKey && event.key !== "Alt" && !isDesktopSwitch) {
      return;
    }
    const forwarded = new KeyboardEvent("keydown", {
      key: event.key,
      code: event.code,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      repeat: event.repeat,
      bubbles: true,
      cancelable: true,
    });
    const notHandled = window.dispatchEvent(forwarded);
    if (!notHandled) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  frameWindow.addEventListener("keydown", handleKeyDown, { capture: true });
  return () => frameWindow.removeEventListener("keydown", handleKeyDown, { capture: true });
}

export function DungeonApp() {
  const windowFocus = useWindowFocus();
  const isFocused = windowFocus?.isFocused ?? true;
  const { getWindow } = useWindowManager();
  const { focusWindowById, isOverlayOpen } = usePlasma();
  const windowId = getWindow("dungeon")?.id;

  // Read inside iframe listeners, so they always see the current values
  const focusSelfRef = useRef<() => void>(() => {});
  const isFocusedRef = useRef(isFocused);
  useEffect(() => {
    isFocusedRef.current = isFocused;
    focusSelfRef.current = () => {
      if (windowId) {
        focusWindowById(windowId);
      }
    };
  }, [isFocused, windowId, focusWindowById]);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const detachRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<BuildStatus>("checking");
  const [frameKey, setFrameKey] = useState(0);

  // Only mount the iframe once we know the static build exists
  useEffect(() => {
    let cancelled = false;
    fetch(GAME_URL, { method: "HEAD", cache: "no-store" })
      .then((response) => {
        if (!cancelled) {
          setStatus(response.ok ? "loading" : "missing");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("missing");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [frameKey]);

  const focusGame = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) {
      return;
    }
    iframe.focus();
    try {
      iframe.contentWindow?.focus();
      // Godot reads input from its canvas element
      iframe.contentDocument?.querySelector("canvas")?.focus();
    } catch {
      // not reachable (e.g. still navigating); the iframe element keeps focus
    }
  }, []);

  const detach = useCallback(() => {
    detachRef.current?.();
    detachRef.current = null;
  }, []);

  const handleLoad = useCallback(() => {
    detach();
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow) {
      return;
    }

    const stopForwarding = forwardAltKeys(frameWindow);
    // Clicks inside the iframe never reach the shell, so focus the window from here
    const handlePointerDown = () => focusSelfRef.current();
    frameWindow.addEventListener("pointerdown", handlePointerDown, { capture: true });

    detachRef.current = () => {
      stopForwarding();
      frameWindow.removeEventListener("pointerdown", handlePointerDown, { capture: true });
    };

    setStatus("running");
    if (isFocusedRef.current) {
      focusGame();
    }
  }, [detach, focusGame]);

  useEffect(() => detach, [detach]);

  // also refocus when Kickoff, KRunner or the shortcuts dialog closes over a focused game window
  const overlayOpen = isOverlayOpen;
  useEffect(() => {
    if (isFocused && status === "running" && !overlayOpen) {
      focusGame();
    }
  }, [isFocused, status, overlayOpen, focusGame]);

  const restart = () => {
    detach();
    setStatus("checking");
    setFrameKey((key) => key + 1);
  };

  const showFrame = status === "loading" || status === "running";

  return (
    <div className={cn(shellFontVars, "flex h-full flex-col bg-[#0a0a0b] text-[#ededed]")}>
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/[0.06] px-4 text-[12px]">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              status === "running" && "bg-[#46a758]",
              status === "missing" && "bg-[#e5484d]",
              (status === "checking" || status === "loading") && "animate-pulse bg-[#f5d90a]"
            )}
          />
          <span className="font-medium">Dungeon Crawler</span>
          <span className="text-[#8b8b90]">{STATUS_LABEL[status]}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#55555a]">WASD move · E interact · click shoot</span>
          <button
            type="button"
            onClick={restart}
            className="flex h-6 items-center gap-1.5 rounded-md border border-white/[0.08] px-2 text-[#8b8b90] transition-colors can-hover:hover:border-white/[0.16] can-hover:hover:text-[#ededed]"
            aria-label="Restart game"
            title="Restart game"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1" onMouseDown={focusGame}>
        {showFrame && (
          <iframe
            key={frameKey}
            ref={iframeRef}
            src={GAME_URL}
            title="Dungeon Crawler"
            onLoad={handleLoad}
            allow="autoplay; fullscreen; gamepad; cross-origin-isolated"
            className={cn(
              "absolute inset-0 h-full w-full border-0 bg-black transition-opacity duration-300",
              status === "running" ? "opacity-100" : "opacity-0"
            )}
          />
        )}

        {status !== "running" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center">
            {status !== "missing" && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
            )}
            <p className="text-[13px]">
              {status === "missing" ? "Game build not found" : STATUS_LABEL[status]}
            </p>
            <p className="max-w-[380px] text-[12px] text-[#8b8b90]">
              {status === "missing"
                ? "The Godot web export isn't deployed yet. Expected it at /dungeon/index.html."
                : "Procedural dungeon from the Rust generator, rendered by Godot."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
