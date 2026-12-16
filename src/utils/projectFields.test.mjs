import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "astro/zod";
import { registryFields, registryRules } from "./projectFields.ts";

const schema = z.object({ title: z.string(), ...registryFields }).superRefine(registryRules);
const ok = (d) => schema.safeParse({ title: "x", ...d }).success;

test("a record with none of the new fields stays valid", () => {
    const r = schema.parse({ title: "x" });
    assert.deepEqual(r.platforms, []);
    assert.deepEqual(r.links, {});
});

test("rejects unknown lifecycle, platform and malformed links", () => {
    assert.ok(!ok({ lifecycle: "launched" }));
    assert.ok(!ok({ platforms: ["amiga"] }));
    assert.ok(!ok({ links: { website: "javascript:alert(1)" } }));
    assert.ok(!ok({ links: { website: "not a url" } }));
});

test("private repositories never carry a repository link", () => {
    assert.ok(!ok({ repositoryPrivate: true, links: { repository: "https://github.com/a/b" } }));
    assert.ok(ok({ repositoryPrivate: true, license: "proprietary" }));
});

test("open-source needs a repository; released needs somewhere to go", () => {
    assert.ok(!ok({ license: "open-source" }));
    assert.ok(ok({ license: "open-source", links: { repository: "https://github.com/a/b" } }));
    assert.ok(!ok({ lifecycle: "released" }));
    assert.ok(ok({ lifecycle: "released", links: { website: "https://example.com" } }));
});
