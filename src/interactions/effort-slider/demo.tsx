"use client";

import type { ControlValues } from "../types";
import { EffortSlider } from "./index";

export default function EffortSliderDemo({ values }: { values: ControlValues }) {
  return (
    <EffortSlider
      defaultValue="max"
      intensity={Number(values.intensity)}
      rays={Number(values.rays)}
      shake={values.shake ? 1.1 : 0}
      onHelp={() => {}}
    />
  );
}
