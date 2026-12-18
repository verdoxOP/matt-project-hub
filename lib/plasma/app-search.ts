import { APPS } from "@/lib/app-config";
import { KDE_APP_NAMES } from "./plasma-config";

export type AppInfo = (typeof APPS)[number];

export function kdeName(app: AppInfo): string {
  return KDE_APP_NAMES[app.id] ?? app.name;
}

// Ranked like KRunner: name starts with the query, then a word in the name
// starts with it, then any match in the name, id or description.
export function searchApps(query: string, apps: readonly AppInfo[] = APPS): AppInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...apps];

  const scored = apps
    .map((app) => {
      const names = [kdeName(app), app.name].map((n) => n.toLowerCase());
      let score = -1;
      if (names.some((n) => n.startsWith(q))) score = 3;
      else if (names.some((n) => n.split(/[\s-]+/).some((word) => word.startsWith(q)))) score = 2;
      else if (names.some((n) => n.includes(q)) || app.id.includes(q)) score = 1;
      else if (app.description.toLowerCase().includes(q)) score = 0;
      return { app, score };
    })
    .filter(({ score }) => score >= 0);

  scored.sort((a, b) => b.score - a.score || kdeName(a.app).localeCompare(kdeName(b.app)));
  return scored.map(({ app }) => app);
}
