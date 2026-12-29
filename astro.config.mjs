/*
    *  -----------------------------------------------------  *
    *  -----  astro.config.mjs  --  /astro.config.mjs  -----  *
    *  -----------------------------------------------------  *
 */

// @ts-check

import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import vue from "@astrojs/vue";
import { defineConfig, envField, fontProviders } from "astro/config";


/** - `url pública del sitio; en Cloudflare se pasa SITE al build` */
const site = process.env.SITE ?? "https://example.com";

/** - `base path del sitio; en este Worker es /` */
const base = process.env.BASE ?? "/";

/**
 * ------------------------------
 * -----  `defineConfig()`  -----
 * ------------------------------
 * Definir la configuración principal de Astro.
 */
export default defineConfig({
    site,
    base,
    integrations: [mdx(), sitemap(), vue()],

    //output: "server",

    adapter: cloudflare({
        /** Evita conflicto @astrojs/vue resolve.external vs validación del plugin de Cloudflare en prerender. */
        prerenderEnvironment: "node",
    }),

    //  -----  DATABASE_URL es secreto de servidor: no se inlinea en el bundle  -----
    env: {
        schema: {
            DATABASE_URL: envField.string({
                context: "server",
                access: "secret",
            }),
        },
    },

    fonts: [
        {
            provider: fontProviders.local(),
            name: "Atkinson",
            cssVariable: "--font-atkinson",
            fallbacks: ["sans-serif"],
            options: {
                variants: [
                    {
                        src: ["./src/assets/fonts/atkinson-regular.woff"],
                        weight: 400,
                        style: "normal",
                        display: "swap",
                    },
                    {
                        src: ["./src/assets/fonts/atkinson-bold.woff"],
                        weight: 700,
                        style: "normal",
                        display: "swap",
                    },
                ],
            },
        },
    ],
});
