import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-page px-6 py-24 sm:px-10">
      <h1 className="text-[2.4rem] font-bold tracking-[-0.03em]">This page doesn&apos;t exist</h1>
      <p className="mt-4 max-w-prose text-muted">
        The link may be from the old version of this site. Everything now lives on the home page and the
        project pages.
      </p>
      <Link href="/" className="u-link mt-8 inline-block">
        Go to the home page
      </Link>
    </div>
  );
}
