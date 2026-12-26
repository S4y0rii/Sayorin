/**
 * 去除 Markdown 语法后提取纯文本摘要，默认截取前 50 个字符。
 */
export function extractPlainExcerpt(markdown: string, maxChars = 50): string {
  const cleaned = markdown
    // 去掉代码块
    .replace(/```[\s\S]*?```/g, ' ')
    // 去掉行内代码反引号但保留文字
    .replace(/`([^`]+)`/g, '$1')
    // 去掉图片
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    // 链接仅保留显示文字
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // 去掉 HTML 标签
    .replace(/<[^>]+>/g, ' ')
    // 去掉 GitHub Callout 标记
    .replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi, ' ')
    // 去掉标题、引用、列表符号
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/gm, '')
    // 去掉粗体、斜体、删除线标记
    .replace(/[*_~]+/g, '')
    // 合并空白
    .replace(/\s+/g, ' ')
    .trim();

  const chars = Array.from(cleaned);
  if (chars.length <= maxChars) return cleaned;
  return `${chars.slice(0, maxChars).join('')}...`;
}

export function resolveDescription(explicit: string | undefined, body: string): string {
  if (explicit && explicit.trim().length > 0) {
    return explicit.trim();
  }
  return extractPlainExcerpt(body, 50);
}
