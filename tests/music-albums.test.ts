import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PLAYLISTS,
  PLACEHOLDER_ART,
  applyResolvedTracks,
  getAlbumsFromPlaylists,
  getArtistsFromPlaylists,
  getAllSongs,
  trackIdFor,
} from "../components/apps/music/data";

const pierceTheVeil = (name: string) => trackIdFor({ name, artist: "Pierce The Veil" });

const resolved = {
  [pierceTheVeil("Besitos")]: {
    album: "Selfish Machines",
    albumArt: "https://example.com/selfish.jpg",
    previewUrl: "https://example.com/besitos.m4a",
    duration: 223,
  },
  [pierceTheVeil("I'm Low On Gas And You Need A Jacket")]: {
    album: "Selfish Machines",
    albumArt: "https://example.com/selfish.jpg",
    previewUrl: "https://example.com/low-on-gas.m4a",
    duration: 205,
  },
  [pierceTheVeil("Hell Above")]: {
    album: "Collide with the Sky",
    albumArt: "https://example.com/collide.jpg",
    previewUrl: "https://example.com/hell-above.m4a",
    duration: 210,
  },
};

test("unresolved playlists render with placeholder art and no previews", () => {
  const tracks = DEFAULT_PLAYLISTS.flatMap((playlist) => playlist.tracks);
  assert.ok(tracks.length > 0);
  assert.ok(tracks.every((track) => track.albumArt === PLACEHOLDER_ART));
  assert.ok(tracks.every((track) => track.previewUrl === null));
  assert.deepEqual(getAlbumsFromPlaylists(), []);
});

test("track ids are unique within each playlist", () => {
  for (const playlist of DEFAULT_PLAYLISTS) {
    const ids = playlist.tracks.map((track) => track.id);
    assert.equal(new Set(ids).size, ids.length, playlist.id);
  }
});

test("resolved metadata is merged into playlists and drives the cover", () => {
  const playlists = applyResolvedTracks(DEFAULT_PLAYLISTS, resolved);
  const emo = playlists.find((playlist) => playlist.id === "emo-post-hardcore");
  assert.ok(emo);

  const besitos = emo.tracks.find((track) => track.name === "Besitos");
  assert.equal(besitos?.previewUrl, "https://example.com/besitos.m4a");
  assert.equal(besitos?.id, pierceTheVeil("Besitos"));
  assert.equal(emo.coverArt, "https://example.com/selfish.jpg");
});

test("album library groups resolved tracks into playable queues", () => {
  const playlists = applyResolvedTracks(DEFAULT_PLAYLISTS, resolved);
  const albums = getAlbumsFromPlaylists(playlists);
  const album = albums.find((candidate) => candidate.name === "Selfish Machines");

  assert.ok(album);
  assert.equal(album.artist, "Pierce The Veil");
  assert.equal(album.trackCount, album.tracks.length);
  assert.deepEqual(
    album.tracks.map((track) => track.name),
    ["Besitos", "I'm Low On Gas And You Need A Jacket"]
  );
  assert.equal(albums.length, 2);
});

test("artists pick up resolved art and songs stay unique", () => {
  const playlists = applyResolvedTracks(DEFAULT_PLAYLISTS, resolved);
  const artist = getArtistsFromPlaylists(playlists).find(
    (candidate) => candidate.name === "Pierce The Veil"
  );
  assert.equal(artist?.trackCount, 4);
  assert.notEqual(artist?.image, PLACEHOLDER_ART);

  const songs = getAllSongs(playlists);
  assert.equal(new Set(songs.map((song) => song.id)).size, songs.length);
});
