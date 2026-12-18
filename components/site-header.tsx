import Link from "next/link";
import { PROFILE } from "@/lib/projects";

const NAV = [
  { label: "Work", href: "/#work" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Link href="/" className="whitespace-nowrap text-[0.94rem] font-semibold tracking-[-0.01em] text-text">
          {PROFILE.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-4 text-[0.88rem] text-muted sm:gap-7">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-text">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={PROFILE.githubUrl} className="transition-colors hover:text-text">
                GitHub
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
