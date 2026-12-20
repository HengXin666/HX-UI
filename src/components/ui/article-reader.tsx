"use client";
/**
 * 文章阅读页布局: 居中正文栏 (默认 680px) + 左侧粘顶目录 + 右侧粘顶互动栏; 标题区 (标题, 作者条, 题图), 顶部阅读进度, 文末区.
 * 宽窄按自己的容器宽度算, 不按视口 (阅读页可能在侧栏或分屏里打开): 窄时单栏, 目录收进底栏的抽屉按钮, 互动栏变底栏.
 *
 *   <ArticleReader
 *     title="DDR5 涨了 19%, 现在装机该怎么买"
 *     byline={<Byline avatar={...} name="价格观察" meta={["整理自 什么值得买", "12 月 20 日", "8 分钟读完"]} action={...} />}
 *     hero={<img src=... alt="" />}
 *     toc={<Toc />}                        // 不给 items / source 时从阅读页正文收集 H2
 *     rail={<>...</>}
 *     progress
 *     footer={<NextUp ... />}
 *   >
 *     <Markdown>{body}</Markdown>
 *   </ArticleReader>
 *
 * - 结构: 跳到正文链接, <article> 正文 (main 的位置), 然后 nav 目录, aside 互动栏; Tab 顺序正文在两侧栏之前, 栏位靠 grid 放到左右
 * - 槽位里的 Toc / NextUp / ReadingProgress 从上下文拿到 宽窄, 滚动容器, 粘顶偏移; 不用重复传
 * - 不加载数据, 不管路由, 不做评论区和字号面板
 * - 变量: --hx-reader-measure (正文栏宽), --hx-reader-gutter (宽屏栏间距), --hx-reader-gutter-narrow (窄屏左右边距),
 *   --hx-reader-side (目录栏宽), --hx-reader-rail (互动栏最小宽), --hx-reader-bg, --hx-reader-bar-bg (窄屏底栏)
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import type { ScrollContainerLike } from "@/hooks/use-scroll-progress";
import { ReaderLayoutContext, type ReaderLayout } from "./reader-context";
import { ReadingProgress, type ReadingProgressProps } from "./reading-progress";
import { Toc } from "./toc";

export interface ArticleReaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** 文章标题 (h1) */
  title?: React.ReactNode;
  /** 标题上方一行小字, 例如栏目 */
  kicker?: React.ReactNode;
  /** 作者条, 一般是 <Byline> */
  byline?: React.ReactNode;
  /** 题图 */
  hero?: React.ReactNode;
  /** 题图说明 */
  heroCaption?: React.ReactNode;
  /** 目录: 宽屏左栏, 窄屏底栏里的抽屉按钮. 一般是 <Toc>; 给 true 时用默认的 <Toc> 从正文收集 H2 */
  toc?: React.ReactNode | true;
  /** 互动栏: 宽屏右栏竖排, 窄屏底栏横排 */
  rail?: React.ReactNode;
  /** 顶部阅读进度; 可以给 ReadingProgress 的参数 */
  progress?: boolean | Omit<ReadingProgressProps, "target">;
  /** 文末区: 互动, 评论入口, 接着读 */
  footer?: React.ReactNode;
  /** 正文栏宽 (px), 写进 --hx-reader-measure */
  measure?: number;
  /** 容器窄于它 (px) 时变单栏 */
  breakpoint?: number;
  /** 首次测量前的布局 (服务端渲染用) */
  defaultLayout?: "wide" | "narrow";
  /** 所在的滚动容器; 不给则自动找最近的滚动祖先, 再没有就是 window */
  scrollContainer?: ScrollContainerLike;
  /** 宿主粘顶页头的高度 (px): 粘顶栏, 进度条, 目录跳转都让出它 */
  offset?: number;
  /** 跳到正文链接的文字; null 不渲染 */
  skipLabel?: string | null;
  /** 互动栏 aside 的 aria-label */
  railLabel?: string;
  /** 布局变化 */
  onLayoutChange?: (layout: "wide" | "narrow") => void;
  /** 正文容器 (children 外面那层) 的 ref, 给 Toc source 或自己的 ReadingProgress 用 */
  bodyRef?: React.Ref<HTMLDivElement>;
}

export function ArticleReader({
  title,
  kicker,
  byline,
  hero,
  heroCaption,
  toc,
  rail,
  progress = false,
  footer,
  measure = 680,
  breakpoint = 880,
  defaultLayout = "wide",
  scrollContainer,
  offset = 0,
  skipLabel = "跳到正文",
  railLabel = "文章操作",
  onLayoutChange,
  bodyRef,
  children,
  className,
  style,
  id,
  ...rest
}: ArticleReaderProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const autoId = React.useId();
  const mainId = `${id ?? autoId.replace(/:/g, "")}-main`;
  const [layout, setLayout] = React.useState<"wide" | "narrow">(defaultLayout);
  const changeCb = React.useRef(onLayoutChange);
  changeCb.current = onLayoutChange;

  // 宽窄按自己的宽度 (容器), 首帧之前测一次, 之后跟 ResizeObserver
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measureNow = (w: number) => {
      const next = w < breakpoint ? "narrow" : "wide";
      setLayout((prev) => {
        if (prev !== next) changeCb.current?.(next);
        return next;
      });
    };
    measureNow(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => measureNow(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [breakpoint]);

  const setBody = React.useCallback(
    (el: HTMLDivElement | null) => {
      body.current = el;
      if (typeof bodyRef === "function") bodyRef(el);
      else if (bodyRef) (bodyRef as React.RefObject<HTMLDivElement | null>).current = el;
    },
    [bodyRef],
  );

  const ctx = React.useMemo<ReaderLayout>(() => ({ layout, scrollContainer, offset, body }), [layout, scrollContainer, offset]);
  const narrow = layout === "narrow";
  const progressProps = typeof progress === "object" ? progress : {};
  const thickness = progressProps.thickness ?? 2;
  const tocNode = toc === true ? <Toc /> : toc;
  const stickyTop = offset + (progress ? thickness : 0) + 24;

  const titleId = `${mainId}-title`;
  const header =
    title != null || byline || hero ? (
      <header className={cn("flex flex-col", narrow ? "gap-4 pb-6" : "gap-5 pb-8")}>
        {kicker ? <p className="text-[13px] text-muted-foreground">{kicker}</p> : null}
        {title != null ? (
          <h1 id={titleId} className={cn("font-semibold tracking-tight text-foreground text-balance", narrow ? "text-[22px] leading-[1.35]" : "text-[28px] leading-[1.3]")}>{title}</h1>
        ) : null}
        {byline ? <div data-slot="article-reader-byline">{byline}</div> : null}
        {hero ? (
          <figure className="flex flex-col gap-2">
            <div className="overflow-hidden rounded-xl border bg-muted [&>img]:block [&>img]:h-auto [&>img]:w-full">{hero}</div>
            {heroCaption ? <figcaption className="text-xs text-muted-foreground">{heroCaption}</figcaption> : null}
          </figure>
        ) : null}
      </header>
    ) : null;

  return (
    <ReaderLayoutContext.Provider value={ctx}>
      <div
        ref={root}
        id={id}
        data-slot="article-reader"
        data-layout={layout}
        className={cn("relative w-full text-foreground", className)}
        style={
          {
            "--hx-reader-measure": `${measure}px`,
            background: "var(--hx-reader-bg, var(--background))",
            ...style,
          } as React.CSSProperties
        }
        {...rest}
      >
        {skipLabel ? (
          <a
            href={`#${mainId}`}
            onClick={(e) => {
              const el = document.getElementById(mainId);
              if (!el) return;
              e.preventDefault();
              el.focus({ preventScroll: false });
            }}
            className="absolute top-2 left-2 z-40 -translate-y-[200%] rounded-md border bg-background px-3 py-1.5 text-sm text-foreground opacity-0 shadow-sm outline-none focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-safe:transition-[transform,opacity] motion-safe:duration-200"
          >
            {skipLabel}
          </a>
        ) : null}
        {progress ? <ReadingProgress {...progressProps} target={body} /> : null}

        <div
          className="grid"
          style={
            narrow
              ? { gridTemplateColumns: "minmax(0, 1fr)", paddingInline: "var(--hx-reader-gutter-narrow, 20px)" }
              : {
                  // 两侧栏有最小宽度, 正文栏最多 measure, 空间紧时正文先收窄; 余下的平分给两侧, 正文保持居中
                  gridTemplateColumns: "minmax(var(--hx-reader-side, 180px), 1fr) minmax(0, var(--hx-reader-measure)) minmax(var(--hx-reader-rail, 56px), 1fr)",
                  columnGap: "var(--hx-reader-gutter, 40px)",
                  paddingInline: 24,
                }
          }
        >
          {/* 正文在 DOM 最前: Tab 先走正文, 再到目录和互动栏 */}
          <article
            id={mainId}
            tabIndex={-1}
            aria-labelledby={title != null ? titleId : undefined}
            className={cn("min-w-0 outline-none", narrow ? "pt-6 pb-8" : "pt-10 pb-16")}
            style={narrow ? { maxWidth: "var(--hx-reader-measure)", marginInline: "auto", width: "100%" } : { gridColumn: 2, gridRow: 1 }}
          >
            {header}
            <div ref={setBody} data-slot="article-reader-body" className="min-w-0">
              {children}
            </div>
            {footer ? (
              <footer data-slot="article-reader-footer" className="mt-10 flex flex-col gap-6 border-t pt-8">
                {footer}
              </footer>
            ) : null}
          </article>

          {!narrow && tocNode ? (
            <div data-slot="article-reader-toc" className="min-w-0 justify-self-end pt-10" style={{ gridColumn: 1, gridRow: 1, width: "min(100%, var(--hx-reader-side, 180px))" }}>
              <div className="sticky" style={{ top: stickyTop }}>
                {tocNode}
              </div>
            </div>
          ) : null}

          {!narrow && rail ? (
            <aside aria-label={railLabel} data-slot="article-reader-rail" className="min-w-0 justify-self-start pt-10" style={{ gridColumn: 3, gridRow: 1 }}>
              <div className="sticky flex flex-col items-center gap-2" style={{ top: stickyTop }}>
                {rail}
              </div>
            </aside>
          ) : null}
        </div>

        {narrow && (tocNode || rail) ? (
          <div
            data-slot="article-reader-bar"
            className="sticky bottom-0 z-20 flex items-center gap-2 border-t px-3 py-2 backdrop-blur"
            style={{ background: "var(--hx-reader-bar-bg, color-mix(in oklab, var(--background) 92%, transparent))" }}
          >
            {tocNode ? <div className="min-w-0 shrink-0">{tocNode}</div> : null}
            {rail ? (
              <aside aria-label={railLabel} className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto scrollbar-none">
                {rail}
              </aside>
            ) : null}
          </div>
        ) : null}
      </div>
    </ReaderLayoutContext.Provider>
  );
}
