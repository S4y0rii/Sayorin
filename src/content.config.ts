import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const timeSchema = z.union([z.date(), z.string()]);

const articles = defineCollection({
  loader: glob({
    base: './src/content-link/articles',
    pattern: '**/*.md',
    generateId: ({ entry }) => entry.replace(/\.md$/i, ''),
  }),
  schema: z.object({
    title: z.string(),
    time: timeSchema,
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(true),
    description: z.string().optional(),
    // 兼容可能误写为复数 descriptions 的情况
    descriptions: z.string().optional(),
    updated: timeSchema.optional(),
    cover: z.string().optional(),
    pinned: z.boolean().default(false),
  }),
});

const memos = defineCollection({
  loader: glob({
    base: './src/content-link/memos',
    pattern: '**/*.md',
    generateId: ({ entry }) => entry.replace(/\.md$/i, ''),
  }),
  schema: z.object({
    time: timeSchema.optional(),
    draft: z.boolean().default(false),
  }),
});

const singles = defineCollection({
  loader: glob({
    base: './src/content-link',
    pattern: '{index,intro}.md',
    generateId: ({ entry }) => entry.replace(/\.md$/i, ''),
  }),
  schema: z.object({
    name: z.string().optional(),
    avatar: z.string().optional(),
    bio: z.union([z.array(z.string()), z.string()]).optional(),
  }),
});

export const collections = {
  articles,
  memos,
  singles,
};
