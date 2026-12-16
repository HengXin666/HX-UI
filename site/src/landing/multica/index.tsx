// Derived from Multica v0.16.0 (https://github.com/multica-ai/multica, Multica License, see ./LICENSE)
// The Multica web app in Simplified Chinese, replayed from its own rendered markup, styles and icons; logo, name and attribution stay as Multica shows them
import * as React from "react";
import { useTheme } from "@/hooks/use-theme";
import { mount, type Controller } from "./runtime";

export default function MulticaLanding() {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const ctl = React.useRef<Controller | null>(null);
  const { resolved, setMode } = useTheme();
  const [failed, setFailed] = React.useState(false);
  const theme = React.useRef(resolved);
  theme.current = resolved;
  const setModeRef = React.useRef(setMode);
  setModeRef.current = setMode;

  React.useEffect(() => {
    let live = true;
    let c: Controller | null = null;
    mount(frame.current!, theme.current, (t) => setModeRef.current(t))
      .then((m) => { if (live) { c = ctl.current = m; } else m.dispose(); })
      .catch((e: unknown) => { console.error(e); if (live) setFailed(true); });
    return () => { live = false; c?.dispose(); ctl.current = null; };
  }, []);

  React.useEffect(() => { ctl.current?.setTheme(resolved); }, [resolved]);

  return (
    <main aria-label="Multica" className="fixed inset-0">
      <a href="#/" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-background focus:px-3 focus:py-1.5 focus:text-sm">返回文档</a>
      <iframe ref={frame} title="Multica" className="block h-dvh w-full border-0" />
      {failed && <p role="alert" className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Multica 页面没有加载出来, 请刷新重试</p>}
    </main>
  );
}
