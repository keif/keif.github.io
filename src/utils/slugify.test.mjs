// Run with `pnpm run test` (node --test; Node strips the .ts types on import).
import assert from "node:assert/strict";
import { test } from "node:test";
import { pickTagName, slugifyTag, tagKey } from "./slugify.ts";

test("slugifyTag merges every casing of a tag", () => {
    for (const [variants, slug] of [
        [["DevOps", "devops", "DEVOPS"], "devops"],
        [["JavaScript", "javascript"], "javascript"],
        [["GitHub Actions", "github actions"], "github-actions"],
        [["Node.js", "node.js"], "node-js"],
        [["Real-Time", "real-time"], "real-time"],
        [["CI/CD"], "ci-cd"],
    ]) {
        for (const v of variants) assert.equal(slugifyTag(v), slug, v);
    }
});

test("tagKey matches spellings, slugs and accents loosely", () => {
    assert.equal(tagKey("Web3"), tagKey(slugifyTag("Web3")));
    assert.equal(tagKey("Node.js"), tagKey("node-js"));
    assert.equal(tagKey("Café"), tagKey(slugifyTag("Café")));
    assert.equal(tagKey(""), "");
});

test("pickTagName prefers most used, then capitals, then first seen", () => {
    assert.equal(
        pickTagName(
            new Map([
                ["devops", 2],
                ["DevOps", 3],
            ])
        ),
        "DevOps"
    );
    assert.equal(
        pickTagName(
            new Map([
                ["devops", 3],
                ["DevOps", 2],
            ])
        ),
        "devops"
    );
    assert.equal(
        pickTagName(
            new Map([
                ["github", 1],
                ["GitHub", 1],
            ])
        ),
        "GitHub"
    );
    assert.equal(
        pickTagName(
            new Map([
                ["GitHub", 1],
                ["GITHUB", 1],
            ])
        ),
        "GitHub"
    );
    assert.equal(pickTagName(new Map([["solo", 1]])), "solo");
});
