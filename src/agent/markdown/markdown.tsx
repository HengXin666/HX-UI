"use client";
/**
 * 流式 Markdown. 解析与切块借 Streamdown (react-markdown 兼容, 按顶层块切开逐块 memo, remend 补全未闭合语法),
 * 外观全部是本库的: 元素用语义令牌, 代码围栏走 CodeBlock / 组合代码块 / 自定义渲染器.
 *
 *   <Markdown streaming={isGenerating}>{text}</Markdown>
 *   <Markdown fences={{ ...mermaidFences, ...chartFences }} plugins={{ math }}>{text}</Markdown>
 *   <Markdown size="article">{longText}</Markdown>
 *
 * - streaming: 只有最后一块随 token 重渲染; 末尾有光标 (caret); 新文字淡入 (animated)
 * - 结束后同一棵树原地停下, 不重挂, 已高亮的代码不重算
 * - 中日韩友好的强调默认开 ("**别等。**想等" 也能加粗), plugins={{ cjk: false }} 关掉
 * - size="article": 长文排版 (正文 17px / 行高 1.85, H2 路牌, 图片带题注, 表格 15px), 数值是 --hx-md-article-* 变量 (见 article.css)
 */
import * as React from "react";
import { Streamdown, defaultRemarkPlugins, type Components } from "streamdown";
import { cn } from "@/lib/utils";
import type { CodeTheme, CodeVariant } from "../code/code-block";
import { MarkdownSettingsContext, type FenceRenderers, type MarkdownSettings } from "./context";
import { markdownComponents } from "./elements";
import { CODE_GROUP_TAG, parseBlocksWithGroups, remarkCodeGroups } from "./groups";
import { resolveMarkdownPlugins, type MarkdownPlugins } from "./plugins";

export interface MarkdownProps {
  children: string;
  /** 还在生成: 末尾光标, 新文字淡入, 未闭合语法按补全后的样子显示 */
  streaming?: boolean;
  /** 新文字淡入, 默认跟随 streaming */
  animated?: boolean;
  /** 流式时末尾的光标, 默认 true */
  caret?: boolean;
  /** 自定义围栏渲染器, 按语言: { mermaid: MermaidFence, chart: MyChart } */
  fences?: FenceRenderers;
  /** Streamdown 插件: 公式 ("@hx/ui/agent/math" 的 math); 中日韩友好的强调默认开, { cjk: false } 关掉 */
  plugins?: MarkdownPlugins;
  /** 代码配色: "dark" (默认, One Dark Pro) 或 "auto" (跟随亮暗) */
  codeTheme?: CodeTheme;
  /** 代码块超过多少行折叠, 0 不折叠 (围栏里写 collapse=N 优先) */
  codeCollapse?: number;
  /** 代码块内容区最大高度 (px) */
  codeMaxHeight?: number;
  /** false 时代码块都不显示行号 (默认 true, 围栏里写 showLineNumbers=false 单独关) */
  codeLineNumbers?: boolean;
  /** 代码块结构: "panel" (默认, 工具悬停时浮在代码上) 或 "card" (顶部一行: 左边语言名, 复制常驻) */
  codeVariant?: CodeVariant;
  /** 链接点击 (例如把文件路径交给编辑器打开); 返回 true 阻止默认跳转 */
  onLinkClick?: MarkdownSettings["onLinkClick"];
  /** 覆盖某些元素的渲染 */
  components?: Components;
  /** 追加 remark 插件 (在 GFM 之后) */
  remarkPlugins?: Pluggable[];
  /** "base" (默认), "sm" (紧凑, 思考过程 / 工具输出里用) 或 "article" (长文: 文章阅读页, 博客, 文档) */
  size?: MarkdownSize;
  className?: string;
}

export type MarkdownSize = "sm" | "base" | "article";

type Pluggable = NonNullable<React.ComponentProps<typeof Streamdown>["remarkPlugins"]>[number];

const REMARK: Pluggable[] = [...Object.values(defaultRemarkPlugins), remarkCodeGroups];
const ALLOWED = { [CODE_GROUP_TAG]: ["dataGroup"] };
const ANIMATE = { animation: "fadeIn", duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" } as const;

export const Markdown = React.memo(function Markdown({
  children,
  streaming = false,
  animated,
  caret = true,
  fences,
  plugins,
  codeTheme = "dark",
  codeCollapse = 0,
  codeMaxHeight,
  codeLineNumbers,
  codeVariant,
  onLinkClick,
  components,
  remarkPlugins,
  size = "base",
  className,
}: MarkdownProps) {
  const settings = React.useMemo<MarkdownSettings>(() => ({ fences: fences ?? {}, codeTheme, codeCollapse, codeMaxHeight, codeLineNumbers, codeVariant, onLinkClick, size }), [fences, codeTheme, codeCollapse, codeMaxHeight, codeLineNumbers, codeVariant, onLinkClick, size]);
  const streamdownPlugins = React.useMemo(() => resolveMarkdownPlugins(plugins), [plugins?.math, plugins?.cjk]); // eslint-disable-line react-hooks/exhaustive-deps
  const comps = React.useMemo(() => (components ? { ...markdownComponents, ...components } : markdownComponents), [components]);
  const remark = React.useMemo(() => (remarkPlugins?.length ? [...REMARK, ...remarkPlugins] : REMARK), [remarkPlugins]);
  const animate = animated ?? streaming;
  return (
    <MarkdownSettingsContext.Provider value={settings}>
      <Streamdown
        mode="streaming"
        isAnimating={streaming}
        parseIncompleteMarkdown
        parseMarkdownIntoBlocksFn={parseBlocksWithGroups}
        remarkPlugins={remark}
        allowedTags={ALLOWED}
        components={comps}
        plugins={streamdownPlugins}
        animated={animate ? ANIMATE : false}
        controls={false}
        lineNumbers
        data-streaming={streaming || undefined}
        data-caret={(streaming && caret) || undefined}
        data-size={size === "article" ? "article" : undefined}
        className={cn("hx-md min-w-0 text-foreground [overflow-wrap:anywhere]", size === "sm" ? "text-[13px] [&_p]:leading-6" : size === "article" ? "hx-md-article" : "text-[15px]", className)}
      >
        {children}
      </Streamdown>
      {streaming && caret && children.trim() === "" && <span aria-hidden className="hx-caret text-muted-foreground" />}
    </MarkdownSettingsContext.Provider>
  );
});
