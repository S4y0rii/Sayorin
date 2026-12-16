/**
 * 统一以东八区（UTC+8）解析与格式化时间，避免 CI 构建机 UTC 时区导致日期偏移一天。
 */

const CST_OFFSET_MS = 8 * 3_600_000;

export interface CstDateParts {
  year: number;
  yearStr: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
}

export function getCstDateParts(date: Date): CstDateParts {
  const shifted = new Date(date.getTime() + CST_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = shifted.getUTCFullYear();
  return {
    year,
    yearStr: String(year),
    month: pad(shifted.getUTCMonth() + 1),
    day: pad(shifted.getUTCDate()),
    hour: pad(shifted.getUTCHours()),
    minute: pad(shifted.getUTCMinutes()),
    second: pad(shifted.getUTCSeconds()),
  };
}

export function formatYmd(date: Date): string {
  const p = getCstDateParts(date);
  return `${p.yearStr}-${p.month}-${p.day}`;
}

export function formatYmdHm(date: Date): string {
  const p = getCstDateParts(date);
  return `${p.yearStr}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

export function formatMemoDateParts(date: Date): { year: string; md: string } {
  const p = getCstDateParts(date);
  return {
    year: p.yearStr,
    md: `${p.month}/${p.day}`,
  };
}

/**
 * 解析带时区或不带时区的时间值；若不带时区则默认按 +08:00 处理。
 */
export function parseTimeValue(input: Date | string): Date {
  if (input instanceof Date) return input;
  const trimmed = String(input).trim();
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = hasTz ? trimmed : `${trimmed.replace(' ', 'T')}+08:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`无法解析时间字段："${input}"`);
  }
  return parsed;
}

/**
 * 从 Memo 文件名隐式解析东八区时间（非透明规则，已文档化于 README.md）：
 *   - YYYY-MM-DD-HHmmss -> YYYY-MM-DDTHH:mm:ss+08:00
 *   - YYYY-MM-DD-HHmm   -> YYYY-MM-DDTHH:mm:00+08:00
 *   - YYYY-MM-DD        -> YYYY-MM-DDT00:00:00+08:00
 */
export function parseMemoTimeFromId(id: string): Date {
  const stem = id.replace(/^.*\//, '').replace(/\.md$/i, '');

  const matchSec = stem.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})$/);
  if (matchSec) {
    const [, y, m, d, hh, mm, ss] = matchSec;
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+08:00`);
  }

  const matchMin = stem.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})$/);
  if (matchMin) {
    const [, y, m, d, hh, mm] = matchMin;
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:00+08:00`);
  }

  const matchDay = stem.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchDay) {
    const [, y, m, d] = matchDay;
    return new Date(`${y}-${m}-${d}T00:00:00+08:00`);
  }

  throw new Error(
    `Memo 文件 "${id}" 既未在 YAML 中提供 time 字段，文件名也不符合 YYYY-MM-DD-HHmm 格式。`,
  );
}

/**
 * 草稿可见性控制：dev 模式可见，生产构建完全忽略。
 */
export function isEntryVisible(draft?: boolean): boolean {
  if (import.meta.env.DEV) return true;
  return !draft;
}
