// Umami data-before-send hook (see Layout.astro). Keeps only utm_* query parameters and drops the
// hash, so campaign tags from the UTM builder still reach Umami but nothing else in the URL does.
window.umamiKeepUtm = function (type, payload) {
    try {
        const url = new URL(payload.url, location.origin);
        const keep = new URLSearchParams();
        url.searchParams.forEach((value, key) => {
            if (key.startsWith("utm_")) keep.append(key, value);
        });
        const query = keep.toString();
        payload.url = (/^https?:/.test(payload.url) ? url.origin : "") + url.pathname + (query ? `?${query}` : "");
    } catch {
        payload.url = String(payload.url).split(/[?#]/)[0];
    }
    return payload;
};
