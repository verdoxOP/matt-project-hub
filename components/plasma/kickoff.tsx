"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Grid3x3, Lock, Moon, Power, RotateCcw, Search, Star, Wrench, FolderGit2 } from "lucide-react";
import { APPS, getAppById } from "@/lib/app-config";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { FAVORITE_APP_IDS, PLASMA_CONFIG, PROJECT_APP_IDS, THEME } from "@/lib/plasma/plasma-config";
import { kdeName, searchApps, type AppInfo } from "@/lib/plasma/app-search";
import { cn } from "@/lib/utils";
import "./plasma.css";

type Category = "favorites" | "projects" | "utilities" | "all";

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode }[] = [
  { id: "favorites", label: "Favorites", icon: <Star size={16} strokeWidth={1.75} /> },
  { id: "projects", label: "Projects", icon: <FolderGit2 size={16} strokeWidth={1.75} /> },
  { id: "utilities", label: "Utilities", icon: <Wrench size={16} strokeWidth={1.75} /> },
  { id: "all", label: "All Applications", icon: <Grid3x3 size={16} strokeWidth={1.75} /> },
];

function appsFor(category: Category): AppInfo[] {
  const byIds = (ids: readonly string[]) =>
    ids.map((id) => getAppById(id)).filter((app): app is AppInfo => Boolean(app));
  switch (category) {
    case "favorites":
      return byIds(FAVORITE_APP_IDS);
    case "projects":
      return byIds(PROJECT_APP_IDS);
    case "utilities":
      return APPS.filter((app) => !(PROJECT_APP_IDS as readonly string[]).includes(app.id));
    case "all":
      return [...APPS].sort((a, b) => kdeName(a).localeCompare(kdeName(b)));
  }
}

interface KickoffProps {
  onLock: () => void;
  onSleep: () => void;
  onRestart: () => void;
  onShutdown: () => void;
}

function PowerButton({
  label,
  icon,
  onClick,
  showLabel = true,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  showLabel?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-[#fcfcfc] transition-colors duration-100 can-hover:hover:bg-white/10"
    >
      {icon}
      {showLabel && <span>{label}</span>}
    </button>
  );
}

export function Kickoff({ onLock, onSleep, onRestart, onShutdown }: KickoffProps) {
  const { isKickoffOpen, setKickoffOpen, launchApp } = usePlasma();
  const [category, setCategory] = useState<Category>("favorites");
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isKickoffOpen) return;
    setQuery("");
    setCategory("favorites");
    setSelectedIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());

    // close on a click outside (the panel button toggles on its own)
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (popupRef.current?.contains(target) || target?.closest("[data-plasma-kickoff-button]")) return;
      setKickoffOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => window.removeEventListener("pointerdown", onPointerDown, { capture: true });
  }, [isKickoffOpen, setKickoffOpen]);

  const isSearching = query.trim().length > 0;
  const results = useMemo(() => (isSearching ? searchApps(query) : appsFor(category)), [isSearching, query, category]);

  useEffect(() => setSelectedIndex(0), [query, category]);

  if (!isKickoffOpen) return null;

  const power = (action: () => void) => () => {
    setKickoffOpen(false);
    action();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (query) setQuery("");
      else setKickoffOpen(false);
    } else if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const app = results[selectedIndex];
      if (app) launchApp(app.id);
    }
  };

  const showGrid = !isSearching && category === "favorites";

  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-label="Application Launcher"
      className="plasma-ui plasma-popup-enter fixed left-1 z-[9100] flex h-[min(540px,calc(100vh-60px))] w-[min(660px,calc(100vw-8px))] flex-col overflow-hidden rounded-lg"
      style={{
        bottom: PLASMA_CONFIG.panel.height + 4,
        backgroundColor: THEME.surface,
        border: `1px solid ${THEME.borderStrong}`,
        boxShadow: "0 24px 64px -12px rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(28px) saturate(150%)",
        color: THEME.text,
      }}
    >
      {/* header: user + search */}
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
        <Image src="/avatar.png" alt="" width={32} height={32} className="rounded-full" />
        <span className="w-[150px] truncate text-[14px] font-medium">Matt Nabbe</span>
        <label className="flex flex-1 items-center gap-2 rounded-md border border-white/10 bg-black/25 px-2.5 py-1.5 focus-within:border-[#3daee9]">
          <Search size={14} strokeWidth={1.75} className="text-[#a1a9b1]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="Search…"
            aria-label="Search applications"
            className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6e7680]"
          />
        </label>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* categories */}
        {!isSearching && (
          <ul className="w-[190px] shrink-0 border-r border-white/[0.08] p-2">
            {CATEGORIES.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => setCategory(item.id)}
                  onClick={() => setCategory(item.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors duration-100",
                    category === item.id ? "bg-[#3daee9]/25 text-white" : "text-[#fcfcfc] can-hover:hover:bg-white/[0.07]"
                  )}
                >
                  <span className="text-[#a1a9b1]">{item.icon}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* apps */}
        <div className="plasma-scroll min-w-0 flex-1 overflow-y-auto p-2">
          {showGrid ? (
            <ul className="grid grid-cols-4 gap-1">
              {results.map((app, index) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => launchApp(app.id)}
                    className={cn(
                      "flex w-full flex-col items-center gap-1.5 rounded-md px-1 py-3 text-center transition-colors duration-100",
                      index === selectedIndex ? "bg-white/[0.09]" : "can-hover:hover:bg-white/[0.06]"
                    )}
                  >
                    <Image src={app.icon} alt="" width={44} height={44} draggable={false} />
                    <span className="w-full truncate text-[12px]">{kdeName(app)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul>
              {results.map((app, index) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => launchApp(app.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left transition-colors duration-100",
                      index === selectedIndex ? "bg-white/[0.09]" : "can-hover:hover:bg-white/[0.06]"
                    )}
                  >
                    <Image src={app.icon} alt="" width={28} height={28} draggable={false} className="shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px]">{kdeName(app)}</span>
                      <span className="block truncate text-[11px] text-[#a1a9b1]">{app.description}</span>
                    </span>
                  </button>
                </li>
              ))}
              {results.length === 0 && (
                <li className="px-3 py-10 text-center text-[13px] text-[#a1a9b1]">No matches</li>
              )}
            </ul>
          )}
        </div>
      </div>

      {/* footer: session actions */}
      <div className="flex items-center justify-end gap-1 border-t border-white/[0.08] px-3 py-1.5">
        <PowerButton label="Lock" icon={<Lock size={15} strokeWidth={1.75} />} onClick={power(onLock)} showLabel={false} />
        <PowerButton label="Sleep" icon={<Moon size={15} strokeWidth={1.75} />} onClick={power(onSleep)} />
        <PowerButton label="Restart" icon={<RotateCcw size={15} strokeWidth={1.75} />} onClick={power(onRestart)} />
        <PowerButton label="Shut Down" icon={<Power size={15} strokeWidth={1.75} />} onClick={power(onShutdown)} />
      </div>
    </div>
  );
}
