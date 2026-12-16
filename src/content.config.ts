import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { SITE } from "@/config";
import { registryFields, registryRules } from "@/utils/projectFields";

export const BLOG_PATH = "src/data/blog";
export const PROJECTS_PATH = "src/data/projects";
export const MEETUPS_PATH = "src/data/meetups";
export const OVERTHINKING_PATH = "src/data/overthinking";

const blog = defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
    schema: ({ image }) =>
        z.object({
            author: z.string().default(SITE.author),
            canonicalURL: z.string().optional(),
            description: z.string(),
            draft: z.boolean().optional(),
            evergreen: z.boolean().optional(),
            featured: z.boolean().optional(),
            hideEditPost: z.boolean().optional(),
            modDatetime: z.date().optional().nullable(),
            ogImage: image().or(z.string()).optional(),
            pubDatetime: z.date(),
            slug: z.string().optional(),
            tags: z.array(z.string()).default(["others"]),
            timezone: z.string().optional(),
            title: z.string(),
            aliases: z.array(z.string()).optional(),
        }),
});

const projects = defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${PROJECTS_PATH}` }),
    schema: () =>
        z
            .object({
                title: z.string(),
                slug: z.string().optional(),
                description: z.string(),
                url: z.string().url(),
                // Override URL used by scripts/capture-project-screenshots.js. Set
                // when `url` is a canonical link that isn't useful to screenshot
                // (e.g., a GitHub repo) and the actual UI lives somewhere local.
                screenshotUrl: z.string().url().optional(),
                image: z.string().optional(),
                tags: z.array(z.string()).default([]),
                launchDate: z.date(),
                status: z.array(z.enum(["launched", "archived", "beta"])).default(["beta"]),
                draft: z.boolean().optional(),
                // Shown large on the homepage and at the top of /projects
                featured: z.boolean().optional(),
                relatedPosts: z.array(z.string()).optional(),
                // Structured registry fields. `url`, `status` and `tags` are legacy until every record sets these.
                ...registryFields,
            })
            .superRefine(registryRules),
});

const meetups = defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${MEETUPS_PATH}` }),
    schema: () =>
        z.object({
            title: z.string(),
            slug: z.string().optional(),
            description: z.string(),
            url: z.string().url().optional(),
            location: z.string(),
            frequency: z.string().optional(),
            tags: z.array(z.string()).default([]),
            active: z.boolean().default(true),
            draft: z.boolean().optional(),
            sourceUrl: z.string().url().optional(),
            sourceAuthor: z.string().optional(),
        }),
});

const overthinking = defineCollection({
    loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${OVERTHINKING_PATH}` }),
    schema: () =>
        z.object({
            title: z.string(),
            description: z.string(),
            pubDatetime: z.date(),
            modDatetime: z.date().optional().nullable(),
            slug: z.string().optional(),
            draft: z.boolean().optional(),
            tags: z.array(z.string()).default([]),
        }),
});

export const collections = { blog, projects, meetups, overthinking };
