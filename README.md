# matt-project-hub

My portfolio: [matt-project-hub.vercel.app](https://matt-project-hub.vercel.app)

A small, static Next.js site with a page per project. Two projects run live in the browser:

- **mattOS**, my x86_64 kernel in Rust and C, boots inside QEMU compiled to WebAssembly (`public/qemu`, driven by `lib/mattos/mattos-vm.ts`).
- **The procedural dungeon game** runs as a Godot web export (`public/dungeon`).

Both only download when a visitor presses the button on the project page.

## Structure

| path | purpose |
|------|---------|
| `lib/projects.ts` | all project content: index rows, project pages, the hero boot log |
| `app/page.tsx` | home: intro, work index, about, contact |
| `app/projects/[slug]/page.tsx` | project pages, statically generated |
| `components/demos/` | the mattOS and dungeon demos |
| `app/globals.css` | design tokens (colours, fonts) |
| `next.config.mjs` | cross-origin isolation headers (QEMU needs SharedArrayBuffer) and redirects from the old site |

## Adding a project

Add an entry to `PROJECTS` in `lib/projects.ts`. `featured: true` puts it under Selected work; everything else goes under More projects. Its page appears at `/projects/<slug>` automatically.

## Development

```bash
npm ci
npm run dev     # http://localhost:3000
npm run check   # lint, tests, typecheck and production build
```

No environment variables are needed. Deploys to Vercel from `main`.

## License

[MIT](LICENSE.md). The repository started as a fork of [alanagoyal/alanagoyal](https://github.com/alanagoyal/alanagoyal); its original copyright notice is kept in the license.
