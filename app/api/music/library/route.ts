import { NextResponse } from "next/server";
import { resolveLibrary } from "@/lib/music/itunes-resolve";

// Resolves album, artwork, preview and duration for every playlist track.
// iTunes responses are cached for a week in the data cache; the response
// itself is cached at the edge for a day.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const { tracks, failed } = await resolveLibrary();
    // A partial result (rate limited) is only cached briefly so it gets retried.
    const cacheControl =
      failed > 0
        ? "public, s-maxage=60"
        : "public, s-maxage=86400, stale-while-revalidate=604800";
    return NextResponse.json({ tracks }, { headers: { "Cache-Control": cacheControl } });
  } catch (error) {
    console.error("Music library API error:", error);
    return NextResponse.json({ error: "Failed to resolve library" }, { status: 500 });
  }
}
