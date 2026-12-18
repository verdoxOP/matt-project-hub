# AGENTS.md

matt nabbe's portfolio. a small static next.js site (app router, tailwind) with a page per project and two live demos.

## how to work in this repo

- run `npm run check` after changes: lint, node tests, typecheck and the production build
- content lives in `lib/projects.ts`. pages read from it, so never hardcode project facts in components
- only state facts about matt's projects that he confirmed. private repos (mattOS, dualboard, termfolio) get a `sourceNote`, never a link

## design

- tokens are css variables in `app/globals.css` (`--ink`, `--surface`, `--rule`, `--text`, `--muted`, `--link`, `--ok`), named in `tailwind.config.ts`
- one typeface for everything (schibsted grotesk); monospace (jetbrains mono) only for real terminal output: the hero boot log and the mattOS terminal
- layout is rules and rows, not cards. no all-caps labels, no numbered markers, no decorative motion. the hero boot log is the only animation and respects reduced motion
- in-text links use the `.u-link` class. `text-link` is tailwind's colour utility for `--link`, not an underline

## demos

- `components/demos/mattos-demo.tsx` drives `lib/mattos/mattos-vm.ts` (qemu wasm + xterm.js + xterm-pty). it needs the coop/coep headers in `next.config.mjs`; don't remove them
- `components/demos/dungeon-demo.tsx` loads `public/dungeon/index.html` (godot web export) in an iframe
- both load only after a click: each is ~40 mb
