import Link from "next/link";
import { BootLog } from "@/components/boot-log";
import { WorkIndex } from "@/components/work-index";
import { FEATURED_PROJECTS, OTHER_PROJECTS, PROFILE } from "@/lib/projects";

const SKILLS: { area: string; items: string }[] = [
  { area: "Backend", items: "Java 21 and Spring Boot, REST and WebSockets, PostgreSQL, OAuth2" },
  { area: "Frontend", items: "TypeScript, React, Next.js, Tailwind CSS" },
  { area: "Systems", items: "Rust, C, x86_64, Tauri desktop apps" },
  { area: "Delivery", items: "Docker, GitHub Actions, SonarCloud, OWASP ZAP, Vercel, AWS" },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-page px-6 sm:px-10">
      {/* Hero */}
      <section className="grid grid-cols-1 items-center gap-12 py-16 sm:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <h1 className="max-w-[16ch] text-[clamp(2.5rem,6vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
            I build full-stack web apps, and my own operating system kernel.
          </h1>
          <p className="mt-7 max-w-prose text-[1.06rem] text-muted">
            I&apos;m {PROFILE.name}, a software engineering student ({PROFILE.programme}) at{" "}
            {PROFILE.school} in {PROFILE.city}. I&apos;m looking for a third-year internship starting in{" "}
            {PROFILE.internshipFrom}.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="#work"
              className="rounded-[3px] bg-text px-5 py-2.5 text-[0.94rem] font-semibold text-ink transition-colors hover:bg-white"
            >
              See my work
            </Link>
            <a href={PROFILE.githubUrl} className="u-link text-[0.94rem]">
              GitHub profile
            </a>
          </div>
        </div>
        <BootLog />
      </section>

      {/* Work */}
      <section id="work" className="scroll-mt-8 border-t border-rule py-16 sm:py-20">
        <h2 className="text-[1.9rem] font-bold tracking-[-0.025em]">Selected work</h2>
        <p className="mt-3 max-w-prose text-muted">
          Two of these run right here in the browser: the kernel and the game.
        </p>
        <div className="mt-10">
          <WorkIndex projects={FEATURED_PROJECTS} />
        </div>

        <h3 className="mt-16 text-[1.2rem] font-semibold tracking-[-0.015em]">More projects</h3>
        <div className="mt-5">
          <WorkIndex projects={OTHER_PROJECTS} size="small" />
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-8 border-t border-rule py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <h2 className="text-[1.9rem] font-bold tracking-[-0.025em]">About</h2>
            <div className="mt-6 max-w-prose space-y-4 text-text/90">
              <p>
                At school I build web applications the way teams ship them: a Spring Boot or Next.js
                codebase, a CI pipeline with quality and security checks, and the documentation to go
                with it.
              </p>
              <p>
                Outside of web work I go further down the stack. I learned Rust by writing a dungeon
                generator, and now I&apos;m writing mattOS, a kernel in Rust and C, to understand what
                actually happens between the hardware and a program.
              </p>
            </div>
          </div>

          <dl className="self-start border-t border-rule">
            <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-rule py-4">
              <dt className="text-muted">Education</dt>
              <dd>
                {PROFILE.programme}, {PROFILE.school}, {PROFILE.city}
                <span className="block text-[0.88rem] text-muted">{PROFILE.startedStudying} to now</span>
              </dd>
            </div>
            {SKILLS.map((skill) => (
              <div key={skill.area} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-rule py-4">
                <dt className="text-muted">{skill.area}</dt>
                <dd>{skill.items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-8 border-t border-rule py-16 sm:py-24">
        <h2 className="max-w-[20ch] text-[clamp(1.9rem,4vw,2.8rem)] font-bold leading-[1.08] tracking-[-0.03em]">
          Looking for an intern from {PROFILE.internshipFrom}?
        </h2>
        <p className="mt-5 max-w-prose text-muted">
          I&apos;d like to work on software where correctness and performance matter, from backends to
          systems and embedded code. The best way to reach me is through GitHub.
        </p>
        <div className="mt-8">
          <a
            href={PROFILE.githubUrl}
            className="rounded-[3px] bg-text px-5 py-2.5 text-[0.94rem] font-semibold text-ink transition-colors hover:bg-white"
          >
            github.com/{PROFILE.githubHandle}
          </a>
        </div>
      </section>
    </div>
  );
}
