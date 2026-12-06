import kebabcase from "lodash.kebabcase";

export const slugifyStr = (str: string) => kebabcase(str);

// Tag slugs are lowercased before kebab-casing so every casing of a tag
// ("DevOps", "devops", "JavaScript") maps to one URL. Plain kebabcase splits
// camelCase ("DevOps" -> "dev-ops"), which split tag listings by casing.
export const slugifyTag = (tag: string) => kebabcase(tag.toLowerCase());

export const slugifyTags = (tags: string[]) => tags.map(slugifyTag);

// Loose match key for a tag or slug: lowercase, accents stripped, and every
// non-alphanumeric dropped, so "Web3", "web-3" and "Node.js"/"node-js" agree.
// The 404 page's inline script repeats this expression; keep them in sync.
export const tagKey = (str: string) =>
    str
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

// Label for a tag written several ways: the spelling most posts use, and on a
// tie the one with capitals ("DevOps" over "devops"), else the first seen.
export const pickTagName = (spellings: Map<string, number>) =>
    [...spellings].reduce((best, cur) => {
        if (cur[1] !== best[1]) return cur[1] > best[1] ? cur : best;
        const hasCaps = (s: string) => s !== s.toLowerCase();
        return hasCaps(cur[0]) && !hasCaps(best[0]) ? cur : best;
    })[0];
