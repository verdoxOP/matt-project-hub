import { AppShellPage } from "@/lib/desktop/app-shell-page";
import { redirectIfUnsupportedOnMobile } from "@/lib/desktop/route-guards";

export default async function MattOSPage() {
  await redirectIfUnsupportedOnMobile("mattos");

  return <AppShellPage appId="mattos" />;
}
