import assert from "node:assert/strict";
import { test } from "node:test";
import {
    facetOptions,
    matches,
    mergeQuery,
    parseSelection,
    serializeSelection,
    toFilterItem,
} from "./projectFacets.ts";

const a = toFilterItem({
    title: "A",
    description: "",
    technologies: { languages: ["TypeScript"], frameworks: ["React"], data: ["Redis"] },
    platforms: ["web"],
    lifecycle: "released",
});
const b = toFilterItem({
    title: "B",
    description: "Queue for yt-dlp",
    technologies: { languages: ["Python"] },
    platforms: ["cli"],
    lifecycle: "beta",
});

test("facets come from the registry fields", () => {
    assert.deepEqual(a.facets, {
        language: ["TypeScript"],
        stack: ["React", "Redis"],
        platform: ["web"],
        status: ["Available"],
    });
});

test("missing fields give empty facets; legacy status is used without a lifecycle", () => {
    const bare = toFilterItem({ title: "C", description: "" });
    assert.deepEqual(bare.facets, { language: [], stack: [], platform: [], status: [] });
    assert.deepEqual(toFilterItem({ title: "C", description: "", status: ["beta"] }).facets.status, ["beta"]);
});

test("OR within a facet, AND across facets", () => {
    assert.ok(matches(a, { language: ["Python", "TypeScript"] }));
    assert.ok(!matches(a, { language: ["TypeScript"], platform: ["cli"] }));
});

test("empty selection matches everything; unknown values match nothing", () => {
    assert.ok(matches(a, {}));
    assert.ok(!matches(a, { language: ["Rust"] }));
});

test("search ignores case and padding, covers technologies, and treats markup as plain text", () => {
    assert.ok(matches(b, {}, "  YT-DLP "));
    assert.ok(matches(a, {}, "redis"));
    assert.ok(matches(a, {}, "   "));
    assert.ok(!matches(a, {}, "<script>alert(1)</script>"));
});

test("URL state round-trips", () => {
    const qs = serializeSelection({ language: ["Python", "Swift"], status: ["In progress"] }, " ytdl ");
    assert.deepEqual(parseSelection(new URLSearchParams(qs)), {
        sel: { language: ["Python", "Swift"], status: ["In progress"] },
        q: "ytdl",
    });
    assert.deepEqual(parseSelection(new URLSearchParams("")), { sel: {}, q: "" });
});

test("facet options are counted and sorted", () => {
    assert.deepEqual(facetOptions([a, b, b]).status, [
        ["In progress", 2],
        ["Available", 1],
    ]);
    assert.deepEqual(facetOptions([]).language, []);
});

test("search covers platforms", () => {
    assert.ok(matches(b, {}, "cli"));
});

test("saving the query keeps unrelated parameters and drops stale filters", () => {
    assert.equal(
        mergeQuery("?utm_source=x&language=Swift&q=old", { language: ["Python"] }, "new"),
        "utm_source=x&language=Python&q=new"
    );
    assert.equal(mergeQuery("?utm_source=x&q=old", {}, "  "), "utm_source=x");
    assert.equal(mergeQuery("", {}), "");
});
