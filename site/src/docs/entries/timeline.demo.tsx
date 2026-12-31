import { CheckIcon, GitMergeIcon, MessageSquareIcon, TriangleAlertIcon } from "lucide-react";
import { Timeline, type TimelineItem } from "@/components/ui/timeline";
import type { DemoProps } from "../types";

const ITEMS: TimelineItem[] = [
  { key: "a", title: "需求评审 开始", who: "产品组 Agent", time: "09:12", text: "读取 3 份竞品文档, 整理差异表。", tone: "info" },
  { key: "b", title: "生成排期草稿", who: "规划 Agent", time: "09:40", tone: "success", text: "下周 5 个任务, 已分给开发组。" },
  { key: "c", title: "等待你批准预算", who: "财务 Agent", time: "10:05", tone: "warning", text: "需要你在 Hark 里批准。" },
  { key: "d", title: "构建失败", who: "CI", time: "10:21", tone: "destructive" },
  { key: "e", title: "正在重跑测试", who: "开发组 Agent", time: "刚刚", live: true },
];
const ICONS = [<MessageSquareIcon key="1" />, <CheckIcon key="2" />, <TriangleAlertIcon key="3" />, <TriangleAlertIcon key="4" />, <GitMergeIcon key="5" />];

/** 群里一个回合的进展: 时间, 谁, 语气只染节点, 最后一项进行中 */
export default function TimelineDemo({ values }: DemoProps) {
  const items = values.icons ? ITEMS.map((it, i) => ({ ...it, icon: ICONS[i] })) : ITEMS;
  return (
    <div className="w-full max-w-lg">
      <Timeline items={items} density={values.density as "default" | "compact"} timePosition={values.timePosition as "end" | "start"} aria-label="回合进展" />
    </div>
  );
}
