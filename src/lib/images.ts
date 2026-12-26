import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/**
 * 通过 Vite 静态导入 content-link/images 下的全部图片，
 * 让相对路径（如 ./images/avatar.png、../images/arti-foo/cover.png）能够享受 Astro 原生图片优化。
 */
const contentImages = import.meta.glob<{ default: ImageMetadata }>(
  '/src/content-link/images/**/*.{png,jpg,jpeg,webp,avif,gif,svg}',
  { eager: true },
);

export function resolveContentImage(rawPath?: string): ImageMetadata | string | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;

  // 外链（如未来迁移至 Cloudflare R2）原样返回
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  // 将 ../images/xxx 或 ./images/xxx 归一化为 /src/content-link/images/xxx
  const normalized = trimmed
    .replace(/^\.\.\//, '')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '');

  const key = `/src/content-link/${normalized}`;
  const mod = contentImages[key];
  return mod?.default ?? null;
}

export async function resolveImagePublicSrc(
  rawPath?: string,
  width?: number,
): Promise<string | null> {
  const resolved = resolveContentImage(rawPath);
  if (!resolved) return null;
  if (typeof resolved === 'string') return resolved;

  const optimized = await getImage(
    width ? { src: resolved, width } : { src: resolved },
  );
  return optimized.src;
}
