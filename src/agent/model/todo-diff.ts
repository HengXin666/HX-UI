/**
 * To-do list diff of the DSH 0.3 to-do card (pure, server-safe).
 * Ported from @deepseek-ai/dsh-client-ui-tool (todo-diff-model); Copyright (c) DeepSeek, MIT License
 */
import type { TodoItem } from "../tool/views/data";

export const TODO_STATUS_LABEL: Record<string, string> = { completed: "已完成", in_progress: "进行中", pending: "待处理", cancelled: "已取消" };

export interface TodoDiff {
  caption: string;
  summary: string;
  items: { item: TodoItem; change?: "added" | "removed" | "updated"; previous?: string }[];
  unchanged: TodoItem[];
}

/** The to-do list against the previous one: added, status changes and removals; the rest folds under "N 项未变化" */
export function todoDiff(current: readonly TodoItem[], previous: readonly TodoItem[] | null): TodoDiff {
  const before = new Map((previous ?? []).map((t) => [t.content, t]));
  const items: TodoDiff["items"] = [];
  const unchanged: TodoItem[] = [];
  let added = 0;
  let updated = 0;
  for (const item of current) {
    const prev = before.get(item.content);
    before.delete(item.content);
    if (!prev) {
      added++;
      items.push({ item, change: "added" });
    } else if (prev.status !== item.status) {
      updated++;
      items.push({ item, change: "updated", previous: TODO_STATUS_LABEL[prev.status] });
    } else unchanged.push(item);
  }
  for (const item of before.values()) items.push({ item, change: "removed" });
  const summary = [added ? `新增 ${added}` : "", updated ? `更新 ${updated}` : "", before.size ? `移除 ${before.size}` : ""].filter(Boolean).join(" · ");
  return { caption: previous === null ? "首次记录" : "与上次清单相比", summary: summary || "清单没有变化", items, unchanged };
}
