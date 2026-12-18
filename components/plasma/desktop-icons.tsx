"use client";

import { useState } from "react";
import Image from "next/image";
import { getAppById } from "@/lib/app-config";
import { usePlasma } from "@/lib/plasma/plasma-context";
import { DESKTOP_ICON_APP_IDS } from "@/lib/plasma/plasma-config";
import { cn } from "@/lib/utils";
import "./plasma.css";

// Folder View: click selects, double-click (or Enter) opens
export function DesktopIcons() {
  const { launchApp, displayName } = usePlasma();
  const [selected, setSelected] = useState<string | null>(null);

  const apps = DESKTOP_ICON_APP_IDS.map((id) => getAppById(id)).filter(
    (app): app is NonNullable<typeof app> => Boolean(app)
  );

  return (
    <ul
      className="plasma-ui absolute left-2 top-2 z-[1] grid auto-rows-max gap-1"
      aria-label="Desktop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setSelected(null);
      }}
    >
      {apps.map((app) => {
        const isSelected = selected === app.id;
        return (
          <li key={app.id}>
            <button
              type="button"
              onClick={() => setSelected(app.id)}
              onDoubleClick={() => launchApp(app.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") launchApp(app.id);
              }}
              onBlur={() => setSelected((current) => (current === app.id ? null : current))}
              className={cn(
                "flex w-[84px] flex-col items-center gap-1 rounded-md border px-1 py-2 text-center outline-none transition-colors duration-100",
                isSelected
                  ? "border-[#3daee9]/70 bg-[#3daee9]/30"
                  : "border-transparent can-hover:hover:bg-white/10"
              )}
            >
              <Image src={app.icon} alt="" width={44} height={44} draggable={false} />
              <span
                className="line-clamp-2 text-[12px] leading-tight text-white"
                style={{ textShadow: "0 1px 3px rgba(0, 0, 0, 0.9)" }}
              >
                {displayName(app.id)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
