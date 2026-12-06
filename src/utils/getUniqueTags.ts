import type { CollectionEntry } from "astro:content";
import { pickTagName, slugifyTag } from "./slugify";
import postFilter from "./postFilter";

interface Tag {
    tag: string;
    tagName: string;
    count: number;
}

const getUniqueTags = (posts: CollectionEntry<"blog">[]) => {
    const filteredPosts = posts.filter(postFilter);
    const tagCounts = new Map<string, { spellings: Map<string, number>; count: number }>();

    for (const post of filteredPosts) {
        const seenInThisPost = new Set<string>();
        for (const rawTag of post.data.tags) {
            const slug = slugifyTag(rawTag);
            if (seenInThisPost.has(slug)) continue;
            seenInThisPost.add(slug);
            const entry = tagCounts.get(slug) ?? { spellings: new Map<string, number>(), count: 0 };
            entry.count += 1;
            entry.spellings.set(rawTag, (entry.spellings.get(rawTag) ?? 0) + 1);
            tagCounts.set(slug, entry);
        }
    }

    const tags: Tag[] = Array.from(tagCounts.entries())
        .map(([slug, { spellings, count }]) => ({ tag: slug, tagName: pickTagName(spellings), count }))
        .sort((a, b) => a.tag.localeCompare(b.tag));

    return tags;
};

export default getUniqueTags;
