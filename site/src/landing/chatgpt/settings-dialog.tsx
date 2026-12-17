"use client";
// Settings: vertical tabs on the left, rows of label + control on the right
import * as React from "react";
import { toast } from "sonner";
import { AppWindow, Bell, Database, Lock, Play, Settings, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme, type ThemeMode } from "@/hooks/use-theme";

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 border-b py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Pick({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, string][]; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-9 w-auto gap-1 rounded-lg border-0 bg-transparent px-2.5 shadow-none hover:bg-accent dark:bg-transparent dark:hover:bg-accent">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" className="rounded-2xl p-1.5">
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v} className="h-9 rounded-[10px]">
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Toggle({ label, hint, defaultChecked }: { label: string; hint?: string; defaultChecked?: boolean }) {
  const [on, setOn] = React.useState(!!defaultChecked);
  return (
    <Row label={label} hint={hint}>
      <Switch aria-label={label} checked={on} onCheckedChange={setOn} />
    </Row>
  );
}

const TABS = [
  { id: "general", label: "常规", icon: <Settings /> },
  { id: "notifications", label: "通知", icon: <Bell /> },
  { id: "personalization", label: "个性化", icon: <Sparkles /> },
  { id: "apps", label: "应用", icon: <AppWindow /> },
  { id: "data", label: "数据管理", icon: <Database /> },
  { id: "security", label: "安全", icon: <Lock /> },
  { id: "account", label: "账户", icon: <UserRound /> },
];

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { mode, setMode } = useTheme();
  const [accent, setAccent] = React.useState("default");
  const [lang, setLang] = React.useState("auto");
  const [voice, setVoice] = React.useState("cove");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(600px,calc(100dvh-2rem))] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[680px]">
        <DialogTitle className="sr-only">设置</DialogTitle>
        <DialogDescription className="sr-only">常规, 通知, 个性化等设置</DialogDescription>
        <Tabs defaultValue="general" orientation="vertical" className="h-full min-h-0 flex-col gap-0 sm:flex-row">
          <TabsList variant="line" className="w-full shrink-0 flex-row items-stretch gap-0.5 overflow-x-auto p-2 pt-12 sm:h-full! sm:w-48 sm:flex-col sm:justify-start sm:pt-12">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="h-9 flex-none justify-start gap-2 rounded-[10px] px-2.5 text-sm font-normal text-foreground! after:hidden data-[state=active]:border-transparent! data-[state=active]:bg-accent! data-[state=active]:shadow-none! [&_svg]:size-[18px]">
                {t.icon}
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:pt-12">
            <TabsContent value="general">
              <h2 className="border-b pb-3 text-lg font-normal">常规</h2>
              <Row label="外观">
                <Pick label="外观" value={mode} onChange={(v) => setMode(v as ThemeMode)} options={[["system", "系统"], ["dark", "深色"], ["light", "浅色"]]} />
              </Row>
              <Row label="强调色">
                <Pick label="强调色" value={accent} onChange={setAccent} options={[["default", "默认"], ["blue", "蓝色"], ["green", "绿色"], ["orange", "橙色"], ["pink", "粉色"]]} />
              </Row>
              <Row label="语言">
                <Pick label="语言" value={lang} onChange={setLang} options={[["auto", "自动检测"], ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["en", "English"]]} />
              </Row>
              <Row label="语音">
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" className="rounded-full" onClick={() => toast("正在播放 " + voice)}>
                    <Play className="size-3.5 fill-current" />
                    播放
                  </Button>
                  <Pick label="语音" value={voice} onChange={setVoice} options={[["cove", "Cove"], ["ember", "Ember"], ["juniper", "Juniper"], ["breeze", "Breeze"]]} />
                </div>
              </Row>
              <Toggle label="显示建议后续问题" defaultChecked />
            </TabsContent>
            <TabsContent value="notifications">
              <h2 className="border-b pb-3 text-lg font-normal">通知</h2>
              <Toggle label="回复" hint="ChatGPT 完成较长任务时通知你" defaultChecked />
              <Toggle label="任务" hint="定时任务有更新时通知你" defaultChecked />
              <Toggle label="推荐" hint="新功能和提示" />
            </TabsContent>
            <TabsContent value="personalization">
              <h2 className="border-b pb-3 text-lg font-normal">个性化</h2>
              <Row label="ChatGPT 个性" hint="设定回复的风格和语气">
                <Pick label="个性" value="default" onChange={() => {}} options={[["default", "默认"], ["cynic", "犀利"], ["robot", "机器人"], ["listener", "倾听者"], ["nerd", "书呆子"]]} />
              </Row>
              <Toggle label="参考保存的记忆" hint="回复时使用保存的记忆" defaultChecked />
              <Toggle label="参考聊天记录" hint="回复时参考最近的对话" defaultChecked />
            </TabsContent>
            <TabsContent value="apps">
              <h2 className="border-b pb-3 text-lg font-normal">应用</h2>
              <Row label="Google 云端硬盘" hint="在聊天中引用文档">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => toast("已连接 Google 云端硬盘")}>连接</Button>
              </Row>
              <Row label="GitHub" hint="让 ChatGPT 读取仓库">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => toast("已连接 GitHub")}>连接</Button>
              </Row>
            </TabsContent>
            <TabsContent value="data">
              <h2 className="border-b pb-3 text-lg font-normal">数据管理</h2>
              <Toggle label="为所有人改进模型" defaultChecked />
              <Row label="共享链接">
                <Button variant="outline" size="sm" className="rounded-full">管理</Button>
              </Row>
              <Row label="导出数据">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => toast("导出文件会发送到你的邮箱")}>导出</Button>
              </Row>
              <Row label="删除所有聊天">
                <Button variant="destructive" size="sm" className="rounded-full">全部删除</Button>
              </Row>
            </TabsContent>
            <TabsContent value="security">
              <h2 className="border-b pb-3 text-lg font-normal">安全</h2>
              <Toggle label="多重身份验证" hint="登录时需要额外的安全验证" />
              <Row label="退出所有设备">
                <Button variant="destructive" size="sm" className="rounded-full">全部退出</Button>
              </Row>
            </TabsContent>
            <TabsContent value="account">
              <h2 className="border-b pb-3 text-lg font-normal">账户</h2>
              <Row label="名称" hint="林小满">
                <Button variant="ghost" size="sm" className="rounded-full">编辑</Button>
              </Row>
              <Row label="电子邮件" hint="xiaoman@example.com">
                <span />
              </Row>
              <Row label="删除账户">
                <Button variant="destructive" size="sm" className="rounded-full">删除</Button>
              </Row>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
