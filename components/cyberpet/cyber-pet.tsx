"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useAudio } from "@/lib/music/audio-context";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { THEME } from "@/lib/plasma/plasma-config";
import "@/components/plasma/plasma.css";
import { shellFontVars } from "@/lib/shell/fonts";
import { cn } from "@/lib/utils";
import { createPetBridge, petBackend, type PetConfig } from "./pet-backend";
import { mountPet } from "./pet";
import "./pet.css";

const SETTINGS_APP_ID = "cyberpet";

type ToggleKey = "wanderEnabled" | "typingEnabled" | "musicEnabled" | "hideOnFullscreen";

// tray.rs menu, minus voice chat
const MENU_TOGGLES: { key: ToggleKey; label: string }[] = [
  { key: "wanderEnabled", label: "Idle wandering / sleep" },
  { key: "typingEnabled", label: "Typing reaction" },
  { key: "musicEnabled", label: "Music reaction" },
  { key: "hideOnFullscreen", label: "Hide during fullscreen" },
];

function usePetEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(petBackend.isEnabled());
    let unlisten: (() => void) | null = null;
    void petBackend
      .listen<{ enabled: boolean }>("pet://enabled", (e) => setEnabled(e.payload.enabled))
      .then((u) => (unlisten = u));
    return () => unlisten?.();
  }, []);
  return enabled;
}

// region.ts: drag a box to limit where the pet wanders, Esc to cancel
function RegionPicker() {
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        void petBackend.invoke("close_region_picker");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const boxFrom = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(b.x - a.x),
    h: Math.abs(b.y - a.y),
  });

  return (
    <div
      className="fixed inset-0 z-[9700] cursor-crosshair"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.35)" }}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        const point = { x: e.clientX, y: e.clientY };
        setStart(point);
        setRect({ ...point, w: 0, h: 0 });
      }}
      onMouseMove={(e) => start && setRect(boxFrom(start, { x: e.clientX, y: e.clientY }))}
      onMouseUp={(e) => {
        if (!start) return;
        const box = boxFrom(start, { x: e.clientX, y: e.clientY });
        setStart(null);
        if (box.w < 20 || box.h < 20) {
          void petBackend.invoke("close_region_picker");
          return;
        }
        void petBackend.invoke("set_wander_bounds", { bounds: [box.x, box.y, box.w, box.h] });
      }}
    >
      <p className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 rounded-md bg-black/70 px-3 py-1.5 text-[12px] text-white">
        Drag the area the pet may wander in · Esc to cancel
      </p>
      {rect && (
        <div
          className="pointer-events-none absolute border border-[#e5484d] bg-[rgba(229,72,77,0.12)]"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        />
      )}
    </div>
  );
}

function PetMenu({
  x,
  y,
  onClose,
  onOpenSettings,
}: {
  x: number;
  y: number;
  onClose: () => void;
  onOpenSettings: () => void;
}) {
  const [config, setConfig] = useState<PetConfig | null>(null);

  useEffect(() => {
    void petBackend.invoke<PetConfig>("get_config").then(setConfig);
    const close = () => onClose();
    window.addEventListener("pointerdown", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("blur", close);
    };
  }, [onClose]);

  const toggle = (key: ToggleKey) => {
    if (!config) return;
    const next = { ...config, [key]: !config[key] };
    setConfig(next);
    void petBackend.invoke("set_config", { newConfig: next });
  };

  const item =
    "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] can-hover:hover:bg-white/[0.07]";

  return (
    <div
      className={cn(shellFontVars, "plasma-ui fixed z-[9600] w-56 rounded-lg p-1 shadow-2xl")}
      style={{
        left: Math.min(x, window.innerWidth - 232),
        top: Math.min(y, window.innerHeight - 260),
        backgroundColor: THEME.surface,
        border: `1px solid ${THEME.borderStrong}`,
        backdropFilter: "blur(24px) saturate(140%)",
        color: THEME.text,
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button type="button" className={item} onClick={onOpenSettings}>
        Settings…
      </button>
      <div className="my-1 h-px bg-white/[0.07]" />
      {MENU_TOGGLES.map(({ key, label }) => (
        <button key={key} type="button" className={item} onClick={() => toggle(key)}>
          <span className="flex w-4 justify-center">
            {config?.[key] && <Check size={13} strokeWidth={2} />}
          </span>
          {label}
        </button>
      ))}
      <div className="my-1 h-px bg-white/[0.07]" />
      <button
        type="button"
        className={item}
        onClick={() => {
          onClose();
          petBackend.setEnabled(false);
        }}
      >
        Quit CyberPet
      </button>
    </div>
  );
}

// The pet lives above the windows like a layer-shell overlay, not as a tiled client
export function CyberPet() {
  const { launchApp } = usePlasma();
  const { playbackState } = useAudio();
  const enabled = usePetEnabled();
  const rootRef = useRef<HTMLDivElement>(null);
  const launchRef = useRef(launchApp);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const closeMenu = useCallback(() => setMenu(null), []);

  useEffect(() => {
    launchRef.current = launchApp;
  }, [launchApp]);

  const track = playbackState.currentTrack;
  useEffect(() => {
    petBackend.setMusic(
      playbackState.isPlaying,
      track ? `${track.name} — ${track.artist}` : null
    );
  }, [playbackState.isPlaying, track]);

  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) {
      return;
    }

    const stopBackend = petBackend.start({
      showContextMenu: (x, y) => setMenu({ x, y }),
      openSettings: () => launchRef.current(SETTINGS_APP_ID),
      openRegionPicker: () => setIsPicking(true),
      closeRegionPicker: () => setIsPicking(false),
    });

    // move_window / resize_window act on this element instead of a layer-shell surface
    const bridge = createPetBridge({
      move_window: ({ x, y }) => {
        root.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      },
      resize_window: ({ width, height }) => {
        root.style.width = `${width}px`;
        root.style.height = `${height}px`;
      },
    });
    const unmountPet = mountPet(root, bridge);

    let unlistenVisibility: (() => void) | null = null;
    void petBackend
      .listen<{ hidden: boolean }>("pet://visibility", (e) => setIsHidden(e.payload.hidden))
      .then((u) => (unlistenVisibility = u));

    return () => {
      unlistenVisibility?.();
      unmountPet();
      stopBackend();
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div
        ref={rootRef}
        className="cyberpet fixed left-0 top-0 z-[8000] transition-opacity duration-200"
        style={{ opacity: isHidden ? 0 : 1, visibility: isHidden ? "hidden" : "visible" }}
      />
      {menu && (
        <PetMenu
          x={menu.x}
          y={menu.y}
          onClose={closeMenu}
          onOpenSettings={() => {
            setMenu(null);
            launchApp(SETTINGS_APP_ID);
          }}
        />
      )}
      {isPicking && <RegionPicker />}
    </>
  );
}
