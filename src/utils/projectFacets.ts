/**
 * Prototype: derive filterable facets from today's flat `tags` array so the
 * existing content collection needs no schema change.
 * ponytail: hand-kept lookup, replace with real frontmatter fields (Phase 2).
 */
export const FACETS = ["language", "stack", "platform", "status"] as const;
export type Facet = (typeof FACETS)[number];
export type Selection = Partial<Record<Facet, string[]>>;

const LANGUAGES = new Set(["typescript", "python", "swift"]);
const PLATFORMS = new Set(["web", "macos", "cli"]);
const STACK = new Set([
    "react",
    "express",
    "fastapi",
    "swiftui",
    "firebase",
    "redis",
    "sqlite",
    "socket.io",
    "sparkle",
    "yt-dlp",
]);

export interface FacetInput {
    title: string;
    description: string;
    tags: string[];
    status: string[];
}

export const facetsOf = ({ tags, status }: Pick<FacetInput, "tags" | "status">): Record<Facet, string[]> => {
    const t = tags.map((x) => x.toLowerCase());
    return {
        language: t.filter((x) => LANGUAGES.has(x)),
        stack: t.filter((x) => STACK.has(x)),
        platform: t.filter((x) => PLATFORMS.has(x)),
        status: [...status],
    };
};

/** OR within a facet, AND across facets, plus free-text over title, description and tags. */
export const matches = (p: FacetInput, sel: Selection, q = ""): boolean => {
    const f = facetsOf(p);
    const facetsOk = FACETS.every((k) => !sel[k]?.length || sel[k]!.some((v) => f[k].includes(v)));
    const needle = q.trim().toLowerCase();
    const textOk = !needle || [p.title, p.description, ...p.tags].join(" ").toLowerCase().includes(needle);
    return facetsOk && textOk;
};

export const parseSelection = (params: URLSearchParams): { sel: Selection; q: string } => ({
    sel: Object.fromEntries(FACETS.map((k) => [k, params.getAll(k)]).filter(([, v]) => v.length)),
    q: params.get("q") ?? "",
});

export const serializeSelection = (sel: Selection, q = ""): string => {
    const p = new URLSearchParams();
    for (const k of FACETS) for (const v of sel[k] ?? []) p.append(k, v);
    if (q.trim()) p.set("q", q.trim());
    return p.toString();
};

/** Only facets worth showing: a facet with a single value filters nothing. */
export const facetOptions = (items: FacetInput[]): Record<Facet, [string, number][]> =>
    Object.fromEntries(
        FACETS.map((k) => {
            const counts = new Map<string, number>();
            for (const p of items) for (const v of facetsOf(p)[k]) counts.set(v, (counts.get(v) ?? 0) + 1);
            return [k, [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))];
        })
    ) as Record<Facet, [string, number][]>;
