import Link from "next/link";
import { MATTOS_BOOT_LOG } from "@/lib/projects";

const LINE_DELAY_MS = 110;
const START_DELAY_MS = 250;

// The hero's one moving part: mattOS's real boot output, printed line by
// line the way the kernel prints it. Pure CSS (animation-delay), so it runs
// without JavaScript and shows everything at once for reduced motion.
export function BootLog() {
  const promptDelay = START_DELAY_MS + MATTOS_BOOT_LOG.length * LINE_DELAY_MS;

  return (
    <figure className="w-full">
      <div className="overflow-hidden rounded-md border border-rule bg-surface shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between border-b border-rule px-4 py-2.5 text-[0.78rem] text-muted">
          <span>mattOS</span>
          <span>x86_64</span>
        </div>
        <pre
          className="overflow-x-auto px-4 py-4 font-mono text-[0.72rem] leading-[1.7] text-text sm:text-[0.76rem]"
          aria-label="mattOS boot log"
        >
          {MATTOS_BOOT_LOG.map((line, index) => (
            <span
              key={line}
              className="boot-line block whitespace-pre"
              style={{ animationDelay: `${START_DELAY_MS + index * LINE_DELAY_MS}ms` }}
            >
              <span className="text-muted">[ </span>
              <span className="text-ok">ok</span>
              <span className="text-muted"> ]</span> {line}
            </span>
          ))}
          <span className="boot-line mt-3 block" style={{ animationDelay: `${promptDelay}ms` }}>
            <span className="text-link">mattos</span>
            <span className="text-muted">&gt; </span>
            <span className="caret inline-block h-[1.05em] w-[0.6em] translate-y-[0.18em] bg-text" aria-hidden />
          </span>
        </pre>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[0.82rem] text-muted">
        <span>Real boot output. The kernel logs in Dutch.</span>
        <Link href="/projects/mattos#demo" className="u-link">
          Boot it in your browser
        </Link>
      </figcaption>
    </figure>
  );
}
