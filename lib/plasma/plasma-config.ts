// The web shell's take on a KDE Plasma 6 session with the Breeze Dark theme.

export const THEME = {
  // Breeze Dark palette
  window: "#202326",
  view: "#141618",
  header: "#2a2e32",
  headerInactive: "#202326",
  panel: "rgba(32, 35, 38, 0.86)",
  surface: "rgba(32, 35, 38, 0.96)",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.16)",
  text: "#fcfcfc",
  textMuted: "#a1a9b1",
  textFaint: "#6e7680",
  accent: "#3daee9",
  accentSoft: "rgba(61, 174, 233, 0.22)",
  danger: "#da4453",
} as const;

export const PLASMA_CONFIG = {
  panel: {
    height: 44,
  },
  window: {
    titleBarHeight: 30,
    radius: 8,
    minWidth: 360,
    minHeight: 240,
    // pixels from a screen edge where a dragged window snaps (quick tile)
    snapThreshold: 6,
  },
  virtualDesktops: 4,
  // windows rendered by their own components (document apps) keep their own frame
  selfDecoratedApps: ["textedit", "preview"],
  terminalAppId: "iterm",
  fileManagerAppId: "finder",
} as const;

// Shown in the panel, Kickoff and KRunner. App ids stay the same everywhere else.
export const KDE_APP_NAMES: Record<string, string> = {
  finder: "Dolphin",
  iterm: "Konsole",
  textedit: "KWrite",
  preview: "Gwenview",
  settings: "System Settings",
  calendar: "Calendar",
};

export const PROJECT_APP_IDS = ["mattos", "dungeon", "hyprland-inspector", "cyberpet"] as const;

export const FAVORITE_APP_IDS = [
  "mattos",
  "dungeon",
  "iterm",
  "finder",
  "notes",
  "messages",
  "music",
  "hyprland-inspector",
] as const;

// Shown on the desktop (Folder View), top-left, in this order
export const DESKTOP_ICON_APP_IDS = ["finder", "mattos", "dungeon", "iterm", "notes"] as const;

export interface ShortcutInfo {
  keys: string[];
  description: string;
  immersiveOnly?: boolean;
}

// KDE's default bindings where the browser lets us have them. Meta (the Windows
// key) only reaches the page in immersive mode, so every Meta bind has an Alt twin.
export const SHORTCUTS: ShortcutInfo[] = [
  { keys: ["Alt", "F1"], description: "Application launcher" },
  { keys: ["Alt", "F2"], description: "KRunner (search)" },
  { keys: ["Alt", "`"], description: "Switch windows" },
  { keys: ["Ctrl", "F1 – F4"], description: "Go to desktop 1–4" },
  { keys: ["Meta"], description: "Application launcher", immersiveOnly: true },
  { keys: ["Meta", "↑ ← →"], description: "Maximize / tile left / tile right", immersiveOnly: true },
  { keys: ["Meta", "↓"], description: "Minimize", immersiveOnly: true },
  { keys: ["Meta", "D"], description: "Show desktop", immersiveOnly: true },
  { keys: ["Meta", "Tab"], description: "Switch windows", immersiveOnly: true },
];
