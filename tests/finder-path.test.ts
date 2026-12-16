import assert from "node:assert/strict";
import test from "node:test";
import {
  getFinderOpenDirectoryTarget,
  getFinderPathSegments,
  getFinderProjectRootTarget,
} from "../lib/finder-path";

test("maps only Finder-supported terminal directories", () => {
  assert.equal(
    getFinderOpenDirectoryTarget("/home/matt/Desktop"),
    "/home/matt/Desktop"
  );
  assert.equal(getFinderOpenDirectoryTarget("/Applications"), "applications");
  assert.equal(getFinderOpenDirectoryTarget("/"), null);
  assert.equal(getFinderOpenDirectoryTarget("/etc"), null);
});

test("opens only existing GitHub project roots", () => {
  assert.equal(
    getFinderProjectRootTarget(
      "/home/matt/Projects/mattOS",
      ["mattOS", "cyberpet"]
    ),
    "/home/matt/Projects/mattOS"
  );
  assert.equal(
    getFinderProjectRootTarget(
      "/home/matt/Projects/not-a-repo",
      ["mattOS", "cyberpet"]
    ),
    null
  );
  assert.equal(
    getFinderProjectRootTarget(
      "/home/matt/Projects/mattOS/components",
      ["mattOS"]
    ),
    null
  );
});

test("builds clickable segments from the Finder section root", () => {
  assert.deepEqual(
    getFinderPathSegments("/home/matt/Projects/mattOS/components/apps/finder"),
    [
      { label: "Projects", path: "/home/matt/Projects" },
      { label: "mattOS", path: "/home/matt/Projects/mattOS" },
      { label: "components", path: "/home/matt/Projects/mattOS/components" },
      { label: "apps", path: "/home/matt/Projects/mattOS/components/apps" },
      { label: "finder", path: "/home/matt/Projects/mattOS/components/apps/finder" },
    ]
  );
});

test("keeps local and virtual roots concise", () => {
  assert.deepEqual(getFinderPathSegments("/home/matt/Documents"), [
    { label: "Documents", path: "/home/matt/Documents" },
  ]);
  assert.deepEqual(getFinderPathSegments("trash/unused-assets"), [
    { label: "Trash", path: "trash" },
    { label: "unused-assets", path: "trash/unused-assets" },
  ]);
});
