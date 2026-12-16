import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { resolveDescription } from './text';
import {
  getCstDateParts,
  isEntryVisible,
  parseMemoTimeFromId,
  parseTimeValue,
} from './time';

export interface ArticleItem {
  entry: CollectionEntry<'articles'>;
  slug: string;
  title: string;
  time: Date;
  year: number;
  updated?: Date;
  tags: string[];
  draft: boolean;
  description: string;
  cover?: string;
  pinned: boolean;
}

export interface MemoItem {
  entry: CollectionEntry<'memos'>;
  id: string;
  time: Date;
  year: number;
  draft: boolean;
}

export async function getArticles(): Promise<ArticleItem[]> {
  const raw = await getCollection('articles');

  return raw
    .filter((entry) => isEntryVisible(entry.data.draft))
    .map((entry) => {
      const time = parseTimeValue(entry.data.time);
      const updated = entry.data.updated ? parseTimeValue(entry.data.updated) : undefined;
      const explicitDesc = entry.data.description ?? entry.data.descriptions;
      const description = resolveDescription(explicitDesc, entry.body || '');

      return {
        entry,
        slug: entry.id,
        title: entry.data.title,
        time,
        year: getCstDateParts(time).year,
        updated,
        tags: entry.data.tags ?? [],
        draft: Boolean(entry.data.draft),
        description,
        cover: entry.data.cover,
        pinned: Boolean(entry.data.pinned),
      };
    })
    .sort((a, b) => b.time.getTime() - a.time.getTime());
}

export async function getMemos(): Promise<MemoItem[]> {
  const raw = await getCollection('memos');

  return raw
    .filter((entry) => isEntryVisible(entry.data.draft))
    .map((entry) => {
      // 有 YAML time 字段则覆盖默认；否则隐式从文件名时间戳按 +08:00 解析
      const time = entry.data.time
        ? parseTimeValue(entry.data.time)
        : parseMemoTimeFromId(entry.id);

      return {
        entry,
        id: entry.id,
        time,
        year: getCstDateParts(time).year,
        draft: Boolean(entry.data.draft),
      };
    })
    .sort((a, b) => b.time.getTime() - a.time.getTime());
}

export async function getSinglePage(id: 'index' | 'intro') {
  return getEntry('singles', id);
}
