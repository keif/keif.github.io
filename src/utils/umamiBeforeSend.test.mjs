import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../../public/umami-before-send.js", import.meta.url), "utf8");

// A fresh hook per test, as on a full page load.
function load() {
    const window = {};
    runInNewContext(source, { window, location: { origin: "https://baker.is" }, URL, URLSearchParams });
    return (payload, type = "event") => window.umamiKeepUtm(type, payload);
}

test("keeps only utm_* parameters on url and referrer", () => {
    const sent = load()({
        url: "https://baker.is/posts/a?utm_source=x&q=secret#top",
        referrer: "/search?q=secret",
    });
    assert.equal(sent.url, "https://baker.is/posts/a?utm_source=x");
    assert.equal(sent.referrer, "/search");
});

test("filters an external referrer's query", () => {
    const sent = load()({ url: "/", referrer: "https://example.com/find?q=<script>'--#x" });
    assert.equal(sent.referrer, "https://example.com/find");
});

test("leaves an empty or missing referrer alone", () => {
    assert.equal(load()({ url: "/", referrer: "" }).referrer, "");
    assert.equal(load()({ url: "/", referrer: undefined }).referrer, undefined);
});

test("cuts the query from a value that cannot be parsed", () => {
    assert.equal(load()({ url: "http://[bad?q=secret" }).url, "http://[bad");
});

test("drops repeat pageviews while the query changes", () => {
    const send = load();
    assert.ok(send({ url: "/search" }));
    assert.equal(send({ url: "/search?q=a" }), false);
    assert.equal(send({ url: "/search?q=ab" }), false);
    assert.ok(send({ url: "/projects" }));
    assert.ok(send({ url: "/search" }));
});

test("never drops custom events or other payload types", () => {
    const send = load();
    send({ url: "/projects" });
    assert.ok(send({ url: "/projects", name: "project_link_clicked" }));
    assert.ok(send({ url: "/projects", name: "project_link_clicked" }));
    assert.ok(send({ url: "/projects" }, "identify"));
});
