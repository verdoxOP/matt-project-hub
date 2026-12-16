"use client";

import { useEffect, useMemo, useState } from "react";
import { Playlist, PlaylistTrack } from "@/components/apps/music/types";
import {
  DEFAULT_PLAYLISTS,
  applyResolvedTracks,
  getAlbumsFromPlaylists,
  getArtistsFromPlaylists,
  getAllSongs,
} from "@/components/apps/music/data";

interface UseMusicResult {
  playlists: Playlist[];
  albums: ReturnType<typeof getAlbumsFromPlaylists>;
  artists: ReturnType<typeof getArtistsFromPlaylists>;
  songs: ReturnType<typeof getAllSongs>;
}

type ResolvedTracks = Record<string, Partial<PlaylistTrack>>;

// Shared across every Music window so the library is fetched once per page load.
let resolvedCache: ResolvedTracks | null = null;
let pending: Promise<ResolvedTracks | null> | null = null;

function loadResolvedTracks(): Promise<ResolvedTracks | null> {
  if (resolvedCache) return Promise.resolve(resolvedCache);
  pending ??= fetch("/api/music/library")
    .then((response) => (response.ok ? response.json() : null))
    .then((data: { tracks?: ResolvedTracks } | null) => {
      resolvedCache = data?.tracks ?? null;
      return resolvedCache;
    })
    .catch(() => null)
    .finally(() => {
      pending = null;
    });
  return pending;
}

export function useMusic(): UseMusicResult {
  const [resolved, setResolved] = useState<ResolvedTracks | null>(resolvedCache);

  useEffect(() => {
    if (resolved) return;
    let cancelled = false;
    loadResolvedTracks().then((tracks) => {
      if (!cancelled && tracks) setResolved(tracks);
    });
    return () => {
      cancelled = true;
    };
  }, [resolved]);

  const playlists = useMemo(
    () => (resolved ? applyResolvedTracks(DEFAULT_PLAYLISTS, resolved) : DEFAULT_PLAYLISTS),
    [resolved]
  );
  const albums = useMemo(() => getAlbumsFromPlaylists(playlists), [playlists]);
  const artists = useMemo(() => getArtistsFromPlaylists(playlists), [playlists]);
  const songs = useMemo(() => getAllSongs(playlists), [playlists]);

  return { playlists, albums, artists, songs };
}
