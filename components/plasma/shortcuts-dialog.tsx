"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { SHORTCUTS, THEME } from "@/lib/plasma/plasma-config";
import { cn } from "@/lib/utils";
import "./plasma.css";

const SEEN_KEY = "plasma-shortcuts-seen";

function hint(isImmersive: boolean, isKeyboardLocked: boolean): string {
  if (isKeyboardLocked) {
    return "Immersive mode is on: the Meta (Windows) key works like on a real Plasma desktop. Hold Esc to leave.";
  }
  if (isImmersive) {
    return "Fullscreen is on, but this browser can't capture the Meta key. Use the Alt shortcuts.";
  }
  return "Windows keeps the Meta key for itself in a browser tab. Go immersive to use it here, or stick to the mouse: everything works from the panel.";
}

export function ShortcutsDialog() {
  const { isShortcutsOpen, setShortcutsOpen, isImmersive, isKeyboardLocked, toggleImmersive } = usePlasma();

  // first visit: show once so visitors learn their way around
  useEffect(() => {
    try {
      if (!localStorage.getItem(SEEN_KEY)) {
        setShortcutsOpen(true);
        localStorage.setItem(SEEN_KEY, "1");
      }
    } catch {
      // storage unavailable: just don't auto-open
    }
  }, [setShortcutsOpen]);

  useEffect(() => {
    if (!isShortcutsOpen) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setShortcutsOpen(false);
      }
    };
    // capture phase: focused widgets like the mattOS terminal stop key events from bubbling
    window.addEventListener("keydown", close, { capture: true });
    return () => window.removeEventListener("keydown", close, { capture: true });
  }, [isShortcutsOpen, setShortcutsOpen]);

  if (!isShortcutsOpen) return null;

  return (
    <div
      className="plasma-ui fixed inset-0 z-[9600] flex items-center justify-center"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}
      onMouseDown={() => setShortcutsOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Keyboard shortcuts"
        className="plasma-window-enter w-[min(440px,calc(100vw-24px))] overflow-hidden rounded-lg"
        style={{
          backgroundColor: THEME.window,
          border: `1px solid ${THEME.borderStrong}`,
          boxShadow: "0 32px 80px -16px rgba(0, 0, 0, 0.8)",
          color: THEME.text,
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          className="relative flex h-[30px] items-center justify-center border-b border-white/[0.08] text-[13px]"
          style={{ backgroundColor: THEME.header }}
        >
          Keyboard Shortcuts
          <button
            type="button"
            aria-label="Close"
            onClick={() => setShortcutsOpen(false)}
            className="absolute right-2 flex h-[18px] w-[18px] items-center justify-center rounded-full can-hover:hover:bg-[#da4453]"
          >
            <X size={11} strokeWidth={2} />
          </button>
        </div>

        <div className="p-4">
          <p className="text-[12px] leading-relaxed text-[#a1a9b1]">{hint(isImmersive, isKeyboardLocked)}</p>
          {!isImmersive && (
            <button
              type="button"
              onClick={() => {
                setShortcutsOpen(false);
                toggleImmersive();
              }}
              className="mt-3 w-full rounded-md border border-[#3daee9]/60 bg-[#3daee9]/15 px-3 py-1.5 text-[13px] transition-colors can-hover:hover:bg-[#3daee9]/25"
            >
              Go immersive (fullscreen, Meta key works)
            </button>
          )}

          <ul className="mt-4 divide-y divide-white/[0.06]">
            {SHORTCUTS.map((shortcut) => {
              const unavailable = shortcut.immersiveOnly && !isKeyboardLocked;
              return (
                <li
                  key={`${shortcut.keys.join("+")}-${shortcut.description}`}
                  className={cn("flex items-center justify-between py-1.5 text-[13px]", unavailable && "opacity-45")}
                >
                  <span>
                    {shortcut.description}
                    {shortcut.immersiveOnly && (
                      <span className="ml-1.5 text-[11px] text-[#a1a9b1]">immersive</span>
                    )}
                  </span>
                  <span className="flex gap-1">
                    {shortcut.keys.map((key) => (
                      <kbd
                        key={key}
                        className="plasma-mono min-w-[22px] rounded border border-white/15 bg-white/[0.05] px-1.5 py-0.5 text-center text-[11px]"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[12px] text-[#a1a9b1]">
            Drag a window to a screen edge to tile it, or to the top to maximize.
          </p>
        </div>
      </div>
    </div>
  );
}
