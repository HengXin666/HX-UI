import type { DemoProps } from "../types";

const STYLES = new Set(["quiet", "native", "native-quiet", "split", "split-quiet"]);

export default function QuietLandingDemo({ values }: DemoProps) {
  const style = STYLES.has(String(values.style)) ? String(values.style) : "quiet";
  return <iframe title="Vela landing page" src={`#/pages/quiet-landing/full?style=${style}&embed=1`} className="size-full min-h-[640px] self-stretch border-0" />;
}
