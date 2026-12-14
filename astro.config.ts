import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import {
    transformerNotationDiff,
    transformerNotationHighlight,
    transformerNotationWordHighlight,
} from "@shikijs/transformers";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField, fontProviders } from "astro/config";
import remarkCollapse from "remark-collapse";
import remarkToc from "remark-toc";
import { SITE } from "./src/config";
import { transformerFileName } from "./src/utils/transformers/fileName";

// https://astro.build/config
export default defineConfig({
    site: SITE.website,
    integrations: [
        mdx(),
        sitemap({
            filter: (page) => (SITE.showArchives || !page.endsWith("/archives")) && !page.includes("/by-date/"),
        }),
    ],
    markdown: {
        // Stay on the unified pipeline (Astro 7 defaults to Sätteri) so remark-toc / remark-collapse keep working.
        processor: unified({
            remarkPlugins: [remarkToc, [remarkCollapse, { test: "Table of contents" }]],
        }),
        shikiConfig: {
            // For more themes, visit https://shiki.style/themes
            themes: { light: "min-light", dark: "night-owl" },
            defaultColor: false,
            wrap: false,
            transformers: [
                transformerFileName({ style: "v2", hideDot: false }),
                transformerNotationHighlight(),
                transformerNotationWordHighlight(),
                transformerNotationDiff({ matchAlgorithm: "v3" }),
            ],
        },
    },
    vite: {
        plugins: [tailwindcss()],
        optimizeDeps: {
            exclude: ["@resvg/resvg-js"],
        },
    },
    // Downloaded at build time and served from this site
    fonts: [
        {
            name: "Schibsted Grotesk",
            cssVariable: "--font-schibsted",
            provider: fontProviders.fontsource(),
            weights: ["400 900"],
            styles: ["normal", "italic"],
            fallbacks: ["sans-serif"],
        },
        {
            name: "JetBrains Mono",
            cssVariable: "--font-jetbrains",
            provider: fontProviders.fontsource(),
            weights: ["100 800"],
            styles: ["normal"],
            fallbacks: ["monospace"],
        },
    ],
    image: {
        responsiveStyles: true,
        layout: "constrained",
    },
    env: {
        schema: {
            PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
                access: "public",
                context: "client",
                optional: true,
            }),
            // Self-hosted Umami. Both must be set or no tracker loads.
            PUBLIC_UMAMI_HOST: envField.string({
                access: "public",
                context: "client",
                optional: true,
            }),
            PUBLIC_UMAMI_WEBSITE_ID: envField.string({
                access: "public",
                context: "client",
                optional: true,
            }),
            // Optional tracker file name on the Umami host; defaults to script.js.
            PUBLIC_UMAMI_SCRIPT_NAME: envField.string({
                access: "public",
                context: "client",
                optional: true,
            }),
        },
    },
});
