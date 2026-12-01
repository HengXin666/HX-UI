import { Tag } from "@/components/ui/tag";
import type { DemoProps } from "../types";

type Tone = "neutral" | "brand" | "success" | "warning" | "destructive" | "info";
const ROWS: [string, string, string][] = [
  ["feat", "console", "新增提交详情的逐文件 diff"],
  ["fix", "wiki", "相对链接跳到对应页面"],
  ["docs", "readme", "补充路由表"],
];

/** 真实场景: 提交列表里的类型和范围标签 */
export default function TagDemo({ values }: DemoProps) {
  const variant = values.variant as "soft" | "outline" | "solid";
  return (
    <div className="w-full max-w-md divide-y rounded-xl border bg-card shadow-soft">
      {ROWS.map(([type, scope, title], i) => (
        <div key={type} className="flex items-center gap-2 px-4 py-3 text-sm">
          <Tag tone={i === 0 ? (values.tone as Tone) : i === 1 ? "destructive" : "info"} variant={variant} dot={!!values.dot}>
            {type}
          </Tag>
          <Tag variant="outline" size="sm">{scope}</Tag>
          <span className="truncate">{title}</span>
          <Tag mono size="sm" className="ml-auto">{["a1b2c3d", "9f8e7d6", "4c5b6a7"][i]}</Tag>
        </div>
      ))}
    </div>
  );
}
