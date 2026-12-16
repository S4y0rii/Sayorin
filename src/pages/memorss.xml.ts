import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { marked } from 'marked';
import { getMemos } from '../lib/content';
import { getSiteConfig } from '../lib/site';
import { extractPlainExcerpt } from '../lib/text';
import { formatYmdHm } from '../lib/time';

export async function GET(context: APIContext) {
  const site = getSiteConfig();
  const memos = await getMemos();

  const items = await Promise.all(
    memos.map(async (memo) => ({
      title: `Memo ${formatYmdHm(memo.time)}`,
      pubDate: memo.time,
      description: extractPlainExcerpt(memo.entry.body || '', 50),
      link: `/memos#memo-${memo.id}`,
      content: await marked.parse(memo.entry.body || ''),
    })),
  );

  return rss({
    title: `${site.title} · Memos`,
    description: `${site.title} 碎碎念动态`,
    site: context.site ?? site.url,
    items,
  });
}
