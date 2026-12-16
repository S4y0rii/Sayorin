import fs from 'node:fs';
import path from 'node:path';
import { load as parseYaml } from 'js-yaml';
import { getContentRoot } from './site';

export interface RawFlink {
  github: string;
  blog: string;
  name?: string;
  bio?: string;
  avatar?: string;
}

export interface ResolvedFlink {
  github: string;
  username: string;
  blog: string;
  name: string;
  bio: string;
  avatarSrc: string | null;
}

interface GithubUserResponse {
  login?: string;
  name?: string | null;
  bio?: string | null;
  avatar_url?: string;
}

const PUBLIC_FLINKS_DIR = path.resolve(process.cwd(), 'public/_flinks');
const DIST_FLINKS_DIR = path.resolve(process.cwd(), 'dist/_flinks');
const DEV_CACHE_FILE = path.resolve(process.cwd(), '.astro/flinks-cache.json');

function extractGithubUsername(url: string): string {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    return parts[0] || '';
  } catch {
    return url.replace(/^@/, '').trim();
  }
}

function readDevCache(): Record<string, GithubUserResponse> {
  if (!import.meta.env.DEV) return {};
  try {
    if (fs.existsSync(DEV_CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(DEV_CACHE_FILE, 'utf8'));
    }
  } catch {
    // 忽略损坏的本地开发缓存
  }
  return {};
}

function writeDevCache(cache: Record<string, GithubUserResponse>) {
  if (!import.meta.env.DEV) return;
  try {
    fs.mkdirSync(path.dirname(DEV_CACHE_FILE), { recursive: true });
    fs.writeFileSync(DEV_CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch {
    // 忽略缓存写入错误
  }
}

async function fetchGithubUser(
  username: string,
  cache: Record<string, GithubUserResponse>,
): Promise<GithubUserResponse | null> {
  if (!username) return null;
  if (cache[username]) return cache[username];

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'S4y0rii-blog-builder',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GithubUserResponse;
    cache[username] = data;
    return data;
  } catch {
    return null;
  }
}

function guessExtension(contentType: string | null): string {
  if (!contentType) return 'png';
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg';
  if (contentType.includes('webp')) return 'webp';
  if (contentType.includes('gif')) return 'gif';
  return 'png';
}

async function downloadAvatarLocally(username: string, avatarUrl: string): Promise<string | null> {
  if (!username || !avatarUrl) return null;
  fs.mkdirSync(PUBLIC_FLINKS_DIR, { recursive: true });

  // dev 模式下若已有本地缓存头像直接复用，加快热重载
  if (import.meta.env.DEV) {
    const existing = fs
      .readdirSync(PUBLIC_FLINKS_DIR)
      .find((f) => f.startsWith(`${username}.`));
    if (existing) {
      return `/_flinks/${existing}`;
    }
  }

  try {
    const sizedUrl = avatarUrl.includes('?') ? `${avatarUrl}&s=160` : `${avatarUrl}?s=160`;
    const res = await fetch(sizedUrl, {
      headers: { 'User-Agent': 'S4y0rii-blog-builder' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const ext = guessExtension(res.headers.get('content-type'));
    const filename = `${username}.${ext}`;
    const buffer = Buffer.from(await res.arrayBuffer());

    // 写入 public/_flinks（供 dev 模式使用）
    fs.writeFileSync(path.join(PUBLIC_FLINKS_DIR, filename), buffer);

    // 生产构建时 Astro 已在页面渲染前完成 public/ 拷贝，因此同步写入 dist/_flinks
    if (!import.meta.env.DEV) {
      fs.mkdirSync(DIST_FLINKS_DIR, { recursive: true });
      fs.writeFileSync(path.join(DIST_FLINKS_DIR, filename), buffer);
    }

    return `/_flinks/${filename}`;
  } catch {
    return null;
  }
}

export async function getFlinks(): Promise<ResolvedFlink[]> {
  const flinksPath = path.join(getContentRoot(), 'flinks.yaml');
  if (!fs.existsSync(flinksPath)) return [];

  const raw = fs.readFileSync(flinksPath, 'utf8');
  const parsed = parseYaml(raw);
  if (!Array.isArray(parsed)) return [];

  const items = parsed as RawFlink[];
  const cache = readDevCache();
  const resolved: ResolvedFlink[] = [];

  for (const item of items) {
    if (!item?.github || !item?.blog) continue;
    const username = extractGithubUsername(item.github);
    const ghUser = await fetchGithubUser(username, cache);

    const remoteAvatar = item.avatar || ghUser?.avatar_url || '';
    let avatarSrc: string | null = null;
    if (remoteAvatar) {
      if (/^https?:\/\//i.test(remoteAvatar)) {
        avatarSrc = await downloadAvatarLocally(username, remoteAvatar);
      } else {
        avatarSrc = remoteAvatar;
      }
    }

    resolved.push({
      github: item.github,
      username,
      blog: item.blog,
      name: item.name || ghUser?.name || ghUser?.login || username,
      bio: item.bio ?? ghUser?.bio ?? '',
      avatarSrc,
    });
  }

  writeDevCache(cache);
  return resolved;
}
