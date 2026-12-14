import * as React from "react";
import { Laptop, Smartphone, Upload } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { AppShell } from "../parts";

const SECTIONS = [
  ["profile", "个人资料"],
  ["notify", "通知"],
  ["prefs", "偏好"],
  ["security", "安全"],
  ["danger", "危险操作"],
] as const;

function Row({ title, desc, children, last }: { title: string; desc: string; children: React.ReactNode; last?: boolean }) {
  return (
    <>
      <div className="flex items-center justify-between gap-[var(--s-6)] py-[var(--s-4)]">
        <div className="grid min-w-0 gap-[2px]">
          <span className="text-sm font-medium">{title}</span>
          <span className="text-[13px] text-muted-foreground">{desc}</span>
        </div>
        {children}
      </div>
      {!last && <Separator />}
    </>
  );
}

function Section({ id, title, desc, children, footer, className }: { id: string; title: string; desc: string; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <Card id={id} className={cn("scroll-mt-[var(--s-8)] gap-[var(--s-6)]", className)}>
      <CardHeader><CardTitle>{title}</CardTitle><CardDescription>{desc}</CardDescription></CardHeader>
      <CardContent>{children}</CardContent>
      {footer && <CardFooter className="justify-end gap-[var(--s-2)] border-t pt-[var(--s-6)]!">{footer}</CardFooter>}
    </Card>
  );
}

export function SettingsPage() {
  const [on, setOn] = React.useState({ mention: true, digest: true, sla: true, product: false });
  const [twofa, setTwofa] = React.useState(true);
  const [active, setActive] = React.useState("profile");
  const flip = (k: keyof typeof on) => (v: boolean) => setOn((s) => ({ ...s, [k]: v }));
  return (
    <AppShell active="settings" crumbs={["北辰科技", "设置"]}>
      <div className="mx-auto grid w-full max-w-[var(--w-settings)] gap-[var(--s-8)] grid-cols-1 px-[var(--gutter)] py-[var(--s-8)] sm:px-[var(--s-8)] lg:grid-cols-[176px_1fr] lg:gap-[var(--s-12)]">
        <div className="lg:col-span-2">
          <h1 className="text-2xl font-semibold tracking-[-0.025em]">设置</h1>
          <p className="mt-[var(--s-1)] text-sm text-muted-foreground">管理你的个人资料、通知方式与账号安全</p>
        </div>
        <nav aria-label="设置分区" className="hidden lg:block">
          <ul className="sticky top-[var(--s-8)] grid gap-[2px]">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <Button variant="ghost" size="sm" asChild className={cn("w-full justify-start rounded-[10px]! text-muted-foreground", active === id && "bg-foreground/[0.07] text-foreground", id === "danger" && "text-destructive/80")}>
                  <a href={`#/settings`} onClick={(e) => { e.preventDefault(); setActive(id); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); }}>{label}</a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 gap-[var(--s-6)]">
          <Section id="profile" title="个人资料" desc="团队成员和客户会看到这些信息" footer={<><Button variant="ghost" size="sm">取消</Button><Button size="sm">保存更改</Button></>}>
            <div className="grid gap-[var(--s-6)]">
              <div className="flex items-center gap-[var(--s-4)]">
                <Avatar className="size-16"><AvatarFallback className="text-xl">林</AvatarFallback></Avatar>
                <div className="grid gap-[var(--s-2)]">
                  <div className="flex gap-[var(--s-2)]"><Button variant="secondary" size="sm"><Upload />上传头像</Button><Button variant="ghost" size="sm">移除</Button></div>
                  <p className="text-[13px] text-muted-foreground">支持 PNG 或 JPG，不超过 2 MB</p>
                </div>
              </div>
              <div className="grid gap-[var(--s-4)] sm:grid-cols-2">
                <Field label="姓名"><Input defaultValue="林知夏" /></Field>
                <Field label="职位"><Input defaultValue="客户成功负责人" /></Field>
              </div>
              <Field label="邮箱" description="用于登录与接收通知，修改后需要重新验证"><Input type="email" defaultValue="zhixia.lin@beichen.cn" /></Field>
              <Field label="个人简介" aside="28 / 200"><Textarea rows={3} defaultValue="负责华东区企业客户的服务质量与续约。" /></Field>
            </div>
          </Section>

          <Section id="notify" title="通知" desc="选择哪些事情需要打扰你">
            <Row title="被提及时" desc="有人在工单或备注里提到你"><Switch checked={on.mention} onCheckedChange={flip("mention")} aria-label="被提及时" /></Row>
            <Row title="每日摘要" desc="每天 9:00 汇总昨日工单与代理表现"><Switch checked={on.digest} onCheckedChange={flip("digest")} aria-label="每日摘要" /></Row>
            <Row title="服务时限预警" desc="工单距离超时不足 30 分钟时提醒"><Switch checked={on.sla} onCheckedChange={flip("sla")} aria-label="服务时限预警" /></Row>
            <Row title="产品更新" desc="新功能与使用技巧，每月不超过两封" last><Switch checked={on.product} onCheckedChange={flip("product")} aria-label="产品更新" /></Row>
          </Section>

          <Section id="prefs" title="偏好" desc="界面语言、外观与时区">
            <div className="grid gap-[var(--s-4)] sm:grid-cols-2">
              <Field label="语言">
                <Select defaultValue="zh"><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="zh">简体中文</SelectItem><SelectItem value="tw">繁體中文</SelectItem><SelectItem value="en">English</SelectItem></SelectContent>
                </Select>
              </Field>
              <Field label="时区">
                <Select defaultValue="sh"><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="sh">(UTC+08:00) 上海</SelectItem><SelectItem value="tk">(UTC+09:00) 东京</SelectItem><SelectItem value="sg">(UTC+08:00) 新加坡</SelectItem></SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="外观" className="mt-[var(--s-4)]">
              <ToggleGroup type="single" defaultValue="system" aria-label="外观">
                <ToggleGroupItem value="light" className="px-[var(--s-4)]">浅色</ToggleGroupItem>
                <ToggleGroupItem value="dark" className="px-[var(--s-4)]">深色</ToggleGroupItem>
                <ToggleGroupItem value="system" className="px-[var(--s-4)]">跟随系统</ToggleGroupItem>
              </ToggleGroup>
            </Field>
          </Section>

          <Section id="security" title="安全" desc="登录方式与正在使用的设备">
            <Row title="两步验证" desc="登录时需要输入验证器 App 生成的动态码"><Switch checked={twofa} onCheckedChange={setTwofa} aria-label="两步验证" /></Row>
            <Row title="登录密码" desc="上次修改于 3 个月前"><Button variant="secondary" size="sm">修改密码</Button></Row>
            <div className="grid gap-[var(--s-3)] pt-[var(--s-4)]">
              <span className="text-sm font-medium">登录设备</span>
              {[[Laptop, "MacBook Pro · Chrome", "上海 · 当前设备", true], [Smartphone, "iPhone 16 · 北辰 App", "杭州 · 2 小时前", false]].map(([Icon, name, meta, cur]) => {
                const I = Icon as typeof Laptop;
                return (
                  <div key={name as string} className="flex items-center gap-[var(--s-3)] rounded-[12px] border px-[var(--s-4)] py-[var(--s-3)]">
                    <I className="size-5 text-muted-foreground" />
                    <div className="grid min-w-0 flex-1 gap-[2px]"><span className="truncate text-sm">{name as string}</span><span className="text-[13px] text-muted-foreground">{meta as string}</span></div>
                    {cur ? <Badge variant="secondary" dot="success">当前</Badge> : <Button variant="ghost" size="sm">退出</Button>}
                  </div>
                );
              })}
            </div>
          </Section>

          <Section id="danger" title="危险操作" desc="以下操作无法撤销，请谨慎处理" className="border-destructive/30">
            <Row title="转让工作区" desc="把北辰科技的所有权转给其他管理员"><Button variant="secondary" size="sm">转让</Button></Row>
            <Row title="删除账号" desc="永久删除你的账号与个人数据，工单记录保留在工作区" last>
              <ConfirmDialog
                trigger={<Button variant="destructive" size="sm">删除账号</Button>}
                tone="destructive"
                title="确定删除你的账号？"
                description="删除后无法恢复。请输入你的邮箱以确认。"
                confirmText="zhixia.lin@beichen.cn"
                confirmLabel="永久删除"
                onConfirm={() => undefined}
              />
            </Row>
          </Section>
        </div>
      </div>
    </AppShell>
  );
}
