"use client";

import { useRef, useState } from "react";

const GAME_URL = "/dungeon/index.html";

// The Godot web export runs in a same-origin iframe. It only loads on click.
export function DungeonDemo() {
  const [started, setStarted] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const goFullscreen = () => {
    void frameRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-rule bg-[#0d1219]">
        {started ? (
          <iframe
            ref={frameRef}
            src={GAME_URL}
            title="Procedural dungeon game"
            className="absolute inset-0 h-full w-full"
            allow="autoplay; fullscreen; gamepad"
            onLoad={() => frameRef.current?.focus()}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="rounded-[3px] bg-text px-5 py-2.5 text-[0.94rem] font-semibold text-ink transition-colors hover:bg-white"
            >
              Play the game
            </button>
            <p className="max-w-[26rem] text-[0.86rem] text-muted">
              Downloads about 40 MB the first time. Needs a keyboard and mouse.
            </p>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[0.86rem] text-muted">
        <p>
          <kbd className="font-mono text-text">W A S D</kbd> to move, left click to shoot,{" "}
          <kbd className="font-mono text-text">E</kbd> to interact.
        </p>
        {started && (
          <button type="button" onClick={goFullscreen} className="u-link">
            Play fullscreen
          </button>
        )}
      </div>
    </div>
  );
}
