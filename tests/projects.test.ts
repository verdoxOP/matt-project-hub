import assert from "node:assert/strict";
import test from "node:test";

import { FEATURED_PROJECTS, OTHER_PROJECTS, PROJECTS, getProject } from "../lib/projects";

test("project slugs are unique and url-safe", () => {
  const slugs = PROJECTS.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("every project has the content its page needs", () => {
  for (const project of PROJECTS) {
    assert.ok(project.summary.length > 0 && project.summary.length <= 90, `${project.slug} summary length`);
    assert.ok(project.overview.length > 0, `${project.slug} overview`);
    assert.ok(project.highlights.length > 0, `${project.slug} highlights`);
    assert.ok(project.stack.length > 0, `${project.slug} stack`);
    // a page always says where the code is, or why it isn't linked
    assert.ok(project.links.length > 0 || project.sourceNote || project.context === "Team project", project.slug);
  }
});

test("links point at absolute https urls", () => {
  for (const project of PROJECTS) {
    for (const link of project.links) assert.match(link.href, /^https:\/\//, `${project.slug}: ${link.label}`);
  }
});

test("both demos are on featured projects and the index covers everything", () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.demo).map((p) => p.demo).sort(),
    ["dungeon", "mattos"]
  );
  assert.ok(PROJECTS.filter((p) => p.demo).every((p) => p.featured));
  assert.equal(FEATURED_PROJECTS.length + OTHER_PROJECTS.length, PROJECTS.length);
  assert.equal(getProject("mattos")?.title, "mattOS");
  assert.equal(getProject("nope"), undefined);
});
