/**
 * Markdown 的 Streamdown 插件默认值 (纯函数, 服务端安全).
 *
 * - cjk 默认开 (@streamdown/cjk, 内部是 remark-cjk-friendly): 闭合的 ** 前是中文标点、后面紧跟汉字时也能加粗,
 *   例如 "**别等。**想等" -> <strong>别等。</strong>想等. CommonMark 原规则在这里不闭合, 中文写作里很常见.
 *   `plugins={{ cjk: false }}` 关掉; 传自己的 createCjkPlugin(...) 替换.
 * - math 不默认: 公式从 "@hx/ui/agent/math" 引.
 */
import { cjk as defaultCjk, createCjkPlugin } from "@streamdown/cjk";
import type { CjkPlugin, MathPlugin } from "streamdown";

export { createCjkPlugin };
export const cjk: CjkPlugin = defaultCjk;

export interface MarkdownPlugins {
  /** $$ 公式: "@hx/ui/agent/math" 的 math */
  math?: MathPlugin;
  /** 中日韩友好的强调 / 删除线 / 自动链接, 默认开; false 关掉 */
  cjk?: CjkPlugin | false;
}

/** 交给 Streamdown 的插件: cjk 没给时用默认的, false 时不带 */
export function resolveMarkdownPlugins(plugins?: MarkdownPlugins): { math?: MathPlugin; cjk?: CjkPlugin } {
  const c = plugins?.cjk === false ? undefined : (plugins?.cjk ?? cjk);
  return { ...(plugins?.math ? { math: plugins.math } : {}), ...(c ? { cjk: c } : {}) };
}
