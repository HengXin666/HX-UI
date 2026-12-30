import { ActivityIcon, CpuIcon, GitPullRequestIcon, TimerIcon } from "lucide-react";
import { Metric, MetricGroup } from "@/components/ui/metric";
import type { DemoProps } from "../types";

/** 主机与仓库面板的一排指标: 涨是好事 / 坏事 (invert), 带走势和不带走势 */
export default function MetricDemo({ values }: DemoProps) {
  const variant = values.variant as "card" | "plain";
  const size = values.size as "sm" | "default" | "lg";
  const spark = values.spark === true;
  return (
    <div className="w-full max-w-4xl">
      <MetricGroup className="[--hx-metric-min:12rem]">
        <Metric variant={variant} size={size} icon={<CpuIcon />} label="CPU" value="38" unit="%" delta="-6%" trend="down" invert spark={spark ? [52, 48, 61, 55, 44, 41, 38] : undefined} hint="近 1 小时" />
        <Metric variant={variant} size={size} icon={<GitPullRequestIcon />} label="打开的 PR" value="12" delta="+3" trend="up" spark={spark ? [6, 7, 7, 9, 8, 10, 12] : undefined} hint="对比上周" />
        <Metric variant={variant} size={size} icon={<ActivityIcon />} label="错误" value="5" unit="次" delta="+2" trend="up" invert tone="destructive" spark={spark ? [1, 0, 2, 1, 3, 3, 5] : undefined} hint="今天" />
        <Metric variant={variant} size={size} icon={<TimerIcon />} label="构建耗时" value="2:41" delta="持平" trend="flat" spark={spark ? [160, 158, 170, 162, 161, 161, 161] : undefined} hint="最近 20 次中位数" />
      </MetricGroup>
    </div>
  );
}
