/**
 * 为 Markdown 正文中的站外链接自动添加 target="_blank" 与 rel="noopener noreferrer"。
 */

function walk(node, siteOrigin) {
  if (!node) return;

  if (node.type === 'element' && node.tagName === 'a' && node.properties?.href) {
    const href = String(node.properties.href);
    if (/^https?:\/\//i.test(href)) {
      let isExternal = true;
      if (siteOrigin) {
        try {
          isExternal = new URL(href).origin !== siteOrigin;
        } catch {
          isExternal = true;
        }
      }
      if (isExternal) {
        node.properties.target = '_blank';
        node.properties.rel = 'noopener noreferrer';
      }
    }
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      walk(child, siteOrigin);
    }
  }
}

export default function rehypeExternalLinks(options = {}) {
  let siteOrigin = '';
  if (options.siteUrl) {
    try {
      siteOrigin = new URL(options.siteUrl).origin;
    } catch {
      siteOrigin = '';
    }
  }

  return (tree) => {
    walk(tree, siteOrigin);
  };
}
