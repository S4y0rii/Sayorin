import fs from 'node:fs';
import path from 'node:path';
import { load as parseYaml } from 'js-yaml';

export interface SiteConfig {
  title: string;
  url: string;
  description: string;
  defaultOgImage: string;
  author: string;
  footerText: string;
}

const DEFAULT_SITE: SiteConfig = {
  title: "S4y0rii's Blog",
  url: 'https://example.com',
  description: '',
  defaultOgImage: './images/default-og.png',
  author: 'S4y0rii',
  footerText: '',
};

let cachedConfig: SiteConfig | null = null;

export function getContentRoot(): string {
  return path.resolve(process.cwd(), 'src/content-link');
}

export function getSiteConfig(): SiteConfig {
  if (cachedConfig) return cachedConfig;

  const siteYamlPath = path.join(getContentRoot(), 'site.yaml');
  if (!fs.existsSync(siteYamlPath)) {
    cachedConfig = DEFAULT_SITE;
    return cachedConfig;
  }

  const raw = fs.readFileSync(siteYamlPath, 'utf8');
  const parsed = (parseYaml(raw) as Partial<SiteConfig> | null) || {};

  cachedConfig = {
    title: parsed.title || DEFAULT_SITE.title,
    url: (parsed.url || DEFAULT_SITE.url).replace(/\/+$/, ''),
    description: parsed.description ?? DEFAULT_SITE.description,
    defaultOgImage: parsed.defaultOgImage || DEFAULT_SITE.defaultOgImage,
    author: parsed.author || DEFAULT_SITE.author,
    footerText: parsed.footerText ?? DEFAULT_SITE.footerText,
  };

  return cachedConfig;
}

export function toAbsoluteUrl(pathname: string): string {
  if (/^https?:\/\//i.test(pathname)) return pathname;
  const site = getSiteConfig();
  return new URL(pathname, `${site.url}/`).toString();
}
