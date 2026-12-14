import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ProductPage } from "./pages/product";
import { AuthPage } from "./pages/auth";
import { ConsolePage } from "./pages/console";
import { ListPage } from "./pages/list";
import { SettingsPage } from "./pages/settings";
import { ChatPage } from "./pages/chat";
import { Logo } from "./parts";

const PAGES = [
  { id: "product", label: "产品页", C: ProductPage },
  { id: "auth", label: "登录注册", C: AuthPage },
  { id: "console", label: "控制台", C: ConsolePage },
  { id: "list", label: "列表详情", C: ListPage },
  { id: "settings", label: "设置", C: SettingsPage },
  { id: "chat", label: "对话", C: ChatPage },
] as const;
type PageId = (typeof PAGES)[number]["id"];

export interface Route { page: PageId; query: URLSearchParams }

function parse(): Route {
  const [path, qs] = window.location.hash.replace(/^#\/?/, "").split("?");
  const page = (PAGES.find((p) => p.id === path)?.id ?? "product") as PageId;
  return { page, query: new URLSearchParams(qs ?? "") };
}

export function go(page: string, params: Record<string, string | null> = {}) {
  const q = parse().query;
  for (const [k, v] of Object.entries(params)) v == null ? q.delete(k) : q.set(k, v);
  const s = q.toString();
  window.location.hash = `/${page}${s ? `?${s}` : ""}`;
}

export function useRoute(): Route {
  const [r, setR] = React.useState(parse);
  React.useEffect(() => {
    const on = () => setR(parse());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

export function Gallery() {
  const route = useRoute();
  const theme = useTheme();
  const mode = route.query.get("mode");
  React.useEffect(() => {
    if (theme.accent !== "ink") theme.setAccent("ink");
    if (theme.skin !== "quiet") theme.setSkin("quiet");
    if ((mode === "light" || mode === "dark") && theme.mode !== mode) theme.setMode(mode);
  }, [mode, theme]);
  const page = PAGES.find((p) => p.id === route.page) ?? PAGES[0];
  React.useEffect(() => { window.scrollTo(0, 0); document.title = `北辰 · ${page.label}`; }, [page]);
  const dark = theme.resolved === "dark";
  const Page = page.C;
  return (
    <div className="tpl min-h-dvh bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-50 h-[var(--bar-h)] border-b bg-background/80 backdrop-blur-xl">
        <div className="flex h-full items-center gap-[var(--s-4)] px-[var(--gutter)]">
          <span className="hidden lg:inline-flex"><Logo suffix="模板" /></span>
          <nav aria-label="页面" className="flex min-w-0 flex-1 justify-start lg:justify-center">
            <ToggleGroup type="single" size="sm" value={page.id} onValueChange={(v) => v && go(v)} aria-label="切换页面" className="hidden sm:flex">
              {PAGES.map((p) => <ToggleGroupItem key={p.id} value={p.id} className="px-[var(--s-3)]">{p.label}</ToggleGroupItem>)}
            </ToggleGroup>
            <Select value={page.id} onValueChange={(v) => go(v)}>
              <SelectTrigger size="sm" aria-label="切换页面" className="w-[160px] sm:hidden"><SelectValue /></SelectTrigger>
              <SelectContent>{PAGES.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}</SelectContent>
            </Select>
          </nav>
          <Button variant="ghost" size="icon-sm" aria-label={dark ? "切换到浅色" : "切换到深色"} onClick={() => go(page.id, { mode: dark ? "light" : "dark" })}>
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>
      <div className="pt-[var(--bar-h)]">
        <Page key={page.id} route={route} />
      </div>
    </div>
  );
}
