import * as React from "react";
import { Eye, EyeOff, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { go, type Route } from "../gallery";
import { GithubMark, GoogleMark, Logo, WechatMark } from "../parts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Social() {
  return (
    <div className="grid gap-[var(--s-2)]">
      <Button variant="secondary" size="lg" className="w-full"><WechatMark />使用微信继续</Button>
      <Button variant="secondary" size="lg" className="w-full"><GithubMark />使用 GitHub 继续</Button>
      <Button variant="secondary" size="lg" className="w-full"><GoogleMark />使用 Google 继续</Button>
    </div>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-[var(--s-3)] text-xs text-muted-foreground">
      <Separator className="flex-1" />{label}<Separator className="flex-1" />
    </div>
  );
}

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = React.useState(false);
  return (
    <Input
      {...props}
      type={show ? "text" : "password"}
      trailing={<Button type="button" variant="ghost" size="icon-xs" aria-label={show ? "隐藏密码" : "显示密码"} onClick={() => setShow((s) => !s)}>{show ? <EyeOff /> : <Eye />}</Button>}
    />
  );
}

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

function Login() {
  const [email, setEmail] = React.useState("");
  const [pw, setPw] = React.useState("");
  const [err, setErr] = React.useState<{ email?: string; pw?: string }>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr({ email: !email ? "请输入邮箱" : !EMAIL.test(email) ? "邮箱格式不正确" : undefined, pw: !pw ? "请输入密码" : pw.length < 8 ? "密码至少 8 位" : undefined });
  };
  return (
    <form noValidate onSubmit={submit} className="grid gap-[var(--s-4)]">
      <Field label="邮箱" error={err.email}>
        <Input size="lg" type="email" autoComplete="email" placeholder="name@company.com" leading={<Mail />} value={email} onChange={(e) => { setEmail(e.target.value); setErr((x) => ({ ...x, email: undefined })); }} onBlur={() => email && !EMAIL.test(email) && setErr((x) => ({ ...x, email: "邮箱格式不正确" }))} />
      </Field>
      <Field label="密码" error={err.pw} aside={<a href="#/auth" className="transition-colors hover:text-foreground">忘记密码？</a>}>
        <PasswordInput size="lg" autoComplete="current-password" placeholder="至少 8 位" value={pw} onChange={(e) => { setPw(e.target.value); setErr((x) => ({ ...x, pw: undefined })); }} />
      </Field>
      <Field label="30 天内保持登录" orientation="horizontal"><Checkbox defaultChecked /></Field>
      <Button type="submit" size="lg" className="mt-[var(--s-2)] w-full">登录</Button>
    </form>
  );
}

function Register() {
  const [pw, setPw] = React.useState("");
  const [email, setEmail] = React.useState("");
  const s = strength(pw);
  const label = ["", "太弱", "一般", "较强", "很强"][s];
  const emailErr = email && !EMAIL.test(email) ? "邮箱格式不正确" : undefined;
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="grid gap-[var(--s-4)]">
      <Field label="姓名" required><Input size="lg" autoComplete="name" placeholder="林知夏" /></Field>
      <Field label="工作邮箱" required description={emailErr ? undefined : "我们会向这个地址发送验证链接"} error={emailErr}>
        <Input size="lg" type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="密码" required aside={pw ? label : undefined} description="至少 8 位，包含大小写字母与数字">
        <PasswordInput size="lg" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <Progress value={s * 25} size="sm" tone={s <= 1 ? "destructive" : s === 2 ? "warning" : "success"} aria-label="密码强度" />
      </Field>
      <Field label={<span>我已阅读并同意 <a href="#/auth" className="underline underline-offset-4">服务条款</a> 与 <a href="#/auth" className="underline underline-offset-4">隐私政策</a></span>} orientation="horizontal"><Checkbox /></Field>
      <Button type="submit" size="lg" className="mt-[var(--s-2)] w-full">创建账号</Button>
    </form>
  );
}

export function AuthPage({ route }: { route: Route }) {
  const tab = route.query.get("tab") === "register" ? "register" : "login";
  const setTab = (t: string) => go("auth", { tab: t === "login" ? null : t });
  return (
    <div className="flex min-h-[calc(100dvh-var(--bar-h))] flex-col">
      <div className="flex h-[var(--nav-h)] items-center justify-between px-[var(--gutter)]">
        <a href="#/product"><Logo /></a>
        <Button variant="ghost" size="sm" asChild><a href="#/product">返回官网</a></Button>
      </div>
      <main className="flex flex-1 items-center justify-center px-[var(--gutter)] py-[var(--s-12)]">
        <div className="grid w-full max-w-[var(--w-form)] gap-[var(--s-8)]">
          <div className="grid gap-[var(--s-2)] text-center">
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">{tab === "login" ? "登录北辰" : "创建北辰账号"}</h1>
            <p className="text-sm text-muted-foreground">{tab === "login" ? "欢迎回来，继续团队的工作" : "团队版免费试用 14 天，无需信用卡"}</p>
          </div>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="h-10! w-full">
              <TabsTrigger value="login">登录</TabsTrigger>
              <TabsTrigger value="register">注册</TabsTrigger>
            </TabsList>
          </Tabs>
          <Social />
          <Divider label="或使用邮箱" />
          {tab === "login" ? <Login /> : <Register />}
          <p className="text-center text-sm text-muted-foreground">
            {tab === "login" ? "还没有账号？" : "已有账号？"}
            <button type="button" className="font-medium text-foreground underline-offset-4 hover:underline" onClick={() => setTab(tab === "login" ? "register" : "login")}>{tab === "login" ? "立即注册" : "去登录"}</button>
          </p>
        </div>
      </main>
      <footer className="flex flex-wrap items-center justify-center gap-x-[var(--s-6)] gap-y-[var(--s-2)] px-[var(--gutter)] pb-[var(--s-8)] text-xs text-muted-foreground">
        <a href="#/auth" className="hover:text-foreground">服务条款</a>
        <a href="#/auth" className="hover:text-foreground">隐私政策</a>
        <a href="#/auth" className="hover:text-foreground">帮助中心</a>
        <span>© 2026 北辰科技</span>
      </footer>
    </div>
  );
}
