/**
 * 作者条: 头像, 名字, 一行灰色元信息, 右侧可选一个操作. 文章流条目 (ArticleRow) 与阅读页 (ArticleReader) 共用.
 *
 *   <Byline avatar={<Avatar size="sm">…</Avatar>} name="价格观察" meta="整理自 什么值得买 · 2 小时前" action={<Button size="sm">关注</Button>} />
 *
 * 纯展示, 不需要 "use client"; 颜色只用令牌.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export interface BylineProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** 头像节点, 一般是 Avatar */
  avatar?: React.ReactNode;
  name: React.ReactNode;
  /** 名字后面的灰色元信息; 数组时用 " · " 连接 */
  meta?: React.ReactNode | React.ReactNode[];
  /** 右侧一个操作 */
  action?: React.ReactNode;
  /** "sm": 文章流里用 (12px); "default": 阅读页 (14px 名字, 13px 元信息) */
  size?: "sm" | "default";
}

export function joinMeta(meta: React.ReactNode | React.ReactNode[], sep = " · "): React.ReactNode {
  if (!Array.isArray(meta)) return meta;
  return meta.filter((m) => m != null && m !== false && m !== "").map((m, i) => (
    <React.Fragment key={i}>{i > 0 ? sep : null}{m}</React.Fragment>
  ));
}

export function Byline({ avatar, name, meta, action, size = "default", className, ...rest }: BylineProps) {
  const sm = size === "sm";
  return (
    <div data-slot="byline" data-size={size} className={cn("flex min-w-0 items-center", sm ? "gap-2" : "gap-3", className)} {...rest}>
      {avatar ? <span className="shrink-0">{avatar}</span> : null}
      <div className={cn("flex min-w-0 flex-1", sm ? "items-baseline gap-1.5" : "flex-col gap-0.5")}>
        <span className={cn("truncate font-medium text-foreground", sm ? "text-xs" : "text-sm")}>{name}</span>
        {meta != null ? <span className={cn("truncate text-muted-foreground", sm ? "text-xs" : "text-[13px]")}>{joinMeta(meta)}</span> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
