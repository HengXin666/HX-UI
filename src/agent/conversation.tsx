"use client";
/**
 * 会话滚动容器: 贴底跟随 (内容长高时自动滚到底), 用户往上翻就停住, 右下出现 "回到最新".
 * 内容高度变化用 ResizeObserver 监听, 不依赖消息数组 (代码高亮, 图片加载, 折叠展开都算);
 * 滚动区本身变矮 (输入区上方出审批卡, 状态条) 也贴底. 离底 endBand 以内都算 "在底部".
 * followEnd 变了 (传最后一条用户消息的 id) 就回到底部并恢复跟随: 发出新消息时不管翻到哪都回到最新.
 * 跟随规则的纯逻辑在 model/follow.ts.
 */
import * as React from "react";
import { ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { atEnd, followAfterScroll, normalizeBand, shouldPin, STICK_THRESHOLD } from "./model/follow";

export { STICK_THRESHOLD };

export interface StickToBottom {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  atBottom: boolean;
  scrollToBottom: (behavior?: ScrollBehavior) => void;
}

export interface StickToBottomOptions {
  /** 离底部多少像素以内算 "在底部" (默认 STICK_THRESHOLD = 48) */
  endBand?: number;
  /** 这个值变了就回到底部并恢复跟随 (首次挂载不算); 一般传最后一条用户消息的 id */
  followEnd?: React.Key | null;
}

export function useStickToBottom({ endBand: bandProp, followEnd }: StickToBottomOptions = {}): StickToBottom {
  const endBand = normalizeBand(bandProp);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = React.useState(true);
  const stick = React.useRef(true);
  const band = React.useRef(endBand);
  band.current = endBand;

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    stick.current = true;
    setAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    const content = contentRef.current;
    if (!el || !content) return;
    let last = el.scrollTop;
    const onScroll = () => {
      stick.current = followAfterScroll(stick.current, el, last, band.current);
      last = el.scrollTop;
      setAtBottom(atEnd(el, band.current));
    };
    // 用户主动往上滚 (滚轮 / 触摸) 时立刻松开, 不等 scroll 事件: 平滑滚轮的头几帧还在容差内,
    // 不先松开的话流式长高会把人拽回底部. 停在容差内时不再自动跟随, 往下滚回容差内 (或 followEnd 变了) 恢复
    const release = (e: Event) => {
      if (e instanceof WheelEvent && e.deltaY >= 0) return;
      stick.current = false;
    };
    // 内容长高或滚动区变矮: 跟随中拉到底; 没在跟随就按当前位置重算 "回到最新" (这时不会有 scroll 事件)
    const ro = new ResizeObserver(() => {
      if (shouldPin(stick.current, el)) el.scrollTop = el.scrollHeight;
      else setAtBottom(atEnd(el, band.current));
    });
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", release, { passive: true });
    el.addEventListener("touchmove", release, { passive: true });
    ro.observe(content);
    ro.observe(el);
    el.scrollTop = el.scrollHeight;
    last = el.scrollTop;
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", release);
      el.removeEventListener("touchmove", release);
      ro.disconnect();
    };
  }, []);

  // 容差变了: 按当前位置重算 "在底部"; 落进新的容差就恢复跟随
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = atEnd(el, endBand);
    if (near) stick.current = true;
    setAtBottom(near);
  }, [endBand]);

  // followEnd 变了: 等这一帧布局完 (新消息已经渲染) 再到底
  const seen = React.useRef(followEnd);
  React.useEffect(() => {
    if (Object.is(followEnd, seen.current)) return;
    seen.current = followEnd;
    stick.current = true;
    setAtBottom(true);
    const id = requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
  }, [followEnd]);

  return { scrollRef, contentRef, atBottom, scrollToBottom };
}

export interface ConversationProps extends React.ComponentProps<"div"> {
  /** 内容区的类名 (默认居中, 正文列宽 48rem, 内边距加在列外) */
  contentClassName?: string;
  /** 底部固定区 (输入框) */
  footer?: React.ReactNode;
  /**
   * 叠在会话区上的浮层 (例如弹出的编排面板 OrchestraDock), 相对会话区定位;
   * 可以用 var(--hx-footer-h) 避开底部输入区.
   */
  overlay?: React.ReactNode;
  /** 离底部多少像素以内算 "在底部" (默认 48): 这一段内继续跟随, "回到最新" 不出现 */
  endBand?: number;
  /** 变了就回到底部并恢复跟随 (首次挂载不算). 传最后一条用户消息的 id: 发出新消息时不管翻到哪都回到最新 */
  followEnd?: React.Key | null;
  /** "回到最新" 键: pill 带文字 (默认, 窄容器收成圆键), icon 始终是居中的圆形箭头键 (ChatGPT) */
  scrollButton?: "pill" | "icon";
}

export function Conversation({ children, className, contentClassName, footer, overlay, endBand, followEnd, scrollButton = "pill", ...rest }: ConversationProps) {
  const icon = scrollButton === "icon";
  const { scrollRef, contentRef, atBottom, scrollToBottom } = useStickToBottom({ endBand, followEnd });
  return (
    <div data-slot="conversation" className={cn("@container/conv relative flex min-h-0 flex-col", className)} {...rest}>
      <div ref={scrollRef} role="log" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto scrollbar-thin [overflow-anchor:none]">
        <div ref={contentRef} className={cn("mx-auto box-content flex max-w-3xl flex-col gap-6 px-4 py-6", contentClassName)}>
          {children}
        </div>
      </div>
      {/* 窄容器 (< 40rem, 手机): 收成右下角的圆形图标按钮, 不横在卡片文字中间 */}
      <div className={cn("pointer-events-none absolute inset-x-0 flex justify-center", !icon && "@max-xl/conv:justify-end @max-xl/conv:pr-3")} style={{ bottom: footer ? "calc(var(--hx-footer-h, 0px) + 12px)" : 12 }}>
        <button
          type="button"
          aria-label="回到最新"
          title="回到最新"
          tabIndex={atBottom ? -1 : 0}
          onClick={() => scrollToBottom()}
          className={cn(
            "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border bg-background/90 px-3 text-xs text-muted-foreground shadow-soft backdrop-blur transition-[opacity,transform] duration-200 hover:text-foreground @max-xl/conv:w-8 @max-xl/conv:justify-center @max-xl/conv:px-0",
            icon && "size-8 justify-center rounded-full bg-background px-0 text-foreground shadow-soft [&_svg]:size-4",
            atBottom ? "pointer-events-none translate-y-2 opacity-0" : "translate-y-0 opacity-100",
          )}
        >
          <ArrowDown className="size-3.5 shrink-0" />
          <span className={icon ? "sr-only" : "@max-xl/conv:sr-only"}>回到最新</span>
        </button>
      </div>
      {overlay}
      {footer && <FooterMeasure>{footer}</FooterMeasure>}
    </div>
  );
}

function FooterMeasure({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.parentElement?.style.setProperty("--hx-footer-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="shrink-0">
      {children}
    </div>
  );
}
