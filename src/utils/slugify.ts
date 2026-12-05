import kebabcase from "lodash.kebabcase";

export const slugifyStr = (str: string) => kebabcase(str);

// Tag slugs are lowercased before kebab-casing so every casing of a tag
// ("DevOps", "devops", "JavaScript") maps to one URL. Plain kebabcase splits
// camelCase ("DevOps" -> "dev-ops"), which split tag listings by casing.
export const slugifyTag = (tag: string) => kebabcase(tag.toLowerCase());

export const slugifyTags = (tags: string[]) => tags.map(slugifyTag);
