# AGENTS.md

kde plasma (breeze dark) desktop environment on the web, forked from a macos one. next.js, react, tailwind, supabase.

this file captures the patterns and conventions that matter most when working in this codebase. it should grow as new patterns emerge and stay trimmed as old ones become obvious.

## how to work in this repo

1. read `docs/design-system.md` before touching any UI — it defines colors, tokens, sidebar patterns, and has a checklist for new apps
2. run `npm run check` after making changes — it runs lint, Node tests, typecheck, and the production build

## key files

| path | purpose |
|------|---------|
| `lib/app-config.ts` | app registry (all apps defined here) |
| `lib/window-context.tsx` | window state machine (open/close/focus/minimize/drag/resize) |
| `lib/sidebar-persistence.ts` | view state persistence + `clearAppState()` |
| `docs/design-system.md` | UI conventions and desktop z-index layer guide |
| `components/desktop/` | desktop composition (`desktop.tsx`), notification center, lock/boot overlays |
| `components/plasma/` | plasma shell: panel, kickoff, krunner, breeze window decoration, desktop icons |
| `lib/plasma/` | plasma context (virtual desktops, shortcuts, immersive mode), config, geometry, app search |
| `lib/hypr/hypr-ipc.ts` | hyprctl-shaped window state the shell publishes for the hyprland inspector and cyberpet |
| `components/apps/` | all app implementations |

## living docs

read before building, update when you ship:

| file | update when |
|------|-------------|
| `AGENTS.md` | new patterns or conventions emerge |
| `docs/design-system.md` | new UI components or design tokens added |
| `docs/document-apps.md` | TextEdit/Preview launch behavior or empty-state UX changes |
| `docs/weather-scenes.md` | weather scene architecture, shared renderer behavior, or effect tuning changes |
| `README.md` | new apps added or architecture changes |

## conventions

- **state persistence**: sessionStorage for per-tab view/runtime state and the complete desktop window layout; localStorage for durable user content, preferences, and anonymous identity. window close clears app view state via `clearAppState()` automatically
- **window management**: `useWindowManager()` for operations, `useWindowFocus()` for focus state, `usePlasma()` for shell state (virtual desktops, taskbar, launcher popups). apps never draw their own window buttons in the shell: `PlasmaWindow` draws the breeze title bar
- **keyboard shortcuts**: the browser can't have the windows key outside immersive mode (fullscreen + keyboard lock), so every meta bind needs an alt twin. a lone alt keydown is swallowed so windows doesn't focus the browser menu
- **desktop vs mobile**: use `isMobileView` / `isDesktop` prop, never raw viewport queries
- **hover states**: gate hover-only styles with Tailwind's `can-hover:` variant so touch devices never get sticky hover treatments
- **menu system**: menus are mutually exclusive via `openMenu` state in `menu-bar.tsx`. panel-style menus follow the `status-menus.tsx` pattern. use `useClickOutside()` for dismissal
- **app discoverability + availability**: define Dock, Finder, and mobile support policy in `lib/app-config.ts` (`showOnDockByDefault`, `showInFinderApplications`, and required `mobile.supported`). unsupported mobile apps use Notes as both their shell fallback and direct-route redirect, are hidden from Finder Applications on mobile, guard root plus catch-all routes with `redirectIfUnsupportedOnMobile()`, and do not retain mobile-only presenters or prop branches. avoid hardcoded app-id allow/deny lists in app components
- **finder + document apps**: Finder is multi-window on desktop. keep per-window Finder browsing state inside the Finder window/app pair, and keep TextEdit/Preview launch roots aligned with `components/desktop/desktop.tsx`, route files, and `docs/document-apps.md`
- **weather scenes**: weather visuals are shared between the weather app and notification center. use `components/apps/weather/weather-scene-effects.tsx` for scene rendering and `lib/weather.ts` for palettes/effect selection instead of duplicating scene markup
