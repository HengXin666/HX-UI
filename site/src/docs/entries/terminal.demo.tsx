import "@xterm/xterm/css/xterm.css";
import * as React from "react";
import { SquareTerminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Terminal, type TerminalExit, type TerminalHandle } from "@/components/ui/terminal";
import { TerminalDrawer, type TerminalTab } from "@/components/ui/terminal-drawer";
import type { DemoProps } from "../types";
import { createFakeShell } from "./terminal.shell";

interface ShellTabProps {
  active: boolean;
  fontSize: number;
  keyBar: boolean;
  banner: string;
  onExit?: (exited: boolean) => void;
}

/** 一个标签: Terminal + 本地假 shell; 退出后可重开 */
function ShellTab({ active, fontSize, keyBar, banner, onExit }: ShellTabProps) {
  const term = React.useRef<TerminalHandle>(null);
  const [exit, setExit] = React.useState<TerminalExit | null>(null);
  const [run, setRun] = React.useState(0);
  const exitRef = React.useRef(onExit);
  exitRef.current = onExit;
  const shell = React.useMemo(
    () =>
      createFakeShell(
        (s) => term.current?.write(s),
        (code) => {
          setExit({ code });
          exitRef.current?.(true);
        },
        banner,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 重开 (run 变) 时换一个新 shell
    [run],
  );
  const restart = () => {
    term.current?.reset();
    setExit(null);
    setRun((n) => n + 1);
    onExit?.(false);
  };
  // 重开后的新 shell; 首次由 onReady 启动 (xterm 还没挂上时 size() 为 null)
  React.useEffect(() => {
    if (run > 0 && term.current?.size()) shell.start();
  }, [shell, run]);
  return (
    <Terminal
      ref={term}
      active={active}
      autoFocus
      fontSize={fontSize}
      keyBar={keyBar || "auto"}
      exit={exit}
      onRestart={restart}
      onReady={() => shell.start()}
      onData={shell.feed}
    />
  );
}

const BANNER = "\x1b[2m已连接 build-01 (Ubuntu 24.04, zsh) · 输入 help 看可用命令\x1b[0m";

function DrawerDemo({ fontSize, keyBar, unavailable }: { fontSize: number; keyBar: boolean; unavailable: boolean }) {
  const [open, setOpen] = React.useState(true);
  const seq = React.useRef(2);
  const [tabs, setTabs] = React.useState<TerminalTab[]>([
    { id: "t1", title: "终端 1" },
    { id: "t2", title: "终端 2" },
  ]);
  const [current, setCurrent] = React.useState("t1");
  const add = () => {
    const id = `t${++seq.current}`;
    setTabs((t) => [...t, { id, title: `终端 ${seq.current}` }]);
    setCurrent(id);
  };
  const close = (id: string) => setTabs((t) => t.filter((x) => x.id !== id));
  const markExit = (id: string, exited: boolean) => setTabs((t) => t.map((x) => (x.id === id ? { ...x, exited } : x)));

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-[520px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border bg-background">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b px-4 text-sm">
        <span className="font-medium">修复预览地址的单测</span>
        <span className="text-muted-foreground">· build-01</span>
        <Button size="xs" variant={open ? "secondary" : "ghost"} className="ml-auto" onClick={() => setOpen((o) => !o)} aria-pressed={open}>
          <SquareTerminal />
          终端
          <Kbd className="ml-1">Ctrl J</Kbd>
        </Button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4 text-sm leading-relaxed">
        <p className="ml-auto w-fit max-w-[80%] rounded-2xl bg-muted px-3.5 py-2">preview.test.ts 挂了一个, 帮我看看是不是 localhost 和 127.0.0.1 的问题</p>
        <p className="max-w-[85%] text-muted-foreground">
          是的。<code className="font-mono text-foreground">localTarget</code> 把 localhost 规范成了 127.0.0.1, 但断言还写着原样。我在下面的终端里跑了一遍 <code className="font-mono text-foreground">npm test</code>, 你也可以自己试试。
        </p>
      </div>
      <TerminalDrawer
        open={open}
        onOpenChange={setOpen}
        tabs={tabs}
        value={current}
        onValueChange={setCurrent}
        onAdd={add}
        onCloseTab={close}
        defaultHeight={260}
        maxHeight={360}
        unavailable={unavailable ? { title: "这台主机没有开启终端", description: "在主机探针的配置里打开 PTY 后重新连接, 就能在这里开终端。", action: <Button size="sm" variant="outline">查看主机设置</Button> } : null}
        renderTab={(tab, active) => <ShellTab active={active} fontSize={fontSize} keyBar={keyBar} banner={BANNER} onExit={(x) => markExit(tab.id, x)} />}
      />
    </div>
  );
}

export default function TerminalDemo({ values }: DemoProps) {
  const form = String(values.form);
  const fontSize = Number(values.fontSize);
  const keyBar = Boolean(values.keyBar);
  if (form === "single") {
    return (
      <div className="flex h-[420px] w-full max-w-3xl flex-col overflow-hidden rounded-xl border">
        <ShellTab active fontSize={fontSize} keyBar={keyBar} banner={BANNER} />
      </div>
    );
  }
  return <DrawerDemo fontSize={fontSize} keyBar={keyBar} unavailable={form === "unavailable"} />;
}
