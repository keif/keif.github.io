// Short links: <name>.baker.is redirects to the address below. See vanity-redirects/README.md.
const LINKS = {
    linkedin: "https://www.linkedin.com/in/keithbaker/",
    github: "https://github.com/keif",
};

const UMAMI_URL = "https://analytics.fullybakedlabs.com/api/send";
// Same Umami website as the blog (src/layouts/Layout.astro).
const UMAMI_WEBSITE_ID = "47be2496-66c8-4e4e-a772-fa28a13e69d7";

/** The address without its query or hash, or undefined if there isn't a usable one. */
function cleanReferrer(value) {
    try {
        const url = new URL(value);
        return url.origin === "null" ? undefined : url.origin + url.pathname;
    } catch {
        return undefined;
    }
}

/** Reports the click to Umami. Never throws, so analytics can't break a redirect. */
async function trackClick(request, name, hostname) {
    try {
        await fetch(UMAMI_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                type: "event",
                payload: {
                    website: UMAMI_WEBSITE_ID,
                    hostname,
                    url: `/out/${name}`,
                    name: "short_link_clicked",
                    data: { link: name },
                    referrer: cleanReferrer(request.headers.get("Referer")),
                    // The visitor's own values. Without them Umami would see one Cloudflare server as everyone.
                    ip: request.headers.get("CF-Connecting-IP") ?? undefined,
                    userAgent: request.headers.get("User-Agent") ?? undefined,
                },
            }),
            signal: AbortSignal.timeout(5000),
        });
    } catch {
        // A lost click is fine; a broken link isn't.
    }
}

export function onRequest(context) {
    const { request } = context;
    const { hostname } = new URL(request.url);
    const name = hostname.split(".")[0];
    if (!Object.hasOwn(LINKS, name)) return new Response("Not Found", { status: 404 });

    // Bots are left to Umami, which drops them by User-Agent.
    if (request.method === "GET" && request.headers.get("DNT") !== "1") {
        context.waitUntil(trackClick(request, name, hostname));
    }

    // no-store, so a repeat visit reaches this function and gets counted.
    return new Response(null, { status: 302, headers: { Location: LINKS[name], "Cache-Control": "no-store" } });
}
