import { Album, Artist, Playlist, PlaylistTrack } from "./types";

// Shown until a track's artwork has been resolved from iTunes.
export const PLACEHOLDER_ART = "/music/no-art.svg";

export interface TrackSeed {
  name: string;
  artist: string;
}

export interface PlaylistSeed {
  id: string;
  name: string;
  description: string;
  tracks: TrackSeed[];
}

// Matt's playlists, taken from his Spotify. Only titles and artists live here:
// album, artwork, preview and duration are resolved server-side through iTunes
// by /api/music/library and merged in by useMusic().
export const PLAYLIST_SEEDS: PlaylistSeed[] = [
  {
    id: "emo-post-hardcore",
    name: "🖤",
    description: "Emo, post-hardcore and scene",
    tracks: [
      { name: "Car Underwater", artist: "Armor For Sleep" },
      { name: "Parking Lot", artist: "Mineral" },
      { name: "Bleeds No More", artist: "Silverstein" },
      { name: "M.P.", artist: "Force Fed Glass" },
      { name: "Post Anemia", artist: "Clarity Process" },
      { name: "You're Part of It", artist: "Ben Quad" },
      { name: "Drivers Side", artist: "Harrison Gordon" },
      { name: "Dearest (I'm so Sorry)", artist: "Picture Me Broken" },
      { name: "Skin & Bones", artist: "Picture Me Broken" },
      { name: "Girls, Guns & Dynamite", artist: "Her Words Kill" },
      { name: "Watch Out Vegas; I'm a Show Stopper", artist: "Her Words Kill" },
      { name: "Violent Kiss", artist: "Eyes Set To Kill" },
      { name: "The Thrash Particle", artist: "Modern Baseball" },
      { name: "Leaf", artist: "Title Fight" },
      { name: "Like a Ritual", artist: "Title Fight" },
      { name: "Tongue Tied", artist: "Free Throw" },
      { name: "cucaracho", artist: "foxtails" },
      { name: "Corrigan", artist: "Sorority Noise" },
      { name: "Besitos", artist: "Pierce The Veil" },
      { name: "I'm Low On Gas And You Need A Jacket", artist: "Pierce The Veil" },
      { name: "Hell Above", artist: "Pierce The Veil" },
      { name: "Yeah Boy and Doll Face", artist: "Pierce The Veil" },
      { name: "Give up To Give In", artist: "A Heartwell Ending" },
      { name: "We Own the Night", artist: "Dance Gavin Dance" },
      { name: "Blue Dream", artist: "Dance Gavin Dance" },
      { name: "If I'm James Dean, You're Audrey Hepburn", artist: "Sleeping With Sirens" },
      { name: "The Drug In Me Is You", artist: "Falling In Reverse" },
      { name: "I'm Not A Vampire", artist: "Falling In Reverse" },
      { name: "Thank You for the Venom", artist: "My Chemical Romance" },
      { name: "Famous Last Words", artist: "My Chemical Romance" },
      {
        name: "Lying Is the Most Fun a Girl Can Have Without Taking Her Clothes Off",
        artist: "Panic! At The Disco",
      },
      { name: "Thnks fr th Mmrs", artist: "Fall Out Boy" },
      { name: "The Kill", artist: "Thirty Seconds To Mars" },
    ],
  },
  {
    id: "heavy",
    name: "⛓️",
    description: "Metal, nu-metal and the heavy stuff",
    tracks: [
      { name: "Parabol", artist: "TOOL" },
      { name: "Sober", artist: "TOOL" },
      { name: "3 Libras", artist: "A Perfect Circle" },
      { name: "Rust", artist: "Black Label Society" },
      { name: "Domination", artist: "Pantera" },
      { name: "This Love", artist: "Pantera" },
      { name: "Brackish", artist: "Kittie" },
      { name: "Hail to the King", artist: "Avenged Sevenfold" },
      { name: "Requiem", artist: "Avenged Sevenfold" },
      { name: "This Means War", artist: "Avenged Sevenfold" },
      { name: "Love, Hate, Love", artist: "Alice In Chains" },
      { name: "Rosemary", artist: "Deftones" },
      { name: "Comfortable Liar", artist: "Chevelle" },
      { name: "Grab Thy Hand", artist: "Chevelle" },
      { name: "Planets Collide", artist: "Crowbar" },
      { name: "Screaming", artist: "Loathe" },
      { name: "The Knife", artist: "Dead Calm" },
      { name: "Bleed", artist: "Dead Calm" },
      { name: "Praise the Lord (Opium of the Masses)", artist: "Dying Fetus" },
      { name: "Space Dementia", artist: "Muse" },
    ],
  },
  {
    id: "alt-rock",
    name: "🎸",
    description: "Alt rock and grunge radio",
    tracks: [
      { name: "Creep", artist: "Stone Temple Pilots" },
      { name: "Immigrant Song", artist: "Led Zeppelin" },
      { name: "Stairway to Heaven", artist: "Led Zeppelin" },
      { name: "When I'm Gone", artist: "3 Doors Down" },
      { name: "Kryptonite", artist: "3 Doors Down" },
      { name: "Yellow Ledbetter", artist: "Pearl Jam" },
      { name: "Open Your Eyes", artist: "Staind" },
      { name: "Like a Stone", artist: "Audioslave" },
      { name: "Santeria", artist: "Sublime" },
      { name: "When I Come Around", artist: "Green Day" },
      { name: "Drive", artist: "Incubus" },
      { name: "Wish You Were Here", artist: "Incubus" },
      { name: "Stellar", artist: "Incubus" },
      { name: "New Skin", artist: "Incubus" },
      { name: "Go With The Flow", artist: "Queens of the Stone Age" },
      { name: "Supersonic", artist: "Oasis" },
      { name: "The Only Thing That Matters", artist: "blink-182" },
      { name: "She's Out of Her Mind", artist: "blink-182" },
      { name: "What's My Age Again?", artist: "blink-182" },
      { name: "Dani California", artist: "Red Hot Chili Peppers" },
      { name: "Can't Stop", artist: "Red Hot Chili Peppers" },
      { name: "Semi-Charmed Life", artist: "Third Eye Blind" },
      { name: "My Own Worst Enemy", artist: "Lit" },
      { name: "Bound For The Floor", artist: "Local H" },
      { name: "All I Want", artist: "The Offspring" },
      { name: "In My Dreams", artist: "Dokken" },
      { name: "Heaven", artist: "Bryan Adams" },
    ],
  },
  {
    id: "night-drive",
    name: "🌃",
    description: "Late night drives, city pop and anime",
    tracks: [
      { name: "Outro", artist: "Circa 40" },
      { name: "Don't Throw Up In My Car", artist: "Circa 40" },
      { name: "Shadow Flow 8 Ball", artist: "Circa 40" },
      { name: "Canned Heat", artist: "Jamiroquai" },
      { name: "カワキヲアメク", artist: "美波" },
      { name: "Aoi, Koi, Daidaiiro No Hi", artist: "MASS OF THE FERMENTING DREGS" },
      { name: "Starstruck", artist: "LUCKI" },
      { name: "Get A Way", artist: "Maxx" },
      { name: "Just A Lil Bit", artist: "50 Cent" },
      { name: "Despedida", artist: "Hareton Salvanini" },
      { name: "黄昏のBay City", artist: "Junko Yagami" },
      { name: "Are You Satisfied?", artist: "The Rah Band" },
      { name: "Distant Lover", artist: "Marvin Gaye" },
      { name: "STEADY", artist: "Skelecta" },
      { name: "LUCY", artist: "ANNA TSUCHIYA" },
    ],
  },
];

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function trackIdFor(seed: TrackSeed): string {
  return `${slug(seed.artist)}--${slug(seed.name)}`;
}

function trackFromSeed(seed: TrackSeed): PlaylistTrack {
  return {
    id: trackIdFor(seed),
    name: seed.name,
    artist: seed.artist,
    album: "",
    albumArt: PLACEHOLDER_ART,
    previewUrl: null,
    duration: 0,
  };
}

// Unresolved playlists: render immediately, before /api/music/library answers.
export const DEFAULT_PLAYLISTS: Playlist[] = PLAYLIST_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  description: seed.description,
  coverArt: PLACEHOLDER_ART,
  tracks: seed.tracks.map(trackFromSeed),
}));

// Merge resolved track metadata (keyed by track id) into the playlists.
export function applyResolvedTracks(
  playlists: Playlist[],
  resolved: Record<string, Partial<PlaylistTrack>>
): Playlist[] {
  return playlists.map((playlist) => {
    const tracks = playlist.tracks.map((track) => {
      const match = resolved[track.id];
      return match ? { ...track, ...match, id: track.id } : track;
    });
    const cover = tracks.find((track) => track.albumArt !== PLACEHOLDER_ART);
    return {
      ...playlist,
      coverArt: cover?.albumArt ?? playlist.coverArt,
      tracks,
    };
  });
}

// Get all unique albums from playlists (tracks without a resolved album are skipped)
export function getAlbumsFromPlaylists(
  playlists: Playlist[] = DEFAULT_PLAYLISTS
): Album[] {
  const albumMap = new Map<string, Album>();

  for (const playlist of playlists) {
    for (const track of playlist.tracks) {
      if (!track.album) continue;
      const albumKey = `${track.album}-${track.artist}`;
      const album = albumMap.get(albumKey);
      if (!album) {
        albumMap.set(albumKey, {
          id: albumKey,
          name: track.album,
          artist: track.artist,
          albumArt: track.albumArt,
          trackCount: 1,
          tracks: [track],
        });
      } else if (!album.tracks.some((albumTrack) => albumTrack.name === track.name)) {
        album.trackCount++;
        album.tracks.push(track);
      }
    }
  }

  return Array.from(albumMap.values());
}

// Get all unique artists from playlists
export function getArtistsFromPlaylists(
  playlists: Playlist[] = DEFAULT_PLAYLISTS
): Artist[] {
  const artistMap = new Map<string, Artist>();

  for (const playlist of playlists) {
    for (const track of playlist.tracks) {
      const artist = artistMap.get(track.artist);
      if (!artist) {
        artistMap.set(track.artist, {
          id: slug(track.artist),
          name: track.artist,
          image: track.albumArt,
          trackCount: 1,
        });
      } else {
        artist.trackCount++;
        if (artist.image === PLACEHOLDER_ART) artist.image = track.albumArt;
      }
    }
  }

  return Array.from(artistMap.values());
}

// Get all songs from playlists
export function getAllSongs(
  playlists: Playlist[] = DEFAULT_PLAYLISTS
): PlaylistTrack[] {
  const songs = new Map<string, PlaylistTrack>();

  for (const playlist of playlists) {
    for (const track of playlist.tracks) {
      if (!songs.has(track.id)) {
        songs.set(track.id, track);
      }
    }
  }

  return Array.from(songs.values());
}

// Default track for media widget when nothing has been played
export const DEFAULT_TRACK = DEFAULT_PLAYLISTS[0].tracks[0]; // "Car Underwater"
