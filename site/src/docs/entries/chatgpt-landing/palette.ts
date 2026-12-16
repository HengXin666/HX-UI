"use client";
// ChatGPT's own gray ramp mapped onto the library tokens while the page is mounted
import * as React from "react";
import { useTheme } from "@/hooks/use-theme";

/** chatgpt.com font stack, so the same machine resolves the same face as the reference */
export const CHATGPT_FONT = 'ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';

const LIGHT: Record<string, string> = {
  "--background": "#fcfcfc",
  "--foreground": "#0d0d0d",
  "--card": "#ffffff",
  "--card-foreground": "#0d0d0d",
  "--popover": "#ffffff",
  "--popover-foreground": "#0d0d0d",
  "--primary": "#0d0d0d",
  "--primary-foreground": "#ffffff",
  "--secondary": "#f4f4f4",
  "--secondary-foreground": "#0d0d0d",
  "--muted": "#f3f3f3",
  "--muted-foreground": "#5d5d5d",
  "--accent": "rgb(0 0 0 / 0.05)",
  "--accent-foreground": "#0d0d0d",
  "--border": "rgb(0 0 0 / 0.1)",
  "--input": "rgb(0 0 0 / 0.15)",
  "--ring": "rgb(13 13 13 / 0.2)",
  "--brand": "#3a83f7",
  "--brand-foreground": "#ffffff",
  "--brand-soft": "#edf3fe",
  "--sidebar": "#fcfcfc",
  "--sidebar-foreground": "#0d0d0d",
  "--sidebar-accent": "rgb(0 0 0 / 0.05)",
  "--sidebar-accent-foreground": "#0d0d0d",
  "--sidebar-border": "rgb(13 13 13 / 0.08)",
  "--sidebar-ring": "rgb(13 13 13 / 0.2)",
};

/* signed-in dark: main #212121 (gray-800), sidebar #181818 (gray-900), composer and bubbles #303030 (gray-700) */
const DARK: Record<string, string> = {
  "--background": "#212121",
  "--foreground": "#ffffff",
  "--card": "#303030",
  "--card-foreground": "#ffffff",
  "--popover": "#353535",
  "--popover-foreground": "#ffffff",
  "--primary": "#ffffff",
  "--primary-foreground": "#0d0d0d",
  "--secondary": "#303030",
  "--secondary-foreground": "#ffffff",
  "--muted": "#303030",
  "--muted-foreground": "#afafaf",
  "--accent": "rgb(255 255 255 / 0.08)",
  "--accent-foreground": "#ffffff",
  "--border": "rgb(255 255 255 / 0.1)",
  "--input": "rgb(255 255 255 / 0.15)",
  "--ring": "rgb(255 255 255 / 0.25)",
  "--brand": "#3a83f7",
  "--brand-foreground": "#ffffff",
  "--brand-soft": "rgb(58 131 247 / 0.16)",
  "--sidebar": "#181818",
  "--sidebar-foreground": "#ffffff",
  "--sidebar-accent": "rgb(255 255 255 / 0.08)",
  "--sidebar-accent-foreground": "#ffffff",
  "--sidebar-border": "rgb(255 255 255 / 0.05)",
  "--sidebar-ring": "rgb(255 255 255 / 0.25)",
};

/** Applies the palette to <html> (portals read it too) and the font to <body>; restores both on unmount */
export function useChatGPTPalette() {
  const { resolved } = useTheme();
  React.useLayoutEffect(() => {
    const root = document.documentElement.style;
    const vars = resolved === "dark" ? DARK : LIGHT;
    for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
    const font = document.body.style.fontFamily;
    document.body.style.fontFamily = CHATGPT_FONT;
    return () => {
      for (const k of Object.keys(vars)) root.removeProperty(k);
      document.body.style.fontFamily = font;
    };
  }, [resolved]);
  return resolved;
}
