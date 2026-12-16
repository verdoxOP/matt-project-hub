"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Search } from "lucide-react";
import { APPS } from "@/lib/app-config";
import { useHypr } from "@/lib/hypr/hypr-context";
import { THEME } from "@/lib/hypr/hypr-config";
import { shellFontVars } from "@/lib/hypr/shell-fonts";
import { cn } from "@/lib/utils";
import "./shell.css";

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="shell-mono rounded border border-white/10 bg-white/[0.04] px-1.5 py-px text-[10px] text-[#8b8b90]">
      {children}
    </kbd>
  );
}

// fuzzel-style launcher: type to filter, arrows/Tab to move, Enter to launch, Esc to close
export function Launcher() {
  const { isLauncherOpen, setLauncherOpen, launchApp } = useHypr();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return APPS;
    }
    return APPS.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.id.includes(q) ||
        app.description.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (isLauncherOpen) {
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isLauncherOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isLauncherOpen) {
    return null;
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setLauncherOpen(false);
    } else if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      launchApp(results[selectedIndex].id);
    }
  };

  return (
    <div
      className={cn(shellFontVars, "shell-ui fixed inset-0 z-[9500] flex items-start justify-center pt-[18vh]")}
      style={{ backgroundColor: "rgba(0, 0, 0, 0.4)" }}
      onMouseDown={() => setLauncherOpen(false)}
    >
      <div
        className="shell-enter w-[560px] overflow-hidden rounded-xl"
        style={{
          backgroundColor: THEME.surface,
          border: `1px solid ${THEME.borderStrong}`,
          boxShadow: "0 32px 80px -16px rgba(0, 0, 0, 0.8)",
          backdropFilter: "blur(24px) saturate(140%)",
          color: THEME.text,
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5">
          <Search size={16} strokeWidth={1.75} className="text-[#8b8b90]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#55555a]"
            placeholder="Search apps…"
          />
        </div>

        <ul className="max-h-[340px] overflow-y-auto p-1.5">
          {results.map((app, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li key={app.id}>
                <button
                  type="button"
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => launchApp(app.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-[14px]",
                    isSelected && "bg-white/[0.07]"
                  )}
                >
                  <Image src={app.icon} alt="" width={22} height={22} className="shrink-0" />
                  <span className="flex-1">{app.name}</span>
                  <span className="truncate text-[12px] text-[#8b8b90]">{app.description}</span>
                </button>
              </li>
            );
          })}
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-[13px] text-[#8b8b90]">No results</li>
          )}
        </ul>

        <div className="flex items-center justify-end gap-4 border-t border-white/[0.06] px-4 py-2 text-[11px] text-[#8b8b90]">
          <span className="flex items-center gap-1.5">
            Open <Kbd>↵</Kbd>
          </span>
          <span className="flex items-center gap-1.5">
            Close <Kbd>esc</Kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
