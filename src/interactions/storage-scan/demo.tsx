"use client";

import type { ControlValues } from "../types";
import { DEMO_CAPACITY, demoCategories, demoCleanups } from "./data";
import { StorageScan } from "./index";

export default function StorageScanDemo({ values }: { values: ControlValues }) {
  return (
    <div className="dark w-full max-w-[584px] text-foreground">
      <StorageScan
        categories={demoCategories(false)}
        cleanups={demoCleanups(false)}
        capacity={DEMO_CAPACITY}
        scanDuration={Number(values.scanDuration)}
        cleanDuration={Number(values.cleanDuration)}
        density={Number(values.density)}
      />
    </div>
  );
}
