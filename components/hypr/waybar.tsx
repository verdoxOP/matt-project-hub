"use client";

import { useEffect, useState } from "react";
import { Search, Command, Wifi, Volume2, Expand, Shrink } from "lucide-react";
import { useHypr } from "@/lib/hypr/hypr-context";
import { HYPR_CONFIG, THEME } from "@/lib/hypr/hypr-config";
import { shellFontVars } from "@/lib/hypr/shell-fonts";
import { cn } from "@/lib/utils";
import "./shell.css";

interface WaybarProps {
  hostname?: string;
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function IconButton({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      title={title}
      onClick={onClick}
      className={cn(
        "flex h-7 items-center gap-2 rounded-md px-2 text-[#8b8b90] transition-colors duration-150",
        onClick && "can-hover:hover:bg-white/[0.06] can-hover:hover:text-[#ededed]"
      )}
    >
      {children}
    </Tag>
  );
}

// Modules: hyprland/workspaces · hyprland/window · tray · clock
export function Waybar({ hostname = "mattOS" }: WaybarProps) {
  const {
    workspaces,
    activeWorkspace,
    switchWorkspace,
    focusedId,
    titleFor,
    setLauncherOpen,
    setHotkeysOpen,
    isImmersive,
    isKeyboardLocked,
    toggleImmersive,
  } = useHypr();
  const now = useClock();

  return (
    <header
      className={cn(
        shellFontVars,
        "shell-ui fixed inset-x-0 top-0 z-[9000] flex items-center justify-between gap-4 px-3 text-[13px]"
      )}
      style={{
        height: HYPR_CONFIG.bar.height,
        backgroundColor: "rgba(10, 10, 11, 0.72)",
        borderBottom: `1px solid ${THEME.border}`,
        backdropFilter: "blur(16px) saturate(140%)",
        color: THEME.text,
      }}
    >
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          title="Launcher (Mod+R)"
          onClick={() => setLauncherOpen(true)}
          className="flex items-center gap-2 font-medium tracking-tight"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: THEME.accent, boxShadow: "0 0 0 3px rgba(229, 72, 77, 0.15)" }}
          />
          {hostname}
        </button>

        <nav className="flex items-center gap-0.5" aria-label="Workspaces">
          {workspaces.map((workspace) => {
            const isActive = workspace.id === activeWorkspace;
            return (
              <button
                key={workspace.id}
                type="button"
                title={`Workspace ${workspace.id} (Mod+${workspace.id})`}
                onClick={() => switchWorkspace(workspace.id)}
                className={cn(
                  "shell-mono relative flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-[12px] transition-colors duration-150",
                  isActive
                    ? "bg-white/[0.09] text-[#ededed]"
                    : workspace.windowCount > 0
                      ? "text-[#c9c9cc] can-hover:hover:bg-white/[0.05]"
                      : "text-[#55555a] can-hover:hover:bg-white/[0.05] can-hover:hover:text-[#8b8b90]"
                )}
              >
                {workspace.id}
                {workspace.windowCount > 0 && (
                  <span
                    className="absolute bottom-[3px] left-1/2 h-[2px] w-3 -translate-x-1/2 rounded-full"
                    style={{ backgroundColor: isActive ? THEME.accent : "rgba(255, 255, 255, 0.25)" }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <span className="hidden truncate text-[#8b8b90] md:inline">
          {focusedId ? titleFor(focusedId) : ""}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <IconButton title="Launcher (Mod+R)" onClick={() => setLauncherOpen(true)}>
          <Search size={14} strokeWidth={1.75} />
          <span className="shell-mono hidden text-[11px] text-[#55555a] md:inline">
            {isKeyboardLocked ? "Win R" : "Alt R"}
          </span>
        </IconButton>
        <IconButton
          title={
            isImmersive
              ? "Leave immersive mode (or hold Esc)"
              : "Immersive mode: fullscreen, and the Windows key works as Mod"
          }
          onClick={toggleImmersive}
        >
          {isImmersive ? (
            <Shrink size={14} strokeWidth={1.75} />
          ) : (
            <Expand size={14} strokeWidth={1.75} />
          )}
        </IconButton>
        <IconButton title="Hotkeys (Mod+Shift+/)" onClick={() => setHotkeysOpen(true)}>
          <Command size={14} strokeWidth={1.75} />
        </IconButton>
        <IconButton>
          <Wifi size={14} strokeWidth={1.75} />
          <Volume2 size={14} strokeWidth={1.75} />
        </IconButton>
        <div className="mx-2 h-4 w-px bg-white/10" />
        <span className="text-[#8b8b90]">
          {now
            ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
            : ""}
        </span>
        <span className="shell-mono ml-2 pr-1 text-[12px]">
          {now
            ? now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
            : "--:--"}
        </span>
      </div>
    </header>
  );
}
