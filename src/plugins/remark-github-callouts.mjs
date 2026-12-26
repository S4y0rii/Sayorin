/**
 * 将 GitHub 风格提示块（> [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]）
 * 转换为纯文本语义化 <aside class="callout callout-xxx">，不引入任何 SVG 图标。
 */

const CALLOUT_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*\r?\n|$)/i;

function walk(node) {
  if (!node || !Array.isArray(node.children)) return;

  for (const child of node.children) {
    if (child.type === 'blockquote' && Array.isArray(child.children) && child.children.length > 0) {
      const firstPara = child.children[0];
      if (firstPara?.type === 'paragraph' && Array.isArray(firstPara.children) && firstPara.children.length > 0) {
        const firstInline = firstPara.children[0];
        if (firstInline?.type === 'text' && typeof firstInline.value === 'string') {
          const match = firstInline.value.match(CALLOUT_RE);
          if (match) {
            const label = match[1].toUpperCase();
            const remaining = firstInline.value.slice(match[0].length);

            if (remaining.length > 0) {
              firstInline.value = remaining;
            } else {
              firstPara.children.shift();
              // 若后续紧跟软换行或硬换行节点则一并移除
              if (firstPara.children[0]?.type === 'break') {
                firstPara.children.shift();
              }
            }

            if (firstPara.children.length === 0) {
              child.children.shift();
            }

            const titleNode = {
              type: 'paragraph',
              data: {
                hName: 'p',
                hProperties: { className: ['callout-title'] },
              },
              children: [{ type: 'text', value: label }],
            };

            child.children.unshift(titleNode);
            child.data = {
              ...(child.data || {}),
              hName: 'aside',
              hProperties: {
                className: ['callout', `callout-${label.toLowerCase()}`],
              },
            };
          }
        }
      }
    }

    walk(child);
  }
}

export default function remarkGithubCallouts() {
  return (tree) => {
    walk(tree);
  };
}
