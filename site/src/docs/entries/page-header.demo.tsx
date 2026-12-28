import { MenuIcon, PenSquareIcon, RefreshCwIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import type { DemoProps } from "../types";

const MAILS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  from: ["GitHub", "飞书", "Stripe", "Vercel", "招商银行", "Linear", "Figma"][i % 7],
  subject: ["PR #48 已合并", "周报提醒", "发票 2026-12", "部署成功", "账单已出", "Issue 指派给你", "评论了你的文件"][i % 7],
}));

/** HX-Email 收件箱: 页头在可滚动区里吸顶, 宽度切 390px 看窄屏 */
export default function PageHeaderDemo({ values }: DemoProps) {
  const sticky = values.sticky !== false;
  const narrow = values.width === "390";
  const subtitleMobile = values.subtitleMobile === "hide" ? "hide" : "truncate";
  return (
    <div
      className="h-[420px] w-full overflow-auto rounded-xl border bg-background"
      style={{ maxWidth: narrow ? 390 : 720 }}
    >
      <PageHeader
        sticky={sticky}
        subtitleMobile={subtitleMobile}
        title="收件箱"
        subtitle="3 个账号 · 128 封未读 · 上次同步 2 分钟前"
        leading={
          <Button variant="ghost" size="icon" aria-label="打开侧栏">
            <MenuIcon />
          </Button>
        }
        actions={
          <>
            <Button variant="outline" size="icon" aria-label="同步">
              <RefreshCwIcon />
            </Button>
            <Button>
              <PenSquareIcon />
              <span className="hidden sm:inline">写邮件</span>
            </Button>
          </>
        }
      />
      <ul className="divide-y">
        {MAILS.map((m) => (
          <li key={m.id} className="flex min-w-0 items-center gap-3 px-4 py-3 text-sm">
            <span className="w-20 shrink-0 truncate font-medium">{m.from}</span>
            <span className="truncate text-muted-foreground">{m.subject}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
