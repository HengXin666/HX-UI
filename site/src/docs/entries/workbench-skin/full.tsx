import { WorkbenchShowcase } from "./showcase";

/** #/showcase/workbench: the shell full screen; query panel=open|closed, drawer=1, chips=1 */
export default function WorkbenchFull() {
  const q = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const panel = q.get("panel");
  return <WorkbenchShowcase panel={panel === null ? undefined : panel === "open"} drawer={q.get("drawer") === "1"} chips={q.get("chips") === "1"} />;
}
