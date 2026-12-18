"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Expand, Keyboard, Shrink, Volume2, Wifi } from "lucide-react";
import { getAppById } from "@/lib/app-config";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { PLASMA_CONFIG, THEME } from "@/lib/plasma/plasma-config";
import { cn } from "@/lib/utils";
import { LauncherMark } from "./launcher-mark";
import "./plasma.css";

// pinned to the task manager, shown even when not running
const PINNED_APP_IDS = ["finder", "iterm", "mattos", "dungeon", "notes", "music"];

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function TrayButton({
  title,
  onClick,
  isActive,
  children,
}: {
  title: string;
  onClick?: () => void;
  isActive?: boolean;
  children: React.ReactNode;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      title={title}
      aria-label={title}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md text-[#fcfcfc] transition-colors duration-100",
        onClick && "can-hover:hover:bg-white/10",
        isActive && "bg-white/10"
      )}
    >
      {children}
    </Tag>
  );
}

function Pager() {
  const { activeDesktop, desktopCount, desktopWindowCounts, switchDesktop } = usePlasma();
  return (
    <div className="flex items-center gap-1 px-1" role="tablist" aria-label="Virtual desktops">
      {Array.from({ length: desktopCount }, (_, index) => {
        const desktop = index + 1;
        const isActive = desktop === activeDesktop;
        const count = desktopWindowCounts[index] ?? 0;
        return (
          <button
            key={desktop}
            type="button"
            role="tab"
            aria-selected={isActive}
            title={`Desktop ${desktop}${count ? ` (${count} window${count === 1 ? "" : "s"})` : ""}`}
            onClick={() => switchDesktop(desktop)}
            className={cn(
              "relative flex h-[26px] w-[36px] items-end justify-start gap-[2px] rounded-[3px] border p-[3px] transition-colors duration-100",
              isActive
                ? "border-[#3daee9] bg-[#3daee9]/25"
                : "border-white/15 bg-white/[0.04] can-hover:hover:border-white/30"
            )}
          >
            {Array.from({ length: Math.min(count, 3) }, (_, i) => (
              <span key={i} className="h-[7px] w-[8px] rounded-[1px] bg-white/45" />
            ))}
          </button>
        );
      })}
    </div>
  );
}

function TaskManager() {
  const { tasks, activateTask, launchApp, displayName } = usePlasma();

  const pinnedIds = PINNED_APP_IDS.filter((id) => getAppById(id));
  const runningByApp = new Map<string, typeof tasks>();
  tasks.forEach((task) => {
    runningByApp.set(task.appId, [...(runningByApp.get(task.appId) ?? []), task]);
  });
  const extraRunning = tasks.filter((task) => !PINNED_APP_IDS.includes(task.appId));

  type Entry = { key: string; appId: string; windowId: string | null; title: string };
  const entries: Entry[] = [
    ...pinnedIds.flatMap((appId): Entry[] => {
      const running = runningByApp.get(appId);
      if (!running?.length) {
        return [{ key: appId, appId, windowId: null, title: displayName(appId) }];
      }
      return running.map((task) => ({
        key: task.windowId,
        appId,
        windowId: task.windowId,
        title: task.title,
      }));
    }),
    ...extraRunning.map((task) => ({
      key: task.windowId,
      appId: task.appId,
      windowId: task.windowId,
      title: task.title,
    })),
  ];

  return (
    <nav className="flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-x-auto px-1" aria-label="Task manager">
      {entries.map((entry) => {
        const app = getAppById(entry.appId);
        const task = entry.windowId ? tasks.find((t) => t.windowId === entry.windowId) : undefined;
        const isRunning = Boolean(task);
        const isActive = Boolean(task?.isActive);
        return (
          <button
            key={entry.key}
            type="button"
            title={entry.title}
            aria-label={entry.title}
            aria-pressed={isActive}
            onClick={() => (entry.windowId ? activateTask(entry.windowId) : launchApp(entry.appId))}
            className={cn(
              "relative flex h-[40px] w-[44px] shrink-0 items-center justify-center rounded-md transition-colors duration-100",
              isActive ? "bg-white/[0.12]" : "can-hover:hover:bg-white/[0.07]"
            )}
          >
            {app?.icon && (
              <Image
                src={app.icon}
                alt=""
                width={28}
                height={28}
                draggable={false}
                className={cn(task?.isMinimized && "opacity-60")}
              />
            )}
            {isRunning && (
              <span
                aria-hidden
                className="absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full transition-all duration-150"
                style={{
                  width: isActive ? 26 : 10,
                  backgroundColor: isActive ? THEME.accent : "rgba(252, 252, 252, 0.55)",
                }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}

export function Panel() {
  const {
    isKickoffOpen,
    setKickoffOpen,
    isImmersive,
    toggleImmersive,
    setShortcutsOpen,
    isShowingDesktop,
    toggleShowDesktop,
  } = usePlasma();
  const now = useClock();

  return (
    <footer
      data-plasma-panel
      className="plasma-ui fixed inset-x-0 bottom-0 z-[9000] flex select-none items-center gap-1 pl-1"
      style={{
        height: PLASMA_CONFIG.panel.height,
        backgroundColor: THEME.panel,
        borderTop: `1px solid ${THEME.border}`,
        backdropFilter: "blur(28px) saturate(150%)",
        color: THEME.text,
      }}
    >
      <button
        type="button"
        data-plasma-kickoff-button
        title="Application Launcher (Alt+F1)"
        aria-label="Application Launcher"
        aria-expanded={isKickoffOpen}
        onClick={() => setKickoffOpen(!isKickoffOpen)}
        className={cn(
          "flex h-[40px] w-[44px] shrink-0 items-center justify-center rounded-md transition-colors duration-100",
          isKickoffOpen ? "bg-white/[0.12]" : "can-hover:hover:bg-white/[0.07]"
        )}
      >
        <LauncherMark size={26} />
      </button>

      <Pager />
      <div className="mx-1 h-6 w-px bg-white/10" />
      <TaskManager />

      <div className="flex shrink-0 items-center gap-0.5 pl-2">
        <TrayButton
          title={
            isImmersive
              ? "Leave immersive mode (or hold Esc)"
              : "Immersive mode: fullscreen, and the Meta (Windows) key works"
          }
          onClick={toggleImmersive}
          isActive={isImmersive}
        >
          {isImmersive ? <Shrink size={16} strokeWidth={1.75} /> : <Expand size={16} strokeWidth={1.75} />}
        </TrayButton>
        <TrayButton title="Keyboard shortcuts" onClick={() => setShortcutsOpen(true)}>
          <Keyboard size={16} strokeWidth={1.75} />
        </TrayButton>
        <TrayButton title="Volume">
          <Volume2 size={16} strokeWidth={1.75} />
        </TrayButton>
        <TrayButton title="Network: connected">
          <Wifi size={16} strokeWidth={1.75} />
        </TrayButton>

        <div className="flex min-w-[64px] flex-col items-center justify-center px-2 leading-tight">
          <span className="plasma-mono text-[13px] font-medium">
            {now ? now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "--:--"}
          </span>
          <span className="text-[11px] text-[#a1a9b1]">
            {now ? now.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}
          </span>
        </div>

        {/* Peek at Desktop */}
        <button
          type="button"
          title={isShowingDesktop ? "Stop peeking at desktop" : "Peek at desktop"}
          aria-label="Peek at desktop"
          aria-pressed={isShowingDesktop}
          onClick={toggleShowDesktop}
          className={cn(
            "ml-1 h-[44px] w-[10px] border-l border-white/10 transition-colors duration-100",
            isShowingDesktop ? "bg-[#3daee9]/30" : "can-hover:hover:bg-white/10"
          )}
        />
      </div>
    </footer>
  );
}
