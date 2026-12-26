/**
 * 为 Markdown 正文图片启用灯箱标记（data-lightbox="true"），
 * 并将独占段落且包含 alt 文本的图片自动包裹为 <figure class="md-figure"> + <figcaption>。
 */

function isWhitespaceText(node) {
  return node?.type === 'text' && /^\s*$/.test(node.value || '');
}

function walk(node) {
  if (!node || !Array.isArray(node.children)) return;

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];

    // 独占一段的图片：转换为 figure + figcaption
    if (child?.type === 'element' && child.tagName === 'p' && Array.isArray(child.children)) {
      const meaningful = child.children.filter((c) => !isWhitespaceText(c));
      if (meaningful.length === 1 && meaningful[0]?.type === 'element' && meaningful[0].tagName === 'img') {
        const img = meaningful[0];
        img.properties = {
          ...(img.properties || {}),
          'data-lightbox': 'true',
          loading: img.properties?.loading || 'lazy',
        };

        const alt = typeof img.properties.alt === 'string' ? img.properties.alt.trim() : '';
        if (alt.length > 0) {
          node.children[i] = {
            type: 'element',
            tagName: 'figure',
            properties: { className: ['md-figure'] },
            children: [
              img,
              {
                type: 'element',
                tagName: 'figcaption',
                properties: {},
                children: [{ type: 'text', value: alt }],
              },
            ],
          };
          continue;
        }
      }
    }

    // 其余内联图片也启用灯箱
    if (child?.type === 'element' && child.tagName === 'img') {
      child.properties = {
        ...(child.properties || {}),
        'data-lightbox': 'true',
        loading: child.properties?.loading || 'lazy',
      };
    }

    walk(child);
  }
}

export default function rehypeImageFigures() {
  return (tree) => {
    walk(tree);
  };
}
