"use client"

/**
 * 配图网格: 文章流条目的单图 / 三图, 社区帖子, 商品评价晒图.
 *
 *   <ImageGrid images={[{ src, alt }, …]} max={3} ratio={4 / 3} onOpen={(i) => setViewing(i)} />
 *
 * 1 张: 单图 (比例 singleRatio, 默认同 ratio); 2 张: 两格; 3 张及以上: 三格, 超出 max 时最后一格盖 "共 N 张" (moreLabel 可配).
 * 每格固定比例, object-fit: cover 裁切, 竖图横图一样齐.
 * 加载中 / 失败: 占位底 (--hx-image-grid-placeholder, 默认 muted); 加载完图片淡入 (opacity 200ms, 减弱动效时直接出现);
 * 失败时不渲染 <img>, 只留占位, 不出浏览器碎图.
 * 有 onOpen 时每格是按钮, aria-label 用 alt (带遮罩那格再加 "共 N 张"); 没有时是纯图片, 遮罩文字照常读出.
 * 不做灯箱 (交给 Dialog), 不做九宫格 / 拖拽 / 上传.
 */

import * as React from "react"
import { cn } from "@/lib/utils"

export interface ImageGridImage {
  src: string
  /** 替代文字; 有 onOpen 时也是这一格按钮的可访问名 */
  alt: string
  srcSet?: string
  sizes?: string
  /** 稳定的 key; 默认 src + 序号 */
  key?: string
}

export interface ImageGridProps extends Omit<React.ComponentProps<"div">, "children"> {
  images: ImageGridImage[]
  /** 最多显示几张, 默认 3 (超过 3 时按三列折行) */
  max?: number
  /** 每格宽高比, 默认 4 / 3 */
  ratio?: number
  /** 只有 1 张时的宽高比, 默认同 ratio */
  singleRatio?: number
  /** 格间距 px; 默认读 --hx-image-grid-gap (6px) */
  gap?: number
  /** 点某张 (index 是在 images 里的下标); 给了它每格才是按钮 */
  onOpen?: (index: number) => void
  /** 超出时最后一格的遮罩文案, 默认 "共 N 张" */
  moreLabel?: (total: number, hidden: number) => React.ReactNode
  /** img loading, 默认 "lazy" */
  loading?: "lazy" | "eager"
}

type LoadState = "loading" | "loaded" | "error"

const defaultMore = (total: number) => `共 ${total} 张`

function GridImage({ image, eager }: { image: ImageGridImage; eager: boolean }) {
  const [state, setState] = React.useState<LoadState>("loading")
  const ref = React.useRef<HTMLImageElement | null>(null)
  // 换图时重来; 已经在缓存里 (水合前就 load 完) 的图直接算加载好
  React.useLayoutEffect(() => {
    const img = ref.current
    if (img?.complete) setState(img.naturalWidth > 0 ? "loaded" : "error")
    else setState("loading")
  }, [image.src])
  if (state === "error") return null
  return (
    <img
      ref={ref}
      src={image.src}
      srcSet={image.srcSet}
      sizes={image.sizes}
      alt={image.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={() => setState("loaded")}
      onError={() => setState("error")}
      data-state={state}
      className={cn(
        "absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-200 ease-out motion-reduce:transition-none",
        state === "loaded" && "opacity-100"
      )}
    />
  )
}

function ImageGrid({
  images,
  max = 3,
  ratio = 4 / 3,
  singleRatio,
  gap,
  onOpen,
  moreLabel = defaultMore,
  loading = "lazy",
  className,
  style,
  ...props
}: ImageGridProps) {
  const total = images.length
  const limit = Math.max(1, Math.floor(max))
  const shown = images.slice(0, limit)
  const hidden = total - shown.length
  if (!shown.length) return null
  const cols = Math.min(shown.length, 3)
  const cellRatio = shown.length === 1 ? (singleRatio ?? ratio) : ratio

  return (
    <div
      data-slot="image-grid"
      data-count={shown.length}
      className={cn("grid w-full min-w-0 gap-[var(--hx-image-grid-gap,6px)]", className)}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...(gap != null ? { gap } : null), ...style }}
      {...props}
    >
      {shown.map((image, i) => {
        const more = hidden > 0 && i === shown.length - 1
        const label = more ? moreLabel(total, hidden) : null
        const cell = cn(
          "relative block w-full min-w-0 overflow-hidden rounded-[var(--hx-image-grid-radius,var(--radius-md))] bg-[color:var(--hx-image-grid-placeholder,var(--muted))]",
          onOpen && "cursor-zoom-in outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )
        const content = (
          <>
            <GridImage image={image} eager={loading === "eager"} />
            {more ? (
              <span
                data-slot="image-grid-more"
                aria-hidden={onOpen ? true : undefined}
                className="absolute inset-0 flex items-center justify-center bg-[color:var(--hx-image-grid-more-bg,color-mix(in_oklab,var(--background)_72%,transparent))] text-sm font-medium text-[color:var(--hx-image-grid-more-fg,var(--foreground))] backdrop-blur-[2px]"
              >
                {label}
              </span>
            ) : null}
          </>
        )
        const key = image.key ?? `${i}:${image.src}`
        const box = { aspectRatio: String(cellRatio) }
        if (onOpen) {
          const name = more && (typeof label === "string" || typeof label === "number") ? `${image.alt}, ${label}` : image.alt
          return (
            <button key={key} type="button" data-slot="image-grid-cell" aria-label={name} className={cell} style={box} onClick={() => onOpen(i)}>
              {content}
            </button>
          )
        }
        return (
          <div key={key} data-slot="image-grid-cell" className={cell} style={box}>
            {content}
          </div>
        )
      })}
    </div>
  )
}

export { ImageGrid }
