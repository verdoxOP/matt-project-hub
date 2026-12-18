# mattOS — matt nabbe's web desktop

a kde plasma desktop that runs in the browser and hosts my projects. instead of a list of links, every project is an app you can open, move around and actually use.

i'm matt nabbe ([verdoxOP](https://github.com/verdoxOP)), an hbo-ict student at fontys university of applied sciences in the netherlands. i mostly build full-stack apps with java spring boot, next.js, react, postgresql, docker and github actions, and i'm learning c and rust for systems and embedded work.

## projects on the desktop

- **mattOS** — my hobby x86_64 kernel in rust + c, booted in the browser through qemu compiled to wasm
- **Dungeon Crawler** — procedural dungeon generator in rust feeding a godot roguelike (school duo project)
- **Hyprland Inspector** — tauri (rust + typescript) debugger for the hyprland compositor
- **CyberPet** — tauri desktop pet for hyprland
- **CyberArch** — my hyprland rice, built with ags
- **termfolio** — ssh-accessible terminal portfolio

alongside those, the desktop keeps the apps from the original project: notes, messages, finder, a terminal, textedit, preview, music, photos, calendar, weather, games and settings. the terminal and finder list my public github repos under `~/Projects`.

open the application launcher in the bottom-left corner, or press `alt+f1`. `alt+f2` opens krunner, and dragging a window to a screen edge tiles it. the tray has an immersive mode that goes fullscreen so the windows key works too.

## stack

next.js (app router), react, typescript, tailwind and supabase.

| path | purpose |
|------|---------|
| `lib/app-config.ts` | app registry |
| `lib/window-context.tsx` | window state (open, close, focus, minimize, drag, resize) |
| `components/desktop/` | desktop shell (dock, top bar, windows, notification center) |
| `components/apps/` | app implementations |
| `docs/design-system.md` | ui conventions |

## setup

1. clone this repository
2. create a [supabase](https://supabase.com) project and apply the migrations in `supabase/migrations/` (`supabase db push`, or paste them into the sql editor)
3. copy `.env.example` to `.env.local` and fill in the values:

```
# supabase (required for notes and photos)
NEXT_PUBLIC_SUPABASE_URL="<your-supabase-url>"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<your-anon-key>"
SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"

# braintrust (required for messages ai)
BRAINTRUST_API_KEY="<your-braintrust-api-key>"

# photos upload
PHOTOS_UPLOAD_API_KEY="<generate-random-key>"

# site config (optional)
NEXT_PUBLIC_SITE_URL="https://yourdomain.com"
REVALIDATE_TOKEN="<your-revalidate-token>"
```

4. install and run:

```bash
npm ci
npm run dev
```

open [http://localhost:3000](http://localhost:3000). before pushing, run `npm run check` (lint, tests, typecheck and production build).

## credits

forked from [alanagoyal/alanagoyal](https://github.com/alanagoyal/alanagoyal) (MIT). the desktop shell and most of the built-in apps come from that project.

## license

[mit](LICENSE.md). the original copyright notice is kept as the license requires.
