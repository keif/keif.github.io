import assert from "node:assert/strict";
import { test } from "node:test";
import { facetOptions, matches, parseSelection, serializeSelection } from "./projectFacets.ts";

const p = (title, tags, status = ["launched"], description = "") => ({ title, description, tags, status });
const a = p("A", ["web", "react", "typescript"]);
const b = p("B", ["cli", "python"], ["beta"], "Queue for yt-dlp");

test("OR within a facet, AND across facets", () => {
    assert.ok(matches(a, { language: ["python", "typescript"] }));
    assert.ok(!matches(a, { language: ["typescript"], platform: ["cli"] }));
});

test("empty selection matches everything; unknown values match nothing", () => {
    assert.ok(matches(a, {}));
    assert.ok(!matches(a, { language: ["rust"] }));
});

test("search is case-insensitive over title, description and tags, and treats markup as plain text", () => {
    assert.ok(matches(b, {}, "YT-DLP"));
    assert.ok(matches(a, {}, "react"));
    assert.ok(!matches(a, {}, "<script>alert(1)</script>"));
});

test("URL state round-trips", () => {
    const qs = serializeSelection({ language: ["python", "swift"], status: ["beta"] }, " ytdl ");
    assert.equal(qs, "language=python&language=swift&status=beta&q=ytdl");
    assert.deepEqual(parseSelection(new URLSearchParams(qs)), {
        sel: { language: ["python", "swift"], status: ["beta"] },
        q: "ytdl",
    });
    assert.deepEqual(parseSelection(new URLSearchParams("")), { sel: {}, q: "" });
});

test("facet options are counted and sorted", () => {
    assert.deepEqual(facetOptions([a, b]).status, [
        ["beta", 1],
        ["launched", 1],
    ]);
    assert.deepEqual(facetOptions([]).language, []);
});
