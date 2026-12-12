import { useEffect } from "react";
import { m } from "motion/react";
import { useTheme, type ThemeSkin } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { spring } from "@/motion/presets";
import { useHash } from "../router";
import { NativePage } from "./quiet-landing/native-page";
import { QuietPage } from "./quiet-landing/quiet-page";

// One landing page in three looks: hand-made quiet, @hx/ui on the default skin, @hx/ui on the quiet skin.
// #/pages/quiet-landing/full?style=quiet|native|native-quiet|split|split-quiet (embed=1 hides the switcher)
const BASE = "#/pages/quiet-landing/full";
const STYLES = [
  { id: "quiet", label: "Quiet" },
  { id: "native", label: "Native" },
  { id: "native-quiet", label: "Native + quiet" },
  { id: "split", label: "Split" },
  { id: "split-quiet", label: "Split + quiet" },
] as const;
type Style = (typeof STYLES)[number]["id"];
type Single = "quiet" | "native" | "native-quiet";
const SPLITS: Partial<Record<Style, [Single, Single]>> = { split: ["quiet", "native"], "split-quiet": ["quiet", "native-quiet"] };
const SKIN_OF: Record<Single, ThemeSkin> = { quiet: "default", native: "default", "native-quiet": "quiet" };

/*
 * Each view pins <html data-skin>, so the docs-wide skin choice never leaks into the comparison.
 * Set in a microtask: ThemeProvider is the parent, and its effect writes data-skin after this one on mount.
 */
function usePinnedSkin(skin: ThemeSkin | null) {
  const site = useTheme().skin;
  useEffect(() => {
    if (!skin) return;
    const el = document.documentElement;
    queueMicrotask(() => (el.dataset.skin = skin));
    return () => void (el.dataset.skin = site);
  }, [skin, site]);
}

const landingHref = (style: Style, embed = false) => `${BASE}?style=${style}${embed ? "&embed=1" : ""}`;

function parseStyle(q: URLSearchParams): Style {
  const s = q.get("style");
  return STYLES.some((x) => x.id === s) ? (s as Style) : "quiet";
}

function Switcher({ style }: { style: Style }) {
  return (
    <nav aria-label="Compare looks" className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 rounded-full border border-white/10 bg-black/60 p-1 text-[13px] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.8)] backdrop-blur-xl backdrop-saturate-150">
      {STYLES.map((s) => (
        <a
          key={s.id}
          href={landingHref(s.id)}
          aria-current={style === s.id ? "page" : undefined}
          className={cn("relative rounded-full px-4 py-1.5 font-medium whitespace-nowrap text-white/55 transition-colors hover:text-white/90", style === s.id && "text-white", s.id in SPLITS && "hidden lg:block")}
        >
          {style === s.id && <m.span layoutId="landing-style" transition={spring.snappy} aria-hidden className="absolute inset-0 rounded-full bg-white/15" />}
          <span className="relative">{s.label}</span>
        </a>
      ))}
    </nav>
  );
}

function Split({ panes }: { panes: [Single, Single] }) {
  return (
    <div className="grid h-dvh grid-rows-2 bg-black lg:grid-cols-2 lg:grid-rows-1">
      {panes.map((s) => (
        <section key={s} aria-label={s} className="relative min-h-0 border-white/10 not-last:border-b lg:not-last:border-r lg:not-last:border-b-0">
          <span className="pointer-events-none absolute top-20 right-3 z-10 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white/70 backdrop-blur">{s}</span>
          <iframe title={s} src={landingHref(s, true)} className="size-full border-0" />
        </section>
      ))}
    </div>
  );
}

export default function QuietLandingFull() {
  const hash = useHash();
  const q = new URLSearchParams(hash.split("?")[1] ?? "");
  const style = parseStyle(q);
  const embed = q.get("embed") === "1";
  const panes = SPLITS[style];
  usePinnedSkin(panes ? null : SKIN_OF[style as Single]);
  return (
    <>
      {panes ? <Split panes={panes} /> : style === "quiet" ? <QuietPage /> : <NativePage />}
      {!embed && <Switcher style={style} />}
    </>
  );
}
