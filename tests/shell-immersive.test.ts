import assert from "node:assert/strict";
import test from "node:test";

import { isModPressed } from "../lib/shell/immersive";

const keys = (altKey: boolean, metaKey: boolean, ctrlKey = false) => ({ altKey, metaKey, ctrlKey });

test("alt is the modifier when the keyboard is not locked", () => {
  assert.equal(isModPressed(keys(true, false), false), true);
  assert.equal(isModPressed(keys(false, true), false), false);
  assert.equal(isModPressed(keys(true, true), false), false);
});

test("the windows key also counts once the keyboard is locked", () => {
  assert.equal(isModPressed(keys(false, true), true), true);
  assert.equal(isModPressed(keys(true, false), true), true);
  assert.equal(isModPressed(keys(false, false), true), false);
});

test("ctrl never counts, so altgr keeps typing characters", () => {
  assert.equal(isModPressed(keys(true, false, true), false), false);
  assert.equal(isModPressed(keys(true, false, true), true), false);
});
