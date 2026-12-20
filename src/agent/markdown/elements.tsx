"use client";
/**
 * Markdown 各元素的渲染: 全部换成本库令牌, 不用 Streamdown 自带的外观.
 * 代码围栏在这里分派: 自定义渲染器 (fences) > 内置 svg > CodeBlock.
 */
import * as React from "react";
import { useIsCodeFenceIncomplete, type Components, type ExtraProps } from "streamdown";
import { cn } from "@/lib/utils";
import { CodeBlock } from "../code/code-block";
import { DshCodeCard } from "../code/dsh-code-card";
import { SvgFence } from "../fences/svg";
import { InCodeGroupContext, useMarkdownSettings, type FenceRenderer } from "./context";
import { parseFence, trimCode } from "./fence";
import { CodeGroup } from "./code-group";

type HastProps = ExtraProps & { className?: string; children?: React.ReactNode };

const BUILTIN_FENCES: Record<string, FenceRenderer> = { svg: SvgFence };

function textOf(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) return textOf(children.props.children);
  return "";
}

function FenceCode({ node, className, children }: HastProps) {
  const settings = useMarkdownSettings();
  const inGroup = React.useContext(InCodeGroupContext);
  const incomplete = useIsCodeFenceIncomplete();
  const rawLang = className?.match(/language-([^\s]+)/)?.[1] ?? "";
  const metaString = (node?.properties?.metastring as string | undefined) ?? "";
  const meta = React.useMemo(() => parseFence(rawLang, metaString), [rawLang, metaString]);
  const code = trimCode(textOf(children));
  const Renderer = settings.fences[meta.lang] ?? settings.fences[rawLang.toLowerCase()] ?? BUILTIN_FENCES[meta.lang];
  if (Renderer && !inGroup) return <Renderer code={code} lang={meta.lang} meta={meta} incomplete={incomplete} theme={settings.codeTheme} />;
  if (settings.codeTheme === "dsh" && !inGroup) return <DshCodeCard code={code} language={meta.rawLang} incomplete={incomplete} />;
  return (
    <CodeBlock
      code={code}
      language={meta.rawLang}
      title={inGroup ? undefined : meta.title}
      lineNumbers={meta.lineNumbers && settings.codeLineNumbers !== false}
      startLine={meta.startLine}
      highlightLines={meta.highlight}
      collapse={meta.collapse || settings.codeCollapse}
      maxHeight={settings.codeMaxHeight}
      theme={settings.codeTheme}
      incomplete={incomplete}
      bare={inGroup}
      hideLanguage={inGroup}
      variant={settings.codeVariant}
    />
  );
}

function Code(props: HastProps & React.ComponentProps<"code">) {
  if ("data-block" in props) return <FenceCode {...props} />;
  const { node: _node, className, children, ...rest } = props;
  // Streamdown's fade-in splits text into word spans with whitespace between; a flex or grid chip drops that whitespace, so the text fades as one span
  const fade = React.Children.toArray(children).find(React.isValidElement);
  const text = textOf(children);
  return (
    <code data-slot="inline-code" className={cn("rounded-[0.3em] border bg-muted/60 px-[0.35em] py-[0.1em] font-mono text-[0.86em] [overflow-wrap:anywhere]", className)} {...rest}>
      {fade ? React.cloneElement(fade, undefined, text) : text}
    </code>
  );
}

function Anchor({ node: _node, href = "", className, children, onClick, ...rest }: HastProps & React.ComponentProps<"a">) {
  const { onLinkClick } = useMarkdownSettings();
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className={cn("font-medium text-brand underline decoration-brand/35 underline-offset-[3px] transition-colors duration-150 hover:decoration-brand", className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={(e) => {
        onClick?.(e);
        if (onLinkClick?.(href, e) === true) e.preventDefault();
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

const strip = <T extends HastProps>({ node: _n, ...rest }: T) => rest;

type HastChild = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown> };

/** 段落里只有一张图 (前后只有空白) 时返回那张图的属性 */
function soleImage(node: ExtraProps["node"]): { src?: string; alt?: string; title?: string } | null {
  const kids = ((node as { children?: HastChild[] } | undefined)?.children ?? []).filter((c) => !(c.type === "text" && !c.value?.trim()));
  if (kids.length !== 1 || kids[0].type !== "element" || kids[0].tagName !== "img") return null;
  const p = kids[0].properties ?? {};
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  return { src: str(p.src), alt: str(p.alt), title: str(p.title) };
}

/** 长文的图: figure + figcaption (题注取 title, 没有就取 alt); 圆角跟令牌, 宽度不超过正文栏 */
function ArticleFigure({ src, alt, title }: { src?: string; alt?: string; title?: string }) {
  const caption = title ?? alt;
  return (
    <figure data-slot="md-figure" className="hx-md-figure">
      <img src={src} alt={alt ?? ""} title={title} loading="lazy" className="hx-md-figure-img block max-w-full border bg-muted" />
      {caption && <figcaption className="hx-md-figure-caption text-center text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}

function Paragraph(p: HastProps) {
  const { size } = useMarkdownSettings();
  const img = size === "article" ? soleImage(p.node) : null;
  // <figure> 不能放在 <p> 里: 独占一段的图直接替换掉这个段落
  if (img) return <ArticleFigure {...img} />;
  return <p className="my-3 leading-7 first:mt-0 last:mb-0" {...strip(p)} />;
}

export const markdownComponents: Components = {
  code: Code as Components["code"],
  a: Anchor as Components["a"],
  p: Paragraph as Components["p"],
  h1: (p: HastProps) => <h1 className="mt-6 mb-3 text-[1.6em] leading-tight font-semibold tracking-tight first:mt-0" {...strip(p)} />,
  h2: (p: HastProps) => <h2 className="mt-6 mb-3 text-[1.35em] leading-snug font-semibold tracking-tight first:mt-0" {...strip(p)} />,
  h3: (p: HastProps) => <h3 className="mt-5 mb-2 text-[1.15em] font-semibold first:mt-0" {...strip(p)} />,
  h4: (p: HastProps) => <h4 className="mt-4 mb-2 font-semibold first:mt-0" {...strip(p)} />,
  h5: (p: HastProps) => <h5 className="mt-4 mb-2 text-[0.95em] font-semibold first:mt-0" {...strip(p)} />,
  h6: (p: HastProps) => <h6 className="mt-4 mb-2 text-[0.9em] font-semibold text-muted-foreground first:mt-0" {...strip(p)} />,
  strong: (p: HastProps) => <strong className="font-semibold" {...strip(p)} />,
  ul: ({ className, ...p }: HastProps) => <ul className={cn("my-3 list-disc space-y-1 pl-6 marker:text-muted-foreground first:mt-0 last:mb-0 [&_ul]:my-1 [&_ol]:my-1", className?.includes("contains-task-list") && "list-none pl-1", className)} {...strip(p)} />,
  ol: (p: HastProps) => <ol className="my-3 list-decimal space-y-1 pl-6 marker:text-muted-foreground marker:tabular first:mt-0 last:mb-0 [&_ul]:my-1 [&_ol]:my-1" {...strip(p)} />,
  li: ({ className, ...p }: HastProps) => <li className={cn("pl-1 leading-7 [&>p]:my-1", className?.includes("task-list-item") && "pl-0 [&>input]:mr-2 [&>input]:size-3.5 [&>input]:translate-y-[2px] [&>input]:accent-[var(--brand)]", className)} {...strip(p)} />,
  blockquote: (p: HastProps) => <blockquote className="my-3 border-l-2 border-brand/40 pl-4 text-muted-foreground first:mt-0 last:mb-0 [&>p]:my-1.5" {...strip(p)} />,
  hr: (p: HastProps) => <hr className="my-6 border-t border-border" {...strip(p)} />,
  img: ({ alt, ...p }: HastProps & React.ComponentProps<"img">) => <img alt={alt ?? ""} loading="lazy" className="my-3 max-h-[480px] max-w-full rounded-lg border bg-muted object-contain" {...strip(p)} />,
  table: (p: HastProps) => (
    // 按内容定宽 (窄表不拉满整行, 流式来新行时列宽不跟着整行重排), 超宽才横向滚动
    <div data-slot="md-table" className="my-4 w-fit max-w-full overflow-auto rounded-lg border scrollbar-thin first:mt-0 last:mb-0">
      <table className="w-auto border-collapse text-[13px]" {...strip(p)} />
    </div>
  ),
  thead: (p: HastProps) => <thead className="bg-muted/50" {...strip(p)} />,
  tbody: (p: HastProps) => <tbody {...strip(p)} />,
  tr: (p: HastProps) => <tr className="border-t first:border-t-0 [thead_&]:border-t-0" {...strip(p)} />,
  th: (p: HastProps) => <th className="border-b px-3 py-1.5 text-left font-medium whitespace-nowrap" {...strip(p)} />,
  td: (p: HastProps) => <td className="px-3 py-1.5 align-top tabular" {...strip(p)} />,
  sup: (p: HastProps) => <sup className="text-[0.75em]" {...strip(p)} />,
  sub: (p: HastProps) => <sub className="text-[0.75em]" {...strip(p)} />,
  section: ({ className, ...p }: HastProps) => <section className={cn(className?.includes("footnotes") && "mt-6 border-t pt-3 text-sm text-muted-foreground", className)} {...strip(p)} />,
  "hx-code-group": CodeGroup as unknown as Components["code"],
};
