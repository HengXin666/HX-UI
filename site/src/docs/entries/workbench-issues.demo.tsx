import { WorkbenchShowcase } from "./workbench-skin/showcase";
import type { WorkbenchCanvas } from "./workbench-skin/views";
import type { DemoProps } from "../types";

/** The shell with the chosen issue view in its canvas; WorkbenchShell scopes the workbench tokens to itself */
export default function WorkbenchIssuesDemo({ values }: DemoProps) {
  return (
    <div className="h-full w-full overflow-hidden [&_[data-slot=workbench-shell]]:h-full">
      <WorkbenchShowcase canvas={(values.view as WorkbenchCanvas) ?? "list"} />
    </div>
  );
}
