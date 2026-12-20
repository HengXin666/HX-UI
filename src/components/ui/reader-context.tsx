"use client";
/**
 * ArticleReader 给它槽位里的组件 (Toc, NextUp, ReadingProgress, 互动栏) 的布局信息:
 * 宽屏还是窄屏 (按容器宽度), 滚动容器, 粘顶页头高度. 不在 ArticleReader 里时是 null, 组件按自己的 props 走.
 */
import * as React from "react";
import type { ScrollContainerLike } from "@/hooks/use-scroll-progress";

export interface ReaderLayout {
  /** "wide": 三栏; "narrow": 单栏, 目录进抽屉, 互动栏变底栏 */
  layout: "wide" | "narrow";
  /** 所在的滚动容器 (ArticleReader 的 scrollContainer, 没给就自动找) */
  scrollContainer?: ScrollContainerLike;
  /** 粘顶页头高度 (px), 目录跳转和粘顶栏都让出它 */
  offset: number;
  /** 正文容器; Toc 没给 items / source 时从这里收集标题, ReadingProgress 按它算进度 */
  body?: React.RefObject<HTMLElement | null>;
}

export const ReaderLayoutContext = React.createContext<ReaderLayout | null>(null);

export function useReaderLayout(): ReaderLayout | null {
  return React.useContext(ReaderLayoutContext);
}
