import type { ReactNode } from "react";
import { GaugeCover, TextCover, TrendCover, gaugeCoverAriaLabel, textCoverAriaLabel, trendCoverAriaLabel } from "@/data";
import type { DemoProps } from "../types";

// 演示数据为虚构. 信息流封面墙里三种没有图片的条目: 价格走势, 额度用量, 纯文字快讯.
// CoverCard 还在另一处开发, 这里用一个普通的圆角卡片外壳代替它的 cover 插槽.
const DDR5 = [899, 899, 919, 929, 939, 949, 969, 989, 999, 1019, 1029, 1039, 1049, 1039, 1059, 1069, 1069].map((p, i) => ({ d: `#${i + 1}`, p }));

function Card({ cover, title, meta, label }: { cover: ReactNode; title: string; meta: string; label: string }) {
  return (
    <article aria-label={label} className="overflow-hidden rounded-xl border bg-card">
      {cover}
      <div className="px-3 py-2.5">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{title}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{meta}</p>
      </div>
    </article>
  );
}

export default function CoverPartsDemo({ values }: DemoProps) {
  const aspect = values.aspect === "1/1" ? 1 : values.aspect === "16/9" ? 16 / 9 : 4 / 3;
  const trend = { value: "¥1,069", caption: "金百达 DDR5 6000 16G×2 · 京东自营", data: values.empty ? [] : DDR5, x: "d", y: "p" };
  const gauge = { value: 0.92, label: "D1 今日写入", detail: "9.2 万 / 10 万" };
  const text = { title: "三个推送方案实测一周：ntfy、Bark 与 Gotify 在弱网和锁屏下的到达率", caption: "ntfy · Bark · Gotify" };
  const cards = [
    { key: "trend", cover: <TrendCover {...trend} aspect={aspect} />, title: "DDR5 一个月涨了 170 元", meta: "价格监控 · 2 小时前", label: trendCoverAriaLabel(trend) },
    { key: "gauge", cover: <GaugeCover {...gauge} aspect={aspect} />, title: "D1 写入额度快用完了", meta: "额度 · 今天 21:40", label: gaugeCoverAriaLabel(gauge) },
    { key: "text", cover: <TextCover {...text} aspect={aspect} />, title: "推送方案对比", meta: "快讯 · 昨天", label: textCoverAriaLabel(text) },
  ];
  return (
    <div className="grid w-full max-w-3xl gap-6">
      {([["宽卡 · 240px", 240], ["窄卡 · 156px", 156]] as const).map(([name, w]) => (
        <section key={name}>
          <p className="mb-2 text-xs text-muted-foreground">{name}</p>
          <div className="flex flex-wrap items-start gap-3">
            {cards.map((c) => (
              <div key={c.key} style={{ width: w }}>
                <Card cover={c.cover} title={c.title} meta={c.meta} label={c.label} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-[11px] text-muted-foreground">演示数据为虚构。封面 aria-hidden，卡片的可访问名来自 trendCoverAriaLabel 等函数。</p>
    </div>
  );
}
