import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MattOSDemo } from "@/components/demos/mattos-demo";
import { DungeonDemo } from "@/components/demos/dungeon-demo";
import { PROJECTS, getProject } from "@/lib/projects";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
    openGraph: { title: project.title, description: project.summary },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const project = getProject((await params).slug);
  if (!project) notFound();

  const index = PROJECTS.findIndex((p) => p.slug === project.slug);
  const next = PROJECTS[(index + 1) % PROJECTS.length];

  return (
    <article className="mx-auto max-w-page px-6 sm:px-10">
      <header className="pb-12 pt-12 sm:pb-16 sm:pt-16">
        <Link href="/#work" className="text-[0.88rem] text-muted transition-colors hover:text-text">
          All work
        </Link>
        <h1 className="mt-6 text-[clamp(2.4rem,5.5vw,4rem)] font-bold leading-[1.03] tracking-[-0.035em]">
          {project.title}
        </h1>
        <p className="mt-5 max-w-prose text-[1.15rem] text-text/90">{project.summary}</p>

        <dl className="mt-10 grid gap-x-10 gap-y-5 border-t border-rule pt-6 text-[0.94rem] sm:grid-cols-[auto_auto_minmax(0,1fr)]">
          <div>
            <dt className="text-[0.82rem] text-muted">Year</dt>
            <dd className="mt-1">{project.year}</dd>
          </div>
          <div>
            <dt className="text-[0.82rem] text-muted">Context</dt>
            <dd className="mt-1">{project.context}</dd>
          </div>
          <div>
            <dt className="text-[0.82rem] text-muted">Stack</dt>
            <dd className="mt-1">{project.stack.join(", ")}</dd>
          </div>
        </dl>
      </header>

      {project.demo && (
        <section id="demo" className="scroll-mt-8 pb-16" aria-labelledby="demo-heading">
          <h2 id="demo-heading" className="mb-5 text-[1.35rem] font-semibold tracking-[-0.015em]">
            {project.demo === "mattos" ? "Boot it" : "Play it"}
          </h2>
          {project.demo === "mattos" ? <MattOSDemo /> : <DungeonDemo />}
        </section>
      )}

      <div className="grid grid-cols-1 gap-12 border-t border-rule py-14 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="overview-heading">
          <h2 id="overview-heading" className="text-[1.35rem] font-semibold tracking-[-0.015em]">
            Overview
          </h2>
          <div className="mt-5 max-w-prose space-y-4 text-text/90">
            {project.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section aria-labelledby="built-heading">
          <h2 id="built-heading" className="text-[1.35rem] font-semibold tracking-[-0.015em]">
            What I built
          </h2>
          <ul className="mt-5 max-w-prose border-t border-rule">
            {project.highlights.map((highlight) => (
              <li key={highlight} className="border-b border-rule py-3 text-text/90">
                {highlight}
              </li>
            ))}
          </ul>

          {(project.links.length > 0 || project.sourceNote) && (
            <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              {project.links.map((link) => (
                <a key={link.href} href={link.href} className="u-link">
                  {link.label}
                </a>
              ))}
              {project.sourceNote && <p className="text-[0.88rem] text-muted">{project.sourceNote}</p>}
            </div>
          )}
        </section>
      </div>

      <nav className="border-t border-rule py-10" aria-label="Next project">
        <Link href={`/projects/${next.slug}`} className="group inline-block">
          <span className="block text-[0.88rem] text-muted">Next project</span>
          <span className="mt-1 block text-[1.45rem] font-semibold tracking-[-0.015em] transition-colors group-hover:text-link">
            {next.title}
          </span>
        </Link>
      </nav>
    </article>
  );
}
