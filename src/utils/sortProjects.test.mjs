import assert from "node:assert/strict";
import { test } from "node:test";
import sortProjects from "./sortProjects.ts";

const project = (id, launchDate, data = {}) => ({ id, data: { launchDate: new Date(launchDate), ...data } });
const ids = (projects) => sortProjects(projects).map(({ id }) => id);

test("featured project leads, the rest are newest first", () => {
    assert.deepEqual(
        ids([
            project("old", "2023-01-01"),
            project("new", "2026-01-01", { featured: false }),
            project("lead", "2024-01-01", { featured: true }),
        ]),
        ["lead", "new", "old"]
    );
});

test("without a featured project the newest leads", () => {
    assert.deepEqual(ids([project("old", "2023-01-01"), project("new", "2026-01-01")]), ["new", "old"]);
});

test("drafts are hidden even when featured, and an empty list is fine", () => {
    assert.deepEqual(ids([project("draft", "2026-01-01", { draft: true, featured: true })]), []);
    assert.deepEqual(ids([]), []);
});
