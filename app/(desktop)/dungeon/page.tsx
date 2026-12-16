import { AppShellPage } from "@/lib/desktop/app-shell-page";
import { redirectIfUnsupportedOnMobile } from "@/lib/desktop/route-guards";

export default async function DungeonPage() {
  await redirectIfUnsupportedOnMobile("dungeon");

  return <AppShellPage appId="dungeon" />;
}
