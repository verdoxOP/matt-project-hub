import type { PlaylistTrack } from "@/components/apps/music/types";
import { PLAYLIST_SEEDS, trackIdFor, type TrackSeed } from "@/components/apps/music/data";

interface ITunesSong {
  trackName: string;
  artistName: string;
  collectionName: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
}

export type ResolvedTrack = Pick<
  PlaylistTrack,
  "album" | "albumArt" | "previewUrl" | "duration"
>;

const ONE_WEEK = 60 * 60 * 24 * 7;
const CONCURRENCY = 4;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function artistMatches(seed: TrackSeed, song: ITunesSong): boolean {
  const want = normalize(seed.artist);
  const got = normalize(song.artistName);
  return want.length > 0 && (got.includes(want) || want.includes(got));
}

function pickSong(seed: TrackSeed, songs: ITunesSong[]): ITunesSong | null {
  const byArtist = songs.filter((song) => song.previewUrl && artistMatches(seed, song));
  if (byArtist.length === 0) return null;
  const title = normalize(seed.name);
  return (
    byArtist.find((song) => normalize(song.trackName) === title) ??
    byArtist.find((song) => normalize(song.trackName).startsWith(title)) ??
    byArtist[0]
  );
}

async function search(seed: TrackSeed, country: string): Promise<ITunesSong[]> {
  const term = encodeURIComponent(`${seed.artist} ${seed.name}`);
  const response = await fetch(
    `https://itunes.apple.com/search?term=${term}&entity=song&limit=10&country=${country}`,
    { next: { revalidate: ONE_WEEK } }
  );
  if (!response.ok) throw new Error(`iTunes ${response.status}`);
  const data = (await response.json()) as { results?: ITunesSong[] };
  return data.results ?? [];
}

// null = no match on iTunes, "error" = request failed (worth retrying later).
export async function resolveTrack(
  seed: TrackSeed
): Promise<ResolvedTrack | null | "error"> {
  for (const country of ["US", "JP"]) {
    try {
      const song = pickSong(seed, await search(seed, country));
      if (song) {
        return {
          album: song.collectionName,
          albumArt: (song.artworkUrl100 ?? "").replace("100x100bb", "600x600bb"),
          previewUrl: song.previewUrl ?? null,
          duration: Math.round((song.trackTimeMillis ?? 0) / 1000),
        };
      }
    } catch (error) {
      console.error(`music: could not resolve ${seed.artist} - ${seed.name}`, error);
      return "error";
    }
  }
  return null;
}

// Resolve every playlist track, keyed by track id. Unresolved tracks are left out.
export async function resolveLibrary(): Promise<{
  tracks: Record<string, ResolvedTrack>;
  failed: number;
}> {
  const seeds = new Map<string, TrackSeed>();
  for (const playlist of PLAYLIST_SEEDS) {
    for (const track of playlist.tracks) seeds.set(trackIdFor(track), track);
  }

  const queue = Array.from(seeds.entries());
  const resolved: Record<string, ResolvedTrack> = {};
  let failed = 0;

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [id, seed] = next;
      const track = await resolveTrack(seed);
      if (track === "error") failed++;
      else if (track) resolved[id] = track;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return { tracks: resolved, failed };
}
