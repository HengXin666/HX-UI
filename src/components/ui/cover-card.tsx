"use client";

/**
 * 封面卡: 封面 + 最多 titleLines 行标题 + 一行灰色元信息, 封面左下可叠一枚纯文字标记. 整卡是一个链接或按钮.
 *
 *   <CoverCard cover={<img src="…" alt="" />} aspect={4 / 3} overlay="文章 · 8 分钟"
 *     title="DDR5 一个月涨了 19%, 现在装机该怎么买" meta={["什么值得买", "2 小时前", "2.3 万阅读"]} href="/feed/123" />
 *
 * - 可访问名是标题; overlay 与 meta 进 aria-describedby; 焦点环画在整卡外沿 (outline, 不被圆角裁切)
 * - hover 只做轻微上移 (transform, 200ms), 减弱动效时不动
 * - 不出错图, 不放操作按钮, 不绑数据结构; 图片失败时调用方换成文字封面
 * 颜色只用令牌和本组件登记的主题变量 (文档条目 biz.themeVars).
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { joinMeta } from "./byline";
import { Skeleton } from "./skeleton";

type Base = Omit<React.HTMLAttributes<HTMLElement>, "title" | "onClick" | "children">;

export interface CoverCardProps extends Base {
  /** 封面: 图片, 文字封面, 任意节点. 给了 aspect 时 img / video / svg 铺满并裁切 */
  cover?: React.ReactNode;
  /** 封面宽高比 (如 4 / 3); 不传则按封面内容高度 */
  aspect?: number;
  /** 封面左下的纯文字标记, 如 "文章 · 8 分钟" */
  overlay?: React.ReactNode;
  /** 标题, 也是整卡的可访问名 */
  title: React.ReactNode;
  /** 标题最多几行, 超出省略. 默认 2 */
  titleLines?: number;
  /** 灰色元信息, 单行, 超宽省略; 数组时用 " · " 连接 */
  meta?: React.ReactNode | React.ReactNode[];
  /** 整卡链接 */
  href?: string;
  target?: React.AnchorHTMLAttributes<HTMLAnchorElement>["target"];
  rel?: string;
  /** 路由库的链接组件 (如 react-router 的 Link), 收 href 时用它代替 <a> */
  linkAs?: React.ElementType;
  /** 没有 href 时整卡是一个按钮 */
  onClick?: React.MouseEventHandler<HTMLElement>;
  /** compact: 手机窄卡, 标题 14px, meta 只留第一项 */
  size?: "default" | "compact";
}

const ROOT =
  "group/cover-card relative flex w-full min-w-0 flex-col overflow-hidden border bg-card text-left text-card-foreground no-underline " +
  "rounded-[var(--hx-cover-card-radius,var(--radius-xl))] " +
  "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring " +
  "motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out " +
  "motion-safe:hover:translate-y-[var(--hx-cover-card-hover-lift,-2px)] motion-safe:focus-visible:translate-y-0";

function CoverCardRoot({
  cover,
  aspect,
  overlay,
  title,
  titleLines = 2,
  meta,
  href,
  target,
  rel,
  linkAs,
  onClick,
  size = "default",
  className,
  ...rest
}: CoverCardProps) {
  const id = React.useId();
  const compact = size === "compact";
  const titleId = `${id}-t`;
  const overlayId = overlay != null && overlay !== false ? `${id}-o` : undefined;
  const metaValue = compact && Array.isArray(meta) ? meta.find((m) => m != null && m !== false && m !== "") : meta;
  const metaId = metaValue != null && metaValue !== false && metaValue !== "" ? `${id}-m` : undefined;
  const describedBy = [overlayId, metaId, rest["aria-describedby"]].filter(Boolean).join(" ") || undefined;

  const body = (
    <>
      {cover != null ? (
        <div
          data-slot="cover-card-cover"
          className={cn(
            "relative w-full overflow-hidden bg-[var(--hx-cover-card-cover-bg,var(--muted))]",
            aspect ? "[&>img]:size-full [&>img]:object-cover [&>svg]:size-full [&>video]:size-full [&>video]:object-cover" : "[&>img]:block [&>img]:w-full",
          )}
          style={aspect ? { aspectRatio: String(aspect) } : undefined}
        >
          {cover}
          {overlayId ? (
            <span
              id={overlayId}
              data-slot="cover-card-overlay"
              className={cn(
                "absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-md bg-[var(--hx-cover-card-overlay-bg,color-mix(in_oklab,var(--background)_78%,transparent))] px-1.5 py-0.5 leading-4 text-muted-foreground backdrop-blur-sm",
                compact ? "text-[11px]" : "text-xs",
              )}
            >
              {overlay}
            </span>
          ) : null}
        </div>
      ) : null}
      <span data-slot="cover-card-body" className={cn("flex min-w-0 flex-col", compact ? "gap-1 px-2.5 pt-2 pb-2.5" : "gap-1.5 px-3 pt-2.5 pb-3")}>
        <span
          id={titleId}
          data-slot="cover-card-title"
          className={cn("overflow-hidden font-medium break-words text-foreground [-webkit-box-orient:vertical] [display:-webkit-box]", compact ? "text-sm leading-5" : "text-[15px] leading-[22px]")}
          style={{ WebkitLineClamp: Math.max(1, titleLines) }}
        >
          {title}
        </span>
        {metaId ? (
          <span id={metaId} data-slot="cover-card-meta" className="block truncate text-xs leading-4 text-muted-foreground">
            {joinMeta(metaValue)}
          </span>
        ) : null}
      </span>
    </>
  );

  const common = {
    ...rest,
    "data-slot": "cover-card",
    "data-size": size,
    "aria-labelledby": titleId,
    "aria-describedby": describedBy,
    className: cn(ROOT, className),
  };

  if (href !== undefined) {
    const Link = linkAs ?? "a";
    return (
      <Link {...common} href={href} target={target} rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)} onClick={onClick}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button {...(common as React.ButtonHTMLAttributes<HTMLButtonElement>)} type="button" onClick={onClick} className={cn(common.className, "cursor-pointer appearance-none p-0 font-[inherit]")}>
        {body}
      </button>
    );
  }
  return (
    <article {...common}>
      {body}
    </article>
  );
}

export interface CoverCardSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 与真卡相同的封面比例; 不给时 4 / 3 */
  aspect?: number;
  titleLines?: number;
  size?: "default" | "compact";
}

/** 同尺寸占位. aria-hidden; 外层容器 (如 Masonry 的 loading) 负责 aria-busy */
function CoverCardSkeleton({ aspect = 4 / 3, titleLines = 2, size = "default", className, ...rest }: CoverCardSkeletonProps) {
  const compact = size === "compact";
  return (
    <div
      aria-hidden
      data-slot="cover-card-skeleton"
      className={cn("flex w-full flex-col overflow-hidden border bg-card rounded-[var(--hx-cover-card-radius,var(--radius-xl))]", className)}
      {...rest}
    >
      <Skeleton className="w-full rounded-none" style={{ aspectRatio: String(aspect) }} />
      <div className={cn("flex flex-col", compact ? "gap-1 px-2.5 pt-2 pb-2.5" : "gap-1.5 px-3 pt-2.5 pb-3")}>
        {Array.from({ length: Math.max(1, titleLines) }, (_, i) => (
          <div key={i} className={cn("flex items-center", compact ? "h-5" : "h-[22px]")}>
            <Skeleton className={cn("h-3.5", i === titleLines - 1 && titleLines > 1 ? "w-3/5" : "w-full")} />
          </div>
        ))}
        <div className="flex h-4 items-center">
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
    </div>
  );
}

export const CoverCard = Object.assign(CoverCardRoot, { Skeleton: CoverCardSkeleton });
export { CoverCardSkeleton };
