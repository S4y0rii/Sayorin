import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { marked } from 'marked';
import { getArticles } from '../lib/content';
import { getSiteConfig } from '../lib/site';

export async function GET(context: APIContext) {
  const site = getSiteConfig();
  const articles = await getArticles();

  const items = await Promise.all(
    articles.map(async (article) => ({
      title: article.title,
      pubDate: article.time,
      description: article.description,
      link: `/articles/${article.slug}`,
      content: await marked.parse(article.entry.body || ''),
    })),
  );

  return rss({
    title: site.title,
    description: site.description,
    site: context.site ?? site.url,
    items,
  });
}
