/**
 * 会话贴底跟随与轮次标题的纯逻辑 (Conversation / AssistantMessage 用, 服务端可用, 不碰 DOM).
 * 跟随规则对标 T3 Code 的 timelineViewport: 离底 endBand 像素以内都算 "在底部";
 * 只有往上滚并且离开这一段才松开 (流式长高, 滚动区变矮造成的短暂离底不算); 回到这一段内重新跟随.
 */
import type { AgentMessage } from "./types";

/** 离底部多少像素以内算 "在底部" (Conversation 的 endBand 默认值) */
export const STICK_THRESHOLD = 48;

export interface ScrollMetrics {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}

/** 离底部还有多少像素 (不小于 0) */
export function endGap(m: ScrollMetrics): number {
  return Math.max(0, m.scrollHeight - m.scrollTop - m.clientHeight);
}

/** 容差归一: 负数, NaN, Infinity 之类的无效值退回默认 */
export function normalizeBand(band: number | undefined): number {
  return band != null && Number.isFinite(band) && band >= 0 ? band : STICK_THRESHOLD;
}

/** 在不在底部那一段里 */
export function atEnd(m: ScrollMetrics, band: number = STICK_THRESHOLD): boolean {
  return endGap(m) <= normalizeBand(band);
}

/**
 * 一次滚动之后还跟不跟随.
 * following: 滚动前的状态; lastTop: 上一次的 scrollTop; band: 底部容差.
 * 往上滚 (scrollTop 变小) 且已离开底部一段: 松开; 落在底部一段内且没在往上滚: 跟随; 其余保持.
 */
export function followAfterScroll(following: boolean, m: ScrollMetrics, lastTop: number, band: number = STICK_THRESHOLD): boolean {
  const up = m.scrollTop < lastTop - 1;
  const near = atEnd(m, band);
  if (up) return near ? following : false;
  if (near) return true;
  return following;
}

/** 尺寸变了 (内容长高 / 滚动区变矮) 之后要不要把 scrollTop 拉到底 */
export function shouldPin(following: boolean, m: ScrollMetrics): boolean {
  return following && endGap(m) > 1;
}

/** 一轮助手消息里各处标题 / 提示要不要画 (singleTitle: 只留外层轮次头) */
export interface TurnChrome {
  /** 轮次头 "已处理 1 分 05 秒 · 12 次调用" (结束且有过程时才有) */
  header: boolean;
  /** 活动分组结束后的标题写 "已处理 N 秒" (false 时改写成动作摘要) */
  groupElapsed: boolean;
  /** 底部 "已停止" */
  stoppedNotice: boolean;
  /** 底部 "这一轮出错了" */
  errorNotice: boolean;
}

/**
 * singleTitle 关掉时与原来一样; 打开后:
 * 结束的轮里活动分组不再重复 "已处理 N 秒"; 有轮次头时 (它已写 "已停止") 底部不再出 "已停止";
 * 正文里已有错误提示 (带原文) 时底部不再出不带原因的 "这一轮出错了".
 */
export function turnChrome(message: Pick<AgentMessage, "status" | "parts" | "error">, singleTitle = false): TurnChrome {
  const streaming = message.status === "streaming";
  const header = !streaming && message.parts.some((p) => p.type === "tool" || p.type === "reasoning");
  if (!singleTitle) return { header, groupElapsed: true, stoppedNotice: message.status === "stopped", errorNotice: message.status === "error" };
  const inlineError = message.parts.some((p) => p.type === "notice" && p.kind === "error");
  return {
    header,
    groupElapsed: streaming,
    stoppedNotice: message.status === "stopped" && !header,
    errorNotice: message.status === "error" && !inlineError,
  };
}
