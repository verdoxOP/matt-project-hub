"use client";

import { useEffect } from "react";
import { useHypr } from "@/lib/hypr/hypr-context";
import { HYPR_BINDS, THEME } from "@/lib/hypr/hypr-config";
import { shellFontVars } from "@/lib/hypr/shell-fonts";
import { cn } from "@/lib/utils";
import "./shell.css";

const SEEN_KEY = "hypr-hotkeys-seen";

// shown once per browser so visitors learn the binds
function modHint(isImmersive: boolean, isKeyboardLocked: boolean): string {
  if (isKeyboardLocked) {
    return "Immersive mode: Mod is the Windows key (Alt works too). Hold Esc to leave.";
  }
  if (isImmersive) {
    return "Fullscreen, but this browser can't capture the Windows key. Mod is Alt.";
  }
  return "Mod is Alt. Your OS keeps the Windows key, unless you go immersive.";
}

export function HotkeyOverlay() {
  const { isHotkeysOpen, setHotkeysOpen, isImmersive, isKeyboardLocked, toggleImmersive } =
    useHypr();

  useEffect(() => {
    try {
      if (!localStorage.getItem(SEEN_KEY)) {
        setHotkeysOpen(true);
        localStorage.setItem(SEEN_KEY, "1");
      }
    } catch {
      // storage unavailable: just don't auto-open
    }
  }, [setHotkeysOpen]);

  useEffect(() => {
    if (!isHotkeysOpen) {
      return;
    }
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" || (!e.altKey && e.key.length === 1)) {
        // the key only closes the overlay; it shouldn't also land in the focused app
        e.preventDefault();
        e.stopPropagation();
        setHotkeysOpen(false);
      }
    };
    // capture phase: focused widgets like the mattOS terminal stop key events from bubbling
    window.addEventListener("keydown", close, { capture: true });
    return () => window.removeEventListener("keydown", close, { capture: true });
  }, [isHotkeysOpen, setHotkeysOpen]);

  if (!isHotkeysOpen) {
    return null;
  }

  return (
    <div
      className={cn(shellFontVars, "shell-ui fixed inset-0 z-[9600] flex items-center justify-center")}
      style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}
      onMouseDown={() => setHotkeysOpen(false)}
    >
      <div
        className="shell-enter w-[400px] rounded-xl p-5"
        style={{
          backgroundColor: THEME.surface,
          border: `1px solid ${THEME.borderStrong}`,
          boxShadow: "0 32px 80px -16px rgba(0, 0, 0, 0.8)",
          backdropFilter: "blur(24px) saturate(140%)",
          color: THEME.text,
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="text-[14px] font-medium">Keyboard shortcuts</h2>
        <p className="mt-0.5 text-[12px] text-[#8b8b90]">{modHint(isImmersive, isKeyboardLocked)}</p>
        {!isImmersive && (
          <button
            type="button"
            onClick={() => {
              setHotkeysOpen(false);
              toggleImmersive();
            }}
            className="mt-3 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[12px] text-[#ededed] transition-colors can-hover:hover:bg-white/[0.08]"
          >
            Go immersive (fullscreen, Windows key works)
          </button>
        )}

        <ul className="mt-4 divide-y divide-white/[0.06]">
          {HYPR_BINDS.map((bind) => (
            <li key={bind.description} className="flex items-center justify-between py-2 text-[13px]">
              <span className="text-[#c9c9cc]">{bind.description}</span>
              <span className="flex gap-1">
                {bind.keys.map((key) => (
                  <kbd
                    key={key}
                    className="shell-mono min-w-[22px] rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-center text-[11px] text-[#ededed]"
                  >
                    {key}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
