import type { Position, Size } from "@/types/window";
import { PLASMA_CONFIG } from "./plasma-config";

export type TileSide = "left" | "right" | "maximize";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const { panel, window: windowConfig } = PLASMA_CONFIG;

// The work area: the whole screen above the bottom panel
export function maximizedRect(viewport: Size): Rect {
  return { x: 0, y: 0, width: viewport.width, height: Math.max(0, viewport.height - panel.height) };
}

export function quickTileRect(side: TileSide, viewport: Size): Rect {
  const area = maximizedRect(viewport);
  if (side === "maximize") return area;
  const half = Math.round(area.width / 2);
  return side === "left"
    ? { x: 0, y: 0, width: half, height: area.height }
    : { x: half, y: 0, width: area.width - half, height: area.height };
}

// Where a window dragged to this pointer position would snap, if anywhere
export function snapTargetFor(pointer: Position, viewport: Size): TileSide | null {
  const threshold = windowConfig.snapThreshold;
  if (pointer.y <= threshold) return "maximize";
  if (pointer.x <= threshold) return "left";
  if (pointer.x >= viewport.width - 1 - threshold) return "right";
  return null;
}

// Keep the title bar reachable: at least 80px of it stays on screen and it never
// slides under the panel or above the top edge
export function clampWindowPosition(position: Position, size: Size, viewport: Size): Position {
  const visible = 80;
  const area = maximizedRect(viewport);
  return {
    x: Math.min(Math.max(position.x, visible - size.width), viewport.width - visible),
    y: Math.min(Math.max(position.y, 0), area.height - windowConfig.titleBarHeight),
  };
}

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function resizeRect(
  start: Rect,
  edge: ResizeEdge,
  dx: number,
  dy: number,
  viewport: Size
): Rect {
  const minW = windowConfig.minWidth;
  const minH = windowConfig.minHeight;
  const area = maximizedRect(viewport);
  let { x, y, width, height } = start;

  if (edge.includes("e")) width = Math.max(minW, start.width + dx);
  if (edge.includes("s")) height = Math.max(minH, Math.min(start.height + dy, area.height - start.y));
  if (edge.includes("w")) {
    width = Math.max(minW, start.width - dx);
    x = start.x + start.width - width;
  }
  if (edge.includes("n")) {
    const maxGrow = start.y; // can't grow above the top edge
    height = Math.max(minH, Math.min(start.height - dy, start.height + maxGrow));
    y = start.y + start.height - height;
  }
  return { x, y, width, height };
}
