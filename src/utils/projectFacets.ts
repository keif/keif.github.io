/** Filtering for /projects. Imported by the client script, so keep it free of zod and astro imports. */
export const FACETS = ["language", "stack", "platform", "status"] as const;
export type Facet = (typeof FACETS)[number];
export type Selection = Partial<Record<Facet, string[]>>;
export type FilterItem = { facets: Record<Facet, string[]>; text: string };

/** Nine lifecycle stages collapse to three buckets for visitors (card pill and status filter). */
export const BUCKET = {
    concept: "In progress",
    prototype: "In progress",
    development: "In progress",
    alpha: "In progress",
    beta: "In progress",
    released: "Available",
    mature: "Available",
    maintenance: "Inactive",
    archived: "Inactive",
} as const;

export interface ProjectData {
    title: string;
    description: string;
    tags?: string[];
    status?: string[];
    lifecycle?: keyof typeof BUCKET;
    technologies?: { languages?: string[]; frameworks?: string[]; data?: string[] };
    platforms?: string[];
}

export const toFilterItem = (d: ProjectData): FilterItem => {
    const { languages = [], frameworks = [], data = [] } = d.technologies ?? {};
    const facets = {
        language: languages,
        stack: [...frameworks, ...data],
        platform: d.platforms ?? [],
        status: d.lifecycle ? [BUCKET[d.lifecycle]] : (d.status ?? []),
    };
    const words = [d.title, d.description, ...(d.tags ?? []), ...languages, ...facets.stack, ...facets.platform];
    return { facets, text: words.join(" ").toLowerCase() };
};

/** OR within a facet, AND across facets, plus free text. */
export const matches = ({ facets, text }: FilterItem, sel: Selection, q = ""): boolean =>
    FACETS.every((k) => !sel[k]?.length || sel[k]!.some((v) => facets[k].includes(v))) &&
    text.includes(q.trim().toLowerCase());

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

/** The query string to save: filter keys are replaced, anything else (utm_*) is left alone. */
export const mergeQuery = (search: string, sel: Selection, q = ""): string => {
    const p = new URLSearchParams(search);
    for (const k of [...FACETS, "q"]) p.delete(k);
    for (const [k, v] of new URLSearchParams(serializeSelection(sel, q))) p.append(k, v);
    return p.toString();
};

/** Values with counts, most common first. */
export const facetOptions = (items: FilterItem[]): Record<Facet, [string, number][]> =>
    Object.fromEntries(
        FACETS.map((k) => {
            const counts = new Map<string, number>();
            for (const item of items) for (const v of item.facets[k]) counts.set(v, (counts.get(v) ?? 0) + 1);
            return [k, [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))];
        })
    ) as Record<Facet, [string, number][]>;
