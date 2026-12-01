/**
 * 相对链接与锚点链接: Streamdown 自带的 rehype-harden 没有 origin 时会把 "page.md", "../x.md" 这类相对链接
 * 换成 "[blocked]". 这里替换掉那一步: 先把相对链接交给 resolveLink 改写, 再让 harden 照常检查其余链接,
 * 相对链接 (没有协议, 不以 // 开头) 在 harden 期间暂存, 检查完原样放回. 协议链接仍全部经过 harden.
 */
import { defaultRehypePlugins } from "streamdown";

/** 把 Markdown 里的相对 / 锚点链接改写成真正要去的地址; 返回空值表示保持原样 */
export type LinkResolver = (href: string) => string | null | undefined;

const SCHEME = /^[a-zA-Z][a-zA-Z\d+.-]*:/;
const SAFE_SCHEME = /^(https?|mailto):/i;

/** 没有协议, 不是 //host 这种网络路径: 只会在当前站点内跳转 */
export function isRelativeHref(href: string): boolean {
  const h = href.trim();
  return h !== "" && !SCHEME.test(h) && !h.startsWith("//") && !h.startsWith("\\");
}

/** resolveLink 的结果只接受站内地址或 http(s) / mailto, 其余丢弃 */
export function safeResolved(href: string | null | undefined): string | null {
  if (!href) return null;
  const h = href.trim();
  if (isRelativeHref(h)) return h;
  return SAFE_SCHEME.test(h) ? h : null;
}

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

type Transformer = (tree: HastNode, ...rest: unknown[]) => unknown;
type Attacher = (options: unknown) => Transformer;
type Plugin = NonNullable<typeof defaultRehypePlugins[string]>;

const PLACEHOLDER = "#hx-rel-";

function anchors(node: HastNode, out: HastNode[]) {
  if (node.type === "element" && node.tagName === "a" && typeof node.properties?.href === "string") out.push(node);
  node.children?.forEach((c) => anchors(c, out));
}

/** 替代 harden 的 rehype 插件: 改写并放行相对 / 锚点链接, 其余交给 harden */
function rehypeSafeLinks(this: unknown, opts: { harden: Attacher; options: unknown; resolve?: LinkResolver }): Transformer {
  const harden = opts.harden.call(this, opts.options);
  return (tree, ...rest) => {
    const list: HastNode[] = [];
    anchors(tree, list);
    const kept: string[] = [];
    for (const a of list) {
      const props = a.properties!;
      const raw = String(props.href);
      if (!isRelativeHref(raw)) continue;
      const next = opts.resolve ? (safeResolved(opts.resolve(raw)) ?? raw) : raw;
      if (!isRelativeHref(next)) {
        props.href = next;
        continue;
      }
      props.href = PLACEHOLDER + kept.length;
      kept.push(next);
    }
    const result = harden(tree, ...rest);
    if (kept.length) {
      const after: HastNode[] = [];
      anchors(tree, after);
      for (const a of after) {
        const h = String(a.properties!.href);
        if (h.startsWith(PLACEHOLDER)) a.properties!.href = kept[Number(h.slice(PLACEHOLDER.length))] ?? "#";
      }
    }
    return result;
  };
}

/** Streamdown 默认的 rehype 插件表, 只把 harden 换成 rehypeSafeLinks */
export function rehypeWithLinks(resolve?: LinkResolver): Plugin[] {
  return Object.entries(defaultRehypePlugins).map(([key, plugin]) => {
    if (key !== "harden" || !Array.isArray(plugin)) return plugin as Plugin;
    const [harden, options] = plugin as unknown as [Attacher, unknown];
    return [rehypeSafeLinks, { harden, options, resolve }] as unknown as Plugin;
  });
}
