// Maps old URL tag patterns (as previously crawled by Google) to the canonical
// tag slug. Used by src/pages/tags/[tag]/[...page].astro to generate redirect
// routes from the old URL to the current canonical /tags/<slug>/.
//
// Right side must match slugifyTag output. Old kebab-case slugs from before
// tag slugs were lowercased (e.g. "dev-ops") are generated automatically from
// post tags, so they don't belong here. Entries that differ from a canonical
// slug (or each other) only by case are skipped by the route generator: on a
// case-insensitive filesystem they would overwrite the canonical page.
const legacyTagMap: Record<string, string> = {
    // Tags with dots/special characters
    "Socket.IO": "socket-io",
    "Node.js": "node-js",
    "next.js": "next-js",
    "Fly.io": "fly-io",

    // Tags with spaces
    "Tailwind CSS": "tailwind-css",
    "Spotify API": "spotify-api",
    "Image Optimization": "image-optimization",
    "Developer Experience": "developer-experience",

    // Tags with slashes
    "CI/CD": "ci-cd",

    // CamelCase/PascalCase tags
    ContextAPI: "contextapi",
    ReactJS: "reactjs",

    // Legacy tag that no longer exists (redirect to closest match)
    node: "node-js",
};

export default legacyTagMap;
