/** @type {import('next').NextConfig} */
const nextConfig = {
  // links into the old desktop version of the site
  async redirects() {
    return [
      { source: "/mattos", destination: "/projects/mattos", permanent: true },
      { source: "/dungeon", destination: "/projects/procedural-dungeon", permanent: true },
      { source: "/hyprland-inspector", destination: "/projects/hyprland-inspector", permanent: true },
      { source: "/cyberpet", destination: "/projects/cyberpet", permanent: true },
      { source: "/notes/:path*", destination: "/", permanent: true },
      { source: "/notes", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Cross-origin isolation: the mattOS demo runs QEMU compiled to Wasm,
        // which needs SharedArrayBuffer for its threads. `credentialless`
        // keeps ordinary cross-origin images and links working.
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
        ],
      },
      {
        source: "/qemu/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: "/dungeon/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
};

export default nextConfig;
