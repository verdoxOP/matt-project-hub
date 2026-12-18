import assert from "node:assert/strict";
import test from "node:test";

import {
  clampWindowPosition,
  maximizedRect,
  quickTileRect,
  resizeRect,
  snapTargetFor,
} from "../lib/plasma/geometry";
import { searchApps, kdeName } from "../lib/plasma/app-search";

const viewport = { width: 1600, height: 900 };

test("the work area stops at the bottom panel", () => {
  assert.deepEqual(maximizedRect(viewport), { x: 0, y: 0, width: 1600, height: 856 });
});

test("quick tile splits the work area in half", () => {
  assert.deepEqual(quickTileRect("left", viewport), { x: 0, y: 0, width: 800, height: 856 });
  assert.deepEqual(quickTileRect("right", viewport), { x: 800, y: 0, width: 800, height: 856 });
  assert.deepEqual(quickTileRect("maximize", viewport), maximizedRect(viewport));
});

test("dragging to a screen edge picks a snap target", () => {
  assert.equal(snapTargetFor({ x: 700, y: 0 }, viewport), "maximize");
  assert.equal(snapTargetFor({ x: 0, y: 400 }, viewport), "left");
  assert.equal(snapTargetFor({ x: 1599, y: 400 }, viewport), "right");
  assert.equal(snapTargetFor({ x: 700, y: 400 }, viewport), null);
});

test("windows can't be dragged above the screen or under the panel", () => {
  const size = { width: 600, height: 400 };
  assert.deepEqual(clampWindowPosition({ x: 100, y: -50 }, size, viewport), { x: 100, y: 0 });
  assert.equal(clampWindowPosition({ x: 100, y: 2000 }, size, viewport).y, 856 - 30);
  // at least 80px of the title bar stays reachable horizontally
  assert.equal(clampWindowPosition({ x: -5000, y: 10 }, size, viewport).x, 80 - 600);
  assert.equal(clampWindowPosition({ x: 5000, y: 10 }, size, viewport).x, 1600 - 80);
});

test("resizing respects the minimum size and the top edge", () => {
  const start = { x: 200, y: 100, width: 800, height: 500 };
  assert.deepEqual(resizeRect(start, "se", -2000, -2000, viewport), {
    x: 200,
    y: 100,
    width: 360,
    height: 240,
  });
  const fromTop = resizeRect(start, "n", 0, -500, viewport);
  assert.equal(fromTop.y, 0);
  assert.equal(fromTop.height, 600);
  const fromLeft = resizeRect(start, "w", 100, 0, viewport);
  assert.equal(fromLeft.x, 300);
  assert.equal(fromLeft.width, 700);
});

test("app search knows the KDE names and ranks prefix matches first", () => {
  assert.equal(kdeName(searchApps("konsole")[0]), "Konsole");
  assert.equal(searchApps("dolph")[0].id, "finder");
  assert.equal(searchApps("matt")[0].id, "mattos");
  assert.ok(searchApps("zzzz-no-such-app").length === 0);
  assert.ok(searchApps("").length > 5);
});
