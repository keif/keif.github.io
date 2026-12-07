import type { CollectionEntry } from "astro:content";

/** Published projects: featured first, then newest launch first. */
const sortProjects = (projects: CollectionEntry<"projects">[]) =>
    projects
        .filter(({ data }) => !data.draft)
        .sort(
            (a, b) =>
                Number(b.data.featured ?? false) - Number(a.data.featured ?? false) ||
                b.data.launchDate.valueOf() - a.data.launchDate.valueOf()
        );

export default sortProjects;
