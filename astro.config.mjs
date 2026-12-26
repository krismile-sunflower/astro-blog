import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from "@astrojs/preact";
import { remarkReadingTime } from './remark-reading-time.mjs';
import tailwind from "@astrojs/tailwind";
import icon from "astro-icon";
import pagefind from "astro-pagefind";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://astro-blog-gamma-eight.vercel.app",
  prefetch: true,
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'dracula',
      },
      langs: [],
      wrap: true,
      transformers: []
    },
    gfm: true,
    remarkPlugins: [remarkReadingTime]
  },
  integrations: [preact({
    compat: true
  }), mdx(), tailwind(), icon({
    iconDir: "src/icons"
  }), sitemap({
    filter: (page) => !page.endsWith('/offline/')
  }), pagefind()],
  experimental: {

  }
});