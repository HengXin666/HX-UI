// Appearance preferences of this device: interface fonts and size, kept in localStorage
import * as React from "react";

export const LATIN = { inter: "Inter", system: "系统字体" } as const;
export const CJK = { hei: "黑体", song: "宋体", kai: "楷体" } as const;

export interface Prefs {
  latin: keyof typeof LATIN;
  cjk: keyof typeof CJK;
  size: number;
}

const KEY = "mz-landing-prefs";
export const DEFAULT_PREFS: Prefs = { latin: "inter", cjk: "hei", size: 14 };

let prefs: Prefs = (() => {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT_PREFS;
  }
})();
const subs = new Set<() => void>();

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* storage may be unavailable */
  }
  subs.forEach((f) => f());
}

export function usePrefs(): Prefs {
  return React.useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => prefs, () => prefs);
}

const LATIN_STACK: Record<Prefs["latin"], string> = { inter: '"Inter Variable", "Inter"', system: "-apple-system, BlinkMacSystemFont, \"Segoe UI\"" };
const CJK_STACK: Record<Prefs["cjk"], string> = {
  hei: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  song: '"Songti SC", "STSong", "Noto Serif CJK SC", serif',
  kai: '"Kaiti SC", "STKaiti", "KaiTi", serif',
};

/** Root style for the page: font stack and a zoom that scales the interface around the 14px body size */
export function prefsStyle(p: Prefs): React.CSSProperties {
  const font = `${LATIN_STACK[p.latin]}, ${CJK_STACK[p.cjk]}`;
  if (p.size === DEFAULT_PREFS.size) return { fontFamily: font };
  const z = p.size / DEFAULT_PREFS.size;
  return { fontFamily: font, zoom: z, height: `calc(100dvh / ${z})`, width: `calc(100vw / ${z})` };
}
