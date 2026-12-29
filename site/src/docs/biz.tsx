import type * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { sectionOf } from "./sections";
import { cn } from "@/lib/utils";
import type { BizMeta, DocEntry, ThemeVar } from "./types";

const GUIDE = "https://github.com/HengXin666/HX-UI/blob/main/CONTRIBUTING.md#业务特化组件";
const ISSUE = (n: BizMeta["issue"]) =>
  typeof n === "number" ? `https://github.com/HengXin666/HX-UI/issues/${n}` : `https://github.com/${n.replace("#", "/issues/")}`;

const RULES = [
  { no: "01", title: "只用令牌", body: "颜色, 圆角, 阴影只走令牌和主题变量, 组件文件里没有裸色值。npm run check 会查。" },
  { no: "02", title: "可主题化", body: "组件变量 --hx-<组件>-* 默认引用基础令牌, 在 biz.themeVars 里登记, 像 VS Code 的 contribution points 一样由主题或插件覆盖。" },
  { no: "03", title: "专业质量", body: "亮暗都看过, 键盘可达, 减弱动效有终态, 状态变化有过渡, 文档里有真实场景的演示。" },
  { no: "04", title: "用发布版", body: "组件发版后, 消费仓库升级 @hx/ui, 改用库里的导出并删掉本地副本。" },
];

const FLOW = ["HX-UI 开 issue", "实现 + 文档条目 + biz 元数据", "PR 写 Why, 消费方, 晋升条件", "发版", "消费方升级并删本地副本"];

/** 业务特化分区页: 收录规则和流程, 条目列表在上方色带里 */
export function BizGuide() {
  return (
    <section aria-labelledby="biz-rules" className="border-b px-5 py-12 md:px-10 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-wide text-muted-foreground">收录规则</p>
          <h2 id="biz-rules" className="mt-2 text-3xl font-medium tracking-[-0.03em]">缺组件, 先进 HX-UI</h2>
          <p className="mt-3 max-w-2xl text-pretty text-muted-foreground">分类只靠文档条目上的 biz 元数据, 组件按种类放在原来的目录里。删掉元数据就晋升为通用组件, 地址回到原分区。</p>
        </div>
        <a href={GUIDE} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          贡献指南<ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
      <ul className="mt-8 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {RULES.map((r) => (
          <li key={r.no} className="bg-card p-5">
            <p className="font-mono text-xs text-[var(--cat-ink)]">{r.no}</p>
            <p className="mt-2 font-medium">{r.title}</p>
            <p className="mt-2 text-sm text-pretty text-muted-foreground">{r.body}</p>
          </li>
        ))}
      </ul>
      <ol className="mt-8 flex flex-wrap items-center gap-2 text-sm" aria-label="流程">
        {FLOW.map((f, i) => (
          <li key={f} className="flex items-center gap-2">
            <span className="inline-flex h-8 items-center gap-2 rounded-full border bg-card px-3">
              <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>{f}
            </span>
            {i < FLOW.length - 1 && <span aria-hidden className="text-muted-foreground">→</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-pretty">{children}</dd>
    </div>
  );
}

/** 组件页上的业务特化事实: 谁在用, 为什么, 晋升条件, 主题变量 */
export function BizFacts({ biz, home }: { biz: BizMeta; home: DocEntry["home"] }) {
  return (
    <aside aria-label="业务特化" className="mt-6 rounded-xl border bg-card/40 p-4 text-sm">
      <dl className="grid gap-2">
        <Fact label="消费方">{biz.consumers.join(", ")}{biz.brand ? ` · 品牌 ${biz.brand}` : ""}</Fact>
        <Fact label="为什么">{biz.why}</Fact>
        {biz.promote && <Fact label="晋升条件">{biz.promote}</Fact>}
        {home && <Fact label="晋升后">{`${sectionOf(home.section).title} / ${home.group}`}</Fact>}
        <Fact label="Issue"><a href={ISSUE(biz.issue)} target="_blank" rel="noreferrer" className="text-[var(--cat-ink)] hover:underline">{typeof biz.issue === "number" ? `#${biz.issue}` : biz.issue}</a></Fact>
      </dl>
      {biz.themeVars.length > 0 && <ThemeVarTable vars={biz.themeVars} className="mt-4" />}
    </aside>
  );
}

/** 组件登记的 --hx-* 主题变量 */
export function ThemeVarTable({ vars, className }: { vars: ThemeVar[]; className?: string }) {
  return (
    <table className={cn("w-full text-left", className)}>
      <caption className="mb-2 text-left text-muted-foreground">主题变量</caption>
      <thead className="text-xs text-muted-foreground"><tr><th className="py-1 font-normal">变量</th><th className="py-1 font-normal">默认值</th><th className="py-1 font-normal">用途</th></tr></thead>
      <tbody>
        {vars.map((v) => (
          <tr key={v.name} className="border-t"><td className="py-1.5 pr-3 font-mono text-xs">{v.name}</td><td className="py-1.5 pr-3 font-mono text-xs">{v.default}</td><td className="py-1.5">{v.description}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
