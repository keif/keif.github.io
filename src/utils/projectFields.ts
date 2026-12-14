import { z } from "astro/zod";

/** Optional registry fields added in Phase 1 (docs/project-portfolio/project-registry.md). All additive. */
export const LIFECYCLES = [
    "concept",
    "prototype",
    "development",
    "alpha",
    "beta",
    "released",
    "mature",
    "maintenance",
    "archived",
] as const;
export const PLATFORMS = ["web", "macos", "ios", "android", "windows", "linux", "cli", "api"] as const;

/** http(s) only: `z.url()` alone accepts javascript: and data: URLs, which end up in href attributes. */
const url = z.string().pipe(z.url({ protocol: /^https?$/ }));

export const registryFields = {
    lifecycle: z.enum(LIFECYCLES).optional(),
    license: z.enum(["open-source", "source-available", "proprietary"]).optional(),
    technologies: z
        .object({
            languages: z.array(z.string()).default([]),
            frameworks: z.array(z.string()).default([]),
            data: z.array(z.string()).default([]),
        })
        .default({ languages: [], frameworks: [], data: [] }),
    platforms: z.array(z.enum(PLATFORMS)).default([]),
    links: z
        .object({
            repository: url.optional(),
            website: url.optional(),
            demo: url.optional(),
            documentation: url.optional(),
            appStore: url.optional(),
            googlePlay: url.optional(),
            support: url.optional(),
        })
        .default({}),
    repositoryPrivate: z.boolean().optional(),
};

type Rules = {
    license?: string;
    lifecycle?: string;
    repositoryPrivate?: boolean;
    links: { repository?: string; website?: string; appStore?: string; googlePlay?: string };
};

/** Cross-field rules; pass to `.superRefine`. */
export const registryRules = (d: Rules, ctx: z.RefinementCtx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    if (d.repositoryPrivate && d.links.repository)
        issue("links.repository must be omitted when repositoryPrivate is true");
    if (d.license === "open-source" && !d.links.repository) issue("license: open-source requires links.repository");
    const l = d.links;
    if (
        (d.lifecycle === "released" || d.lifecycle === "mature") &&
        !(l.website || l.appStore || l.googlePlay || l.repository)
    )
        issue("released/mature projects need a website, store or repository link");
};
