import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { seedModeOf, seedsFrom3, seedVars, themeContrast, isSeedColor } from "@/hooks/seed-theme";
import type { DemoProps } from "../types";

/** HX-AIOA v4 外观原型的 8 个预设 (底, 前景, 强调色) */
const SEED_PRESETS: Record<string, [string, string, string]> = {
  default: ["#17181A", "#E6E6E3", "#5ED3C3"],
  nord: ["#2E3440", "#ECEFF4", "#88C0D0"],
  tokyo: ["#1A1B26", "#C0CAF5", "#7AA2F7"],
  ocean: ["#0F172A", "#E2E8F0", "#A78BFA"],
  gruvbox: ["#282828", "#D4BE98", "#A9B665"],
  onedark: ["#282C34", "#ABB2BF", "#61AFEF"],
  vesper: ["#101010", "#FFFFFF", "#FFC799"],
  monokai: ["#272822", "#F8F8F2", "#A6E22E"],
  light: ["#FAFAF9", "#1C1D1F", "#0B7D70"],
};

const NAV = ["收件箱", "Agent 看板", "全局进展", "落实总账"];

/** 三色 -> 14 seed -> 写到容器上; 容器里全是原生组件, 颜色全部由 seed 推导 */
export default function SeedSkinDemo({ values }: DemoProps) {
  const preset = SEED_PRESETS[String(values.preset)];
  const pick = (i: number, key: string) => (preset ? preset[i] : isSeedColor(String(values[key])) ? String(values[key]) : SEED_PRESETS.default[i]);
  const input = { bg: pick(0, "bg"), fg: pick(1, "fg"), accent: pick(2, "accent") };
  const contrast = Number(values.contrast);
  const seeds = seedsFrom3(input, contrast);
  const dark = seedModeOf(input.bg) === "dark";
  const report = themeContrast(seeds, contrast);
  const [on, setOn] = React.useState(true);
  return (
    <div data-skin="seed" className={dark ? "dark" : undefined} style={seedVars(seeds, contrast) as React.CSSProperties}>
      <div className="flex min-h-[640px] w-full bg-canvas font-sans text-foreground">
        <aside className="hidden w-52 shrink-0 flex-col gap-1 bg-sidebar p-3 text-sm text-sidebar-foreground sm:flex">
          <div className="px-2 pb-2 text-xs text-muted-foreground">工作台</div>
          {NAV.map((n, i) => (
            <div key={n} className={i === 1 ? "rounded-md bg-sidebar-accent px-2 py-1.5 text-sidebar-accent-foreground" : "rounded-md px-2 py-1.5 hover:bg-accent"}>{n}</div>
          ))}
        </aside>
        <main className="m-2 flex min-w-0 flex-1 flex-col gap-4 rounded-xl border bg-background p-5 sm:ml-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-base font-semibold">Agent 看板</div>
              <div className="truncate text-xs text-muted-foreground">3 个进行中 · 1 个需要你</div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="sm">筛选</Button>
              <Button size="sm">新建任务</Button>
            </div>
          </div>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">全部</TabsTrigger>
              <TabsTrigger value="run">进行中</TabsTrigger>
              <TabsTrigger value="done">已完成</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" dot="success">运行中</Badge>
                  <Badge variant="outline" dot="warning">待审批</Badge>
                  <Badge variant="outline" dot="destructive">失败 1</Badge>
                </div>
                <CardTitle className="mt-2">需求评审</CardTitle>
                <CardDescription>整理竞品分析, 输出下周排期。<a className="text-info underline-offset-2 hover:underline" href="#seed">查看对话</a></CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <Progress value={64} />
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="seed-notify">完成时通知我</Label>
                  <Switch id="seed-notify" checked={on} onCheckedChange={setOn} />
                </div>
                <Input placeholder="给 Agent 补充说明" />
                <pre className="overflow-hidden rounded-md bg-code-bg px-3 py-2 font-mono text-xs text-muted-foreground">pnpm run check:theme</pre>
              </CardContent>
            </Card>
            <div className="grid content-start gap-4">
              <Alert>
                <AlertTitle>对比度 {contrast.toFixed(2)}</AlertTitle>
                <AlertDescription>
                  {report.ok ? "9 组文字与底色全部达标" : `${report.failed} 组不达标`}
                </AlertDescription>
              </Alert>
              <div className="grid grid-cols-5 gap-2" aria-label="图表 5 色">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="h-8 rounded-md" style={{ background: `var(--chart-${n})` }} />
                ))}
              </div>
              <div className="grid gap-1 rounded-lg border p-3 text-xs">
                {report.checks.map((c) => (
                  <div key={c.name} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">{c.name}</span>
                    <span className={c.ok ? "tabular text-foreground" : "tabular text-destructive"}>{c.ratio.toFixed(2)} / {c.min}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
