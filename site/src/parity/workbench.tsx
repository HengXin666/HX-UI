/**
 * Parity fixture for scripts/parity-workbench.ts: the workbench showcase alone, skin on <html>
 * ?theme=light|dark&panel=open|closed&drawer=1&tip=1; sets data-ready on <html> once Inter is loaded
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { WorkbenchShowcase } from "@site/docs/entries/workbench-skin/showcase";
import { loadWorkbenchFonts } from "@site/docs/entries/workbench-skin/fonts";

const q = new URLSearchParams(window.location.search);
const html = document.documentElement;
html.classList.toggle("dark", q.get("theme") === "dark");
html.dataset.skin = q.get("skin") ?? "workbench";
const panel = q.get("panel");

void loadWorkbenchFonts().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <WorkbenchShowcase panel={panel === null ? undefined : panel === "open"} drawer={q.get("drawer") === "1"} tip={q.get("tip") === "1"} />
    </StrictMode>,
  );
  requestAnimationFrame(() => requestAnimationFrame(() => (html.dataset.ready = "1")));
});
