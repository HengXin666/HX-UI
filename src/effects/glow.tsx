/**
 * 流光着色: 一道柔和的渐变光扫过内容. 与 HX-AIOA KitGlow 同一份画法, 样式在 styles/effects.css 的 .hx-glow.
 * 颜色只取令牌 (info -> chart-4 -> chart-3, 可用 --hx-glow-1..3 覆盖), 一轮 2200ms (扫 1600 + 停 600, 可用 --hx-glow-duration 覆盖), 系统减弱动效时不出光.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type GlowLook = "blend" | "ink";
export type GlowTrigger = "always" | "hover" | "once";

export interface GlowProps extends React.HTMLAttributes<HTMLElement> {
  /** blend 混合着色 (浅色 lighten, 深色 darken, 要放在不透明的底上); ink 只染字本身, 放在任何底上 */
  look?: GlowLook;
  /** always 常驻循环; hover 指针停在上面时循环 (只在有悬停的设备上); once 每当 play 变大扫一次 */
  trigger?: GlowTrigger;
  /** trigger="once" 时的播放计数, 0 不扫 */
  play?: number;
  /** 外层元素; 包块级内容用 div */
  as?: "span" | "div";
}

export function Glow({ look = "blend", trigger = "hover", play = 0, as: Tag = "span", className, children, ...rest }: GlowProps) {
  const band = look === "blend" && (trigger !== "once" || play > 0);
  // ink 没有光带元素, once 靠两个同样的动画名轮换来重播
  const replay = trigger === "once" && play > 0 ? (play % 2 ? "a" : "b") : undefined;
  return (
    <Tag {...rest} data-slot="glow" data-look={look} data-trigger={trigger} data-play={replay} className={cn("hx-glow", look === "blend" && "relative", className)}>
      {children}
      {band && (
        <span className="hx-glow-clip" aria-hidden>
          <span key={trigger === "once" ? play : trigger} className="hx-glow-band" />
        </span>
      )}
    </Tag>
  );
}
