import * as React from "react";
import { DocShell, type DocShellSection } from "@/components/ui/doc-shell";
import type { DemoProps } from "../types";

const SECTIONS: DocShellSection[] = [
  { id: "ds-summary", label: "结论" },
  { id: "ds-chain", label: "源码逐跳", items: [{ id: "ds-chain-1", label: "请求入口" }, { id: "ds-chain-2", label: "解析请求" }, { id: "ds-chain-3", label: "写日志头" }] },
  { id: "ds-proof", label: "证据" },
  { id: "ds-fix", label: "怎么修", items: [{ id: "ds-fix-1", label: "改动" }, { id: "ds-fix-2", label: "验证" }] },
  { id: "ds-owner", label: "找谁" },
];

const TEXT: Record<string, string> = {
  "ds-summary": "点击流日志头的客户端版本号直接取了前端请求里的字段, 前端没带时落成 0。同一处的设备类型早就改成取服务端值了。",
  "ds-chain-1": "请求经接入层转到业务服务, 按 cgiName 分发到通用上报口。",
  "ds-chain-2": "前端 JSON 按字段原名转成协议结构, 字段缺失时保持默认值, 不报错。",
  "ds-chain-3": "写日志头时设备类型取服务端值, 版本号取前端值。",
  "ds-proof": "历史提交里只改了设备类型这一行, 版本号那一行没跟着改。",
  "ds-fix-1": "前端值为 0 时用服务端拿到的版本号兜底。",
  "ds-fix-2": "抓一条请求, 灰度后看日志头的版本号不再为 0。",
  "ds-owner": "业务服务的负责人改两行, 上报口的作者帮忙确认。",
};

function Block({ id, title, level }: { id: string; title: string; level: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className={level === 2 ? "pt-8" : "pt-5"}>
      <H id={id} className={level === 2 ? "text-xl font-semibold" : "text-base font-semibold"}>{title}</H>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{TEXT[id]}</p>
      <div className="mt-3 h-40 rounded-lg border bg-muted/40" aria-hidden />
    </div>
  );
}

export default function DocShellDemo({ values }: DemoProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="h-[560px] overflow-y-auto">
      <DocShell
        sections={SECTIONS}
        scrollContainer={ref}
        updateHash={false}
        offset={Number(values.offset)}
        navTitle={String(values.navTitle)}
        tocTitle={String(values.tocTitle)}
        navFooter="源码固定到提交, 2026-12-22 核对"
        className="min-h-0"
        header={
          <header className="border-b px-5 py-6">
            <div className="text-xs text-muted-foreground">排查报告</div>
            <div className="mt-1 text-2xl font-semibold">点击流里的客户端版本号, 为什么是 0</div>
          </header>
        }
      >
        <div className="pb-[60vh]">
          {SECTIONS.map((s) => (
            <section key={s.id}>
              <Block id={s.id} title={String(s.label)} level={2} />
              {s.items?.map((i) => <Block key={i.id} id={i.id} title={String(i.label)} level={3} />)}
            </section>
          ))}
        </div>
      </DocShell>
    </div>
  );
}
