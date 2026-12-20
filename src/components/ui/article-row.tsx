"use client"

/**
 * 文章流条目 (知乎首页 / 小黑盒社区式): 作者行 + 粗体标题 + 摘要 + 右侧单图或下方多图 + 计数行与右侧小字.
 * 条目之间只放 Separator, 不套卡片, 标题左边对齐成一条线.
 *
 *   <ArticleRow
 *     byline={{ avatar: <Avatar size="sm">…</Avatar>, name: "价格观察", meta: "整理自 什么值得买 · 2 小时前" }}
 *     title="DDR5 涨了 19%, 现在装机该怎么买"
 *     summary="金百达 6000 16G×2 从 11 月初的 899 涨到 1069…"
 *     media={{ kind: "single", node: <img src={cover} alt="" /> }}
 *     actions={<StatActions items={…} />}
 *     aside="8 分钟读完"
 *     href="/feed/a1"
 *   />
 *
 * 整行可点: 标题是链接 (href) 或按钮 (onClick), 承载整条的可访问名; 它用 ::after 铺满整行接住点击 (同 ItemTrigger).
 * 行里其他可交互的东西 (actions 里的计数按钮, 作者行里的关注, 有 onOpen 的配图) 浮在它上面各自可点、各自可聚焦, 不嵌套交互.
 * 键盘: Tab 先到标题, 再依次到每个计数按钮; 焦点在标题上时焦点环画在整行.
 * 摘要: 行高 × 行数限高 (max-height) + line-clamp, 截断在任意行数下都不露半行; 与右侧单图顶对齐 (不被缩略图撑高).
 * 下方多图 (media.kind = "grid") 用 ImageGrid, 摘要降到 2 行.
 * 窄容器 (条目宽度 < 30rem, 容器查询, 不看视口): 单图缩到 96px, 摘要 2 行.
 * 加载中: ArticleRow.Skeleton (= ArticleRowSkeleton), 形状与真实条目一致.
 * 不做评论区, 不内置点赞逻辑 (actions 由调用方放), 不加标签胶囊和角标, 不绑作者 / 文章的数据结构.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { Byline, type BylineProps } from "@/components/ui/byline"
import { ImageGrid, type ImageGridImage } from "@/components/ui/image-grid"
import { Skeleton } from "@/components/ui/skeleton"

/** 作者行: 交给 Byline (size="sm") 的字段 */
export type ArticleRowByline = Omit<BylineProps, "size">

/** 右侧单图: 任意节点, 一般是 <img>; 外框负责比例裁切和占位底 */
export interface ArticleRowSingleMedia {
  kind: "single"
  node: React.ReactNode
}

/** 摘要下方的多图: ImageGrid 的参数 */
export interface ArticleRowGridMedia {
  kind: "grid"
  images: ImageGridImage[]
  max?: number
  ratio?: number
  moreLabel?: (total: number, hidden: number) => React.ReactNode
  onOpen?: (index: number) => void
}

export type ArticleRowMedia = ArticleRowSingleMedia | ArticleRowGridMedia

type Target =
  | { href: string; onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void; target?: React.HTMLAttributeAnchorTarget; rel?: string }
  | { href?: undefined; onClick: (event: React.MouseEvent<HTMLButtonElement>) => void; target?: undefined; rel?: undefined }
  | { href?: undefined; onClick?: undefined; target?: undefined; rel?: undefined }

interface ArticleRowBaseProps extends Omit<React.ComponentProps<"article">, "title" | "onClick" | "children"> {
  /** 作者行 (Byline size="sm" 的字段), 或自己渲染的节点 */
  byline?: ArticleRowByline | React.ReactElement
  title: React.ReactNode
  summary?: React.ReactNode
  media?: ArticleRowMedia
  /** 计数行, 一般是 <StatActions layout="row" /> */
  actions?: React.ReactNode
  /** 计数行右侧的小字, 如 "8 分钟读完" */
  aside?: React.ReactNode
  /** 标题最多几行, 默认 2 */
  titleLines?: number
  /** 摘要最多几行, 默认 3 (下方多图时最多 2, 窄容器最多 2) */
  summaryLines?: number
  /** 标题的标签, 默认 h3 */
  headingAs?: "h2" | "h3" | "h4" | "div"
}

export type ArticleRowProps = ArticleRowBaseProps & Target

/** 限高 = 行高 × 行数: 标题 26px 行高, 摘要 24px 行高 (写在下面的类名里) */
const NARROW_MAX_LINES = 2
const GRID_MAX_LINES = 2

/** 行里除标题外的可交互元素浮在标题铺满整行的 ::after 之上 */
const RAISE =
  "[&_:is(a,button,input,select,textarea,summary,[tabindex]):not([data-slot=article-row-trigger])]:relative [&_:is(a,button,input,select,textarea,summary,[tabindex]):not([data-slot=article-row-trigger])]:z-10"

const ROOT = cn(
  "group/article-row @container/article-row relative isolate flex min-w-0 flex-col gap-[var(--hx-article-row-gap,8px)] py-4 text-left",
  "rounded-sm outline-offset-4 has-[[data-slot=article-row-trigger]:focus-visible]:outline-1 has-[[data-slot=article-row-trigger]:focus-visible]:outline-ring",
  "has-[[data-slot=article-row-trigger]]:cursor-pointer",
  RAISE
)

const THUMB = cn(
  "relative shrink-0 overflow-hidden rounded-md bg-muted aspect-[var(--hx-article-row-thumb-ratio,3/2)]",
  "w-[var(--hx-article-row-thumb-size,120px)] @max-[30rem]/article-row:w-[var(--hx-article-row-thumb-size-narrow,96px)]",
  "[&_img]:size-full [&_img]:object-cover"
)

const clampLines = (n: number | undefined, fallback: number) => Math.max(1, Math.floor(n ?? fallback))

function isBylineElement(b: ArticleRowBaseProps["byline"]): b is React.ReactElement {
  return React.isValidElement(b)
}

function ArticleRow({
  byline,
  title,
  summary,
  media,
  actions,
  aside,
  titleLines,
  summaryLines,
  headingAs: Heading = "h3",
  href,
  onClick,
  target,
  rel,
  className,
  ...props
}: ArticleRowProps) {
  const id = React.useId()
  const titleId = `${id}-title`
  const tl = clampLines(titleLines, 2)
  const wide = Math.min(clampLines(summaryLines, 3), media?.kind === "grid" ? GRID_MAX_LINES : Infinity)
  const narrow = Math.min(wide, NARROW_MAX_LINES)
  const single = media?.kind === "single" ? media : null
  const grid = media?.kind === "grid" ? media : null

  const trigger = "outline-none after:absolute after:inset-0 after:content-['']"
  let titleInner: React.ReactNode = title
  if (href !== undefined) {
    titleInner = (
      <a
        data-slot="article-row-trigger"
        href={href}
        target={target}
        rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)}
        onClick={onClick as ((e: React.MouseEvent<HTMLAnchorElement>) => void) | undefined}
        className={trigger}
      >
        {title}
      </a>
    )
  } else if (onClick) {
    titleInner = (
      <button
        type="button"
        data-slot="article-row-trigger"
        onClick={onClick as (e: React.MouseEvent<HTMLButtonElement>) => void}
        className={cn(trigger, "cursor-pointer text-left")}
      >
        {title}
      </button>
    )
  }

  return (
    <article data-slot="article-row" data-media={media?.kind ?? "none"} aria-labelledby={titleId} className={cn(ROOT, className)} {...props}>
      {byline != null ? (
        isBylineElement(byline) ? byline : <Byline size="sm" {...byline} />
      ) : null}

      <Heading
        id={titleId}
        data-slot="article-row-title"
        className="line-clamp-(--ar-tl) max-h-[calc(var(--ar-tl)*26px)] text-[18px] leading-[26px] font-semibold text-foreground"
        style={{ "--ar-tl": tl } as React.CSSProperties}
      >
        {titleInner}
      </Heading>

      {summary != null || single ? (
        // items-start: 摘要不被缩略图撑高, 两者顶对齐
        <div data-slot="article-row-body" className="flex min-w-0 items-start gap-[var(--hx-article-row-media-gap,16px)]">
          <p
            data-slot="article-row-summary"
            className={cn(
              "min-w-0 flex-1 text-[15px] leading-[24px] text-muted-foreground",
              "[--ar-l:var(--ar-lw)] @max-[30rem]/article-row:[--ar-l:var(--ar-ln)]",
              "line-clamp-(--ar-l) max-h-[calc(var(--ar-l)*24px)]"
            )}
            style={{ "--ar-lw": wide, "--ar-ln": narrow } as React.CSSProperties}
          >
            {summary}
          </p>
          {single ? (
            <div data-slot="article-row-thumb" className={THUMB}>
              {single.node}
            </div>
          ) : null}
        </div>
      ) : null}

      {grid ? (
        <ImageGrid
          images={grid.images}
          max={grid.max}
          ratio={grid.ratio}
          moreLabel={grid.moreLabel}
          onOpen={grid.onOpen}
        />
      ) : null}

      {actions != null || aside != null ? (
        <div data-slot="article-row-footer" className="-ml-2 flex min-w-0 items-center gap-3">
          <div className="min-w-0 flex-1">{actions}</div>
          {aside != null ? <span className="shrink-0 text-xs text-muted-foreground">{aside}</span> : null}
        </div>
      ) : null}
    </article>
  )
}

export interface ArticleRowSkeletonProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** 媒体形状, 与真实条目一致: none (默认) / single / grid */
  media?: "none" | "single" | "grid"
  /** 摘要行数, 默认 3 (grid 时 2) */
  summaryLines?: number
}

/** 加载中的条目: 外层容器加 aria-busy; 骨架本身 aria-hidden */
function ArticleRowSkeleton({ media = "none", summaryLines, className, ...props }: ArticleRowSkeletonProps) {
  const lines = Math.min(clampLines(summaryLines, 3), media === "grid" ? GRID_MAX_LINES : Infinity)
  return (
    <div
      data-slot="article-row-skeleton"
      aria-hidden
      className={cn("@container/article-row flex min-w-0 flex-col gap-[var(--hx-article-row-gap,8px)] py-4", className)}
      {...props}
    >
      <div className="flex items-center gap-2">
        <Skeleton className="size-6 rounded-full" />
        <Skeleton className="h-3 w-40" />
      </div>
      <div className="grid gap-1.5 py-[3px]">
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-5 w-3/5" />
      </div>
      <div className="flex items-start gap-[var(--hx-article-row-media-gap,16px)]">
        <div className="grid flex-1 gap-[9px] py-[5px]">
          {Array.from({ length: lines }, (_, i) => (
            <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-2/3" : "w-full", i >= NARROW_MAX_LINES && "@max-[30rem]/article-row:hidden")} />
          ))}
        </div>
        {media === "single" ? <Skeleton className={cn(THUMB, "bg-accent")} /> : null}
      </div>
      {media === "grid" ? (
        <div className="grid grid-cols-3 gap-[6px]">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full" />
          ))}
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-12" />
        <Skeleton className="ml-auto h-3 w-16" />
      </div>
    </div>
  )
}

/** ArticleRow.Skeleton: 在客户端组件里用; 服务端组件里请直接引 ArticleRowSkeleton */
const ArticleRowWithSkeleton = Object.assign(ArticleRow, { Skeleton: ArticleRowSkeleton })

export { ArticleRowWithSkeleton as ArticleRow, ArticleRowSkeleton }
