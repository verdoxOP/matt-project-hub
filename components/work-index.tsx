import Link from "next/link";
import type { Project } from "@/lib/projects";
import { cn } from "@/lib/utils";

// The work index: full-width rows, not cards. Columns line up across rows so
// the list scans like a table of contents.
export function WorkIndex({ projects, size = "large" }: { projects: Project[]; size?: "large" | "small" }) {
  return (
    <ul className="border-t border-rule">
      {projects.map((project) => (
        <li key={project.slug} className="border-b border-rule">
          <Link
            href={`/projects/${project.slug}`}
            className={cn(
              "group grid grid-cols-1 gap-x-8 gap-y-1.5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_7rem]",
              size === "large" ? "py-7" : "py-5"
            )}
          >
            <span
              className={cn(
                "font-semibold tracking-[-0.015em] text-text transition-colors group-hover:text-link",
                size === "large" ? "text-[1.45rem] leading-tight" : "text-[1.08rem]"
              )}
            >
              {project.title}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-text/90", size === "large" ? "text-[1rem]" : "text-[0.94rem]")}>
                {project.summary}
              </span>
              <span className="mt-1.5 block text-[0.82rem] text-muted">{project.stack.join(", ")}</span>
            </span>
            <span className="flex items-baseline gap-3 text-[0.82rem] text-muted md:flex-col md:items-end md:gap-1">
              <span>{project.year}</span>
              {project.demo && (
                <span className="inline-flex items-center gap-1.5 text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
                  Live demo
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
