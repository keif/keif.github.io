import type { CollectionEntry } from "astro:content";
import getSortedPosts from "./getSortedPosts";
import { slugifyTags } from "./slugify";

const getPostsByTag = (posts: CollectionEntry<"blog">[], tag: string) =>
    getSortedPosts(posts.filter((post) => slugifyTags(post.data.tags).includes(tag)));

export default getPostsByTag;
