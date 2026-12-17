// Umami data-before-send hook (see Layout.astro).
// - URL and referrer keep only utm_* query parameters and lose the hash, so campaign tags from the UTM
//   builder still reach Umami but nothing else (such as /search?q=...) does.
// - A pageview whose filtered URL matches the previous one is dropped: the tracker counts every
//   history.replaceState, which search and filter pages call while the reader types.
(function () {
    function keepUtm(value) {
        if (!value) return value;
        try {
            const url = new URL(value, location.origin);
            const keep = new URLSearchParams();
            url.searchParams.forEach((v, key) => {
                if (key.startsWith("utm_")) keep.append(key, v);
            });
            const query = keep.toString();
            return (/^https?:/.test(value) ? url.origin : "") + url.pathname + (query ? `?${query}` : "");
        } catch {
            return String(value).split(/[?#]/)[0];
        }
    }

    let lastPageview;
    window.umamiKeepUtm = function (type, payload) {
        payload.url = keepUtm(payload.url);
        payload.referrer = keepUtm(payload.referrer);
        // Custom events have a name; pageviews do not.
        if (type === "event" && !payload.name) {
            if (payload.url === lastPageview) return false;
            lastPageview = payload.url;
        }
        return payload;
    };
})();
