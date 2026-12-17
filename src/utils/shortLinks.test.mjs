import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { onRequest } from "../../functions/[[path]].js";

// Runs one request through the function and returns the response plus whatever it sent to Umami.
async function visit(url, { headers = {}, method = "GET", send = async () => new Response("{}") } = {}) {
    const sent = [];
    const pending = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (target, init) => {
        sent.push({ target, ...JSON.parse(init.body) });
        return send();
    };
    try {
        const response = onRequest({
            request: new Request(url, { headers, method }),
            waitUntil: (promise) => pending.push(promise),
        });
        await Promise.all(pending);
        return { response, sent };
    } finally {
        globalThis.fetch = realFetch;
    }
}

test("redirects each short link and reports the click", async () => {
    for (const [name, location] of [
        ["linkedin", "https://www.linkedin.com/in/keithbaker/"],
        ["github", "https://github.com/keif"],
    ]) {
        const { response, sent } = await visit(`https://${name}.baker.is/`);
        assert.equal(response.status, 302);
        assert.equal(response.headers.get("Location"), location);
        assert.equal(response.headers.get("Cache-Control"), "no-store");
        assert.equal(sent.length, 1);
        assert.equal(sent[0].payload.name, "short_link_clicked");
        assert.deepEqual(sent[0].payload.data, { link: name });
        assert.equal(sent[0].payload.url, `/out/${name}`);
    }
});

test("passes on the visitor's IP and browser, and strips the referrer's query", async () => {
    const { sent } = await visit("https://github.baker.is/?email=me@example.com", {
        headers: {
            "CF-Connecting-IP": "203.0.113.7",
            "User-Agent": "Test Browser",
            Referer: "https://example.com/page?q=secret#top",
        },
    });
    const { payload } = sent[0];
    assert.equal(payload.ip, "203.0.113.7");
    assert.equal(payload.userAgent, "Test Browser");
    assert.equal(payload.referrer, "https://example.com/page");
    assert.ok(!JSON.stringify(sent).includes("example.com/?") && !JSON.stringify(sent).includes("me@example.com"));
});

test("leaves out missing or unusable values", async () => {
    const { sent } = await visit("https://github.baker.is/", { headers: { Referer: "not a url" } });
    assert.ok(!("referrer" in sent[0].payload));
    assert.ok(!("ip" in sent[0].payload));
});

test("still redirects when Umami is down", async () => {
    const { response } = await visit("https://github.baker.is/", {
        send: async () => {
            throw new Error("down");
        },
    });
    assert.equal(response.status, 302);
});

test("doesn't report Do Not Track visitors or HEAD requests", async () => {
    const dnt = await visit("https://github.baker.is/", { headers: { DNT: "1" } });
    const head = await visit("https://github.baker.is/", { method: "HEAD" });
    assert.equal(dnt.response.status, 302);
    assert.equal(head.response.status, 302);
    assert.equal(dnt.sent.length + head.sent.length, 0);
});

test("returns 404 for any other host", async () => {
    for (const host of ["keif-github-io.pages.dev", "constructor.baker.is"]) {
        const { response, sent } = await visit(`https://${host}/`);
        assert.equal(response.status, 404);
        assert.equal(sent.length, 0);
    }
});

test("uses the same Umami website as the blog", async () => {
    const layout = readFileSync(new URL("../layouts/Layout.astro", import.meta.url), "utf8");
    const { sent } = await visit("https://github.baker.is/");
    assert.ok(layout.includes(`UMAMI_WEBSITE_ID = "${sent[0].payload.website}"`));
    assert.ok(layout.includes(`UMAMI_HOST = "${new URL(sent[0].target).origin}"`));
});
