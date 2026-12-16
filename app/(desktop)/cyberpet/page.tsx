import { AppShellPage } from "@/lib/desktop/app-shell-page";
import { redirectIfUnsupportedOnMobile } from "@/lib/desktop/route-guards";

export default async function CyberPetPage() {
  await redirectIfUnsupportedOnMobile("cyberpet");

  return <AppShellPage appId="cyberpet" />;
}
