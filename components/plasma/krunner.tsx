"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AppWindow, Search } from "lucide-react";
import { getAppById } from "@/lib/app-config";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { THEME } from "@/lib/plasma/plasma-config";
import { kdeName, searchApps } from "@/lib/plasma/app-search";
import { cn } from "@/lib/utils";
import "./plasma.css";

type Match =
  | { kind: "window"; key: string; windowId: string; label: string; icon?: string }
  | { kind: "app"; key: string; appId: string; label: string; detail: string; icon: string };

// KRunner: one search bar at the top of the screen. Apps, plus open windows to switch to.
export function KRunner() {
  const { isKRunnerOpen, setKRunnerOpen, launchApp, tasks, focusWindowById } = usePlasma();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isKRunnerOpen) return;
    setQuery("");
    setSelectedIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());
    const onPointerDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setKRunnerOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => window.removeEventListener("pointerdown", onPointerDown, { capture: true });
  }, [isKRunnerOpen, setKRunnerOpen]);

  const matches = useMemo<Match[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const windows: Match[] = tasks
      .filter((task) => task.title.toLowerCase().includes(q))
      .map((task) => ({
        kind: "window",
        key: `window-${task.windowId}`,
        windowId: task.windowId,
        label: task.title,
        icon: getAppById(task.appId)?.icon,
      }));
    const apps: Match[] = searchApps(q).map((app) => ({
      kind: "app",
      key: `app-${app.id}`,
      appId: app.id,
      label: kdeName(app),
      detail: app.description,
      icon: app.icon,
    }));
    return [...windows, ...apps].slice(0, 8);
  }, [query, tasks]);

  useEffect(() => setSelectedIndex(0), [query]);

  if (!isKRunnerOpen) return null;

  const run = (match: Match) => {
    setKRunnerOpen(false);
    if (match.kind === "window") focusWindowById(match.windowId);
    else launchApp(match.appId);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setKRunnerOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(matches.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const match = matches[selectedIndex];
      if (match) run(match);
    }
  };

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-label="KRunner"
      className="plasma-ui plasma-runner-enter fixed left-1/2 top-0 z-[9200] w-[min(640px,calc(100vw-16px))] -translate-x-1/2 overflow-hidden rounded-b-lg"
      style={{
        backgroundColor: THEME.surface,
        border: `1px solid ${THEME.borderStrong}`,
        borderTop: "none",
        boxShadow: "0 24px 64px -12px rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(28px) saturate(150%)",
        color: THEME.text,
      }}
    >
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Search size={16} strokeWidth={1.75} className="text-[#a1a9b1]" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="Search apps and windows…"
          aria-label="KRunner search"
          className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#6e7680]"
        />
      </div>

      {matches.length > 0 && (
        <ul className="border-t border-white/[0.08] p-1.5">
          {matches.map((match, index) => (
            <li key={match.key}>
              <button
                type="button"
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => run(match)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left",
                  index === selectedIndex ? "bg-[#3daee9]/25" : "can-hover:hover:bg-white/[0.06]"
                )}
              >
                {match.icon ? (
                  <Image src={match.icon} alt="" width={24} height={24} className="shrink-0" />
                ) : (
                  <AppWindow size={20} className="shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate text-[13px]">{match.label}</span>
                <span className="shrink-0 text-[11px] text-[#a1a9b1]">
                  {match.kind === "window" ? "Switch to window" : match.detail}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && matches.length === 0 && (
        <p className="border-t border-white/[0.08] px-4 py-3 text-[13px] text-[#a1a9b1]">No matches</p>
      )}
    </div>
  );
}
