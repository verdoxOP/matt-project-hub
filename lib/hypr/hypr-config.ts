// Mirrors the parts of hyprland.conf that matter for the web shell.
// Look: near-black, hairline borders, one muted red accent.

export const THEME = {
  bg: "#0a0a0b",
  surface: "rgba(14, 14, 16, 0.82)",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.16)",
  text: "#ededed",
  textMuted: "#8b8b90",
  textFaint: "#55555a",
  accent: "#e5484d",
} as const;

export const HYPR_CONFIG = {
  general: {
    gapsIn: 6,
    gapsOut: 14,
    borderSize: 2,
    // col.active_border = rgba(ffffff8c) rgba(e5484dcc) 45deg
    activeBorder: "linear-gradient(45deg, rgba(255, 255, 255, 0.55), rgba(229, 72, 77, 0.8))",
    inactiveBorder: "rgba(255, 255, 255, 0.08)",
  },
  decoration: {
    rounding: 10,
  },
  workspaces: {
    count: 9,
    // workspaces always shown in the bar, like waybar's persistent-workspaces
    persistent: 5,
  },
  bar: {
    height: 36,
  },
  animation: {
    durationMs: 300,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  monitor: {
    name: "WEB-1",
    description: "Browser viewport",
  },
  // windows rendered by their own components (document apps): they float and are pinned
  nativeFloatingApps: ["textedit", "preview"],
  // Super is captured by the host OS, so the web shell uses Alt as $mainMod.
  // In immersive mode (fullscreen + keyboard lock) Super works as well.
  modKey: "Alt" as const,
  terminalAppId: "iterm",
  fileManagerAppId: "finder",
} as const;

export type HyprBind = {
  keys: string[];
  description: string;
};

// Shown in the hotkey overlay (Mod+Shift+/)
export const HYPR_BINDS: HyprBind[] = [
  { keys: ["Mod", "R"], description: "App launcher" },
  { keys: ["Mod", "Q"], description: "Terminal" },
  { keys: ["Mod", "E"], description: "File manager" },
  { keys: ["Mod", "C"], description: "Close window" },
  { keys: ["Mod", "V"], description: "Toggle floating" },
  { keys: ["Mod", "F"], description: "Fullscreen" },
  { keys: ["Mod", "T"], description: "Toggle split" },
  { keys: ["Mod", "H J K L"], description: "Move focus" },
  { keys: ["Mod", "Shift", "H J K L"], description: "Swap window" },
  { keys: ["Mod", "1 – 9"], description: "Go to workspace" },
  { keys: ["Mod", "Shift", "1 – 9"], description: "Move to workspace" },
  { keys: ["Mod", "`"], description: "Cycle windows" },
  { keys: ["Mod", "Drag"], description: "Move floating window" },
  { keys: ["Mod", "Shift", "/"], description: "Show hotkeys" },
];
