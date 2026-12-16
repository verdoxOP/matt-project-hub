#!/usr/bin/env bash
# Downloads the prebuilt QEMU Wasm (x86_64) build and BIOS pack from
# github.com/ktock/qemu-wasm-demo-images into public/qemu, then copies your ISO in.
# usage: scripts/fetch-qemu-wasm.sh path/to/mattOS.iso
set -euo pipefail

ISO="${1:?usage: $0 path/to/mattOS.iso}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/public/qemu"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone --depth 1 --filter=blob:none --no-checkout https://github.com/ktock/qemu-wasm-demo-images.git "$TMP/images"
git -C "$TMP/images" sparse-checkout init --no-cone
git -C "$TMP/images" sparse-checkout set \
  alpine-x86_64/out.js \
  alpine-x86_64/qemu-system-x86_64.wasm \
  alpine-x86_64/qemu-system-x86_64.worker.js \
  alpine-x86_64/load-rom.js \
  alpine-x86_64/load-rom.data
git -C "$TMP/images" checkout

mkdir -p "$DEST"
cp "$TMP"/images/alpine-x86_64/{out.js,qemu-system-x86_64.wasm,qemu-system-x86_64.worker.js,load-rom.js,load-rom.data} "$DEST/"
cp "$ISO" "$DEST/mattos.iso"
echo "done: $(du -sh "$DEST" | cut -f1) in public/qemu"
