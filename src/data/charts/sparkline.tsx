"use client";

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { useId } from "react";
import { useChartAnimation } from "./animation";
import { resolveYAxis, type YDomain } from "./helpers";

export interface SparklineProps {
  values: number[];
  color?: string;
  /** 高度: 像素, 或任意 CSS 长度 (如 "100%", 父元素要有确定高度) */
  height?: number | string;
  /**
   * values[0] 的序号. 滑动窗口 (末尾追加, 开头丢弃) 时每次加 1,
   * 点按序号配对, 整条线平滑左移而不是原地变形.
   */
  offset?: number;
  /** 是否动画, 默认 true. 首次绘制一次, 之后只动增量 */
  animate?: boolean;
  /**
   * y 范围, 默认 "auto": 下限按数据取整齐的值, 小幅涨跌也看得出来; 计数, 占比传 [0, "auto"] (旧版行为).
   * 面积从可见下限填起.
   */
  domain?: YDomain;
}

/** 迷你折线: 指标卡里用, 无轴无提示. */
export function Sparkline({ values, color = "var(--brand)", height = 36, offset = 0, animate = true, domain = "auto" }: SparklineProps) {
  const id = useId().replace(/:/g, "");
  const data = values.map((v, i) => ({ i: offset + i, v }));
  const y = resolveYAxis(values, domain);
  const anim = useChartAnimation({ match: { dataKey: "i" }, duration: 240, disabled: !animate }, data.length);
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
          <defs>
            <linearGradient id={`sp-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={y.domain} />
          <Area dataKey="v" type="monotone" stroke={color} strokeWidth={1.75} fill={`url(#sp-${id})`} baseValue={y.baseValue} {...anim} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
