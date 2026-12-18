import { PROFILE } from "@/lib/projects";

export function SiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex max-w-page flex-col gap-2 px-6 py-8 text-[0.82rem] text-muted sm:flex-row sm:justify-between sm:px-10">
        <p>© {new Date().getFullYear()} {PROFILE.name}</p>
        <p>
          Built with Next.js.{" "}
          <a href={`${PROFILE.githubUrl}/matt-project-hub`} className="u-link">
            Source of this site
          </a>
        </p>
      </div>
    </footer>
  );
}
