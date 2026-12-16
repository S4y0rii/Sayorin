import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { load as parseYaml } from 'js-yaml';
import remarkGithubCallouts from './src/plugins/remark-github-callouts.mjs';
import rehypeExternalLinks from './src/plugins/rehype-external-links.mjs';
import rehypeImageFigures from './src/plugins/rehype-image-figures.mjs';

function readSiteUrl() {
  const siteYaml = path.resolve(process.cwd(), 'src/content-link/site.yaml');
  if (!fs.existsSync(siteYaml)) return 'https://example.com';
  try {
    const data = parseYaml(fs.readFileSync(siteYaml, 'utf8'));
    if (data && typeof data === 'object' && typeof data.url === 'string' && data.url.trim()) {
      return data.url.trim().replace(/\/+$/, '');
    }
  } catch {
    // 回退默认占位域名
  }
  return 'https://example.com';
}

const siteUrl = readSiteUrl();

export default defineConfig({
  site: siteUrl,
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
    processor: unified({
      remarkPlugins: [remarkGithubCallouts],
      rehypePlugins: [
        [rehypeExternalLinks, { siteUrl }],
        rehypeImageFigures,
      ],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
    server: {
      fs: {
        allow: [
          process.cwd(),
          path.resolve(process.cwd(), '../blog-content'),
        ],
      },
    },
  },
});
