import { WorkbenchShowcase } from "./showcase";
import type { WorkbenchCanvas } from "./views";

const CANVASES: readonly WorkbenchCanvas[] = ["empty", "list", "board", "detail"];

/** #/showcase/workbench: the shell full screen; query view=list|board|detail|empty (list by default), panel=open|closed, drawer=1, chips=1 */
export default function WorkbenchFull() {
  const q = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const panel = q.get("panel");
  const view = q.get("view") as WorkbenchCanvas | null;
  return <WorkbenchShowcase panel={panel === null ? undefined : panel === "open"} drawer={q.get("drawer") === "1"} chips={q.get("chips") === "1"} canvas={view && CANVASES.includes(view) ? view : "list"} />;
}
