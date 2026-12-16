import { AppShellPage } from "@/lib/desktop/app-shell-page";
import { redirectIfUnsupportedOnMobile } from "@/lib/desktop/route-guards";

export default async function HyprlandInspectorPage() {
  await redirectIfUnsupportedOnMobile("hyprland-inspector");

  return <AppShellPage appId="hyprland-inspector" />;
}
